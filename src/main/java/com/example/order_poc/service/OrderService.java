package com.example.order_poc.service;

import com.example.order_poc.dto.OrderLineRequest;
import com.example.order_poc.dto.OrderResponse;
import com.example.order_poc.dto.PageResponse;
import com.example.order_poc.dto.PlaceOrderRequest;
import com.example.order_poc.exception.InsufficientStockException;
import com.example.order_poc.exception.ResourceNotFoundException;
import com.example.order_poc.mapper.OrderMapper;
import com.example.order_poc.model.Order;
import com.example.order_poc.model.OrderItem;
import com.example.order_poc.model.Product;
import com.example.order_poc.model.User;
import com.example.order_poc.repository.OrderRepository;
import com.example.order_poc.repository.OrderSpecifications;
import com.example.order_poc.repository.ProductRepository;
import com.example.order_poc.repository.UserRepository;
import com.example.order_poc.scheduling.OrderStatusScheduler;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

// Service layer: order logic; calls repositories and the mapper.
// Spring creates and manages this class as a bean.
@Service
// Lombok: creates a "log" logger for this class.
@Slf4j
public class OrderService {

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final OrderMapper orderMapper;
    private final OrderStatusScheduler orderStatusScheduler;

    // Spring passes in repositories, mapper and the status timer (constructor injection).
    public OrderService(OrderRepository orderRepository, UserRepository userRepository,
                        ProductRepository productRepository, OrderMapper orderMapper,
                        OrderStatusScheduler orderStatusScheduler) {
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.orderMapper = orderMapper;
        this.orderStatusScheduler = orderStatusScheduler;
    }

    // One transaction keeps the session open for lazy loading.
    // readOnly: nothing is written, so Hibernate skips change tracking.
    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrdersSlow() {
        // SELECT orders only; the mapper triggers extra SELECTs (N+1).
        return orderRepository.findAll().stream()
                .map(orderMapper::toResponse)
                .toList();
    }

    // Read-only transaction.
    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrdersFast() {
        // One SELECT with joins loads everything at once.
        return orderRepository.findAllWithItems().stream()
                .map(orderMapper::toResponse)
                .toList();
    }

    // Read-only transaction.
    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> getOrdersPage(String email, boolean isAdmin, Long orderId,
                                                     String userName, Pageable pageable) {
        List<Specification<Order>> filters = new ArrayList<>();
        // Users only ever see their own orders; another user's id finds nothing.
        if (!isAdmin) {
            filters.add(OrderSpecifications.ownedBy(email));
        }
        if (orderId != null) {
            filters.add(OrderSpecifications.hasId(orderId));
        }
        // The name filter is admin only; a user's value is ignored.
        if (isAdmin && userName != null && !userName.isBlank()) {
            filters.add(OrderSpecifications.userNameContains(userName.trim()));
        }
        // Page SELECT with OFFSET/LIMIT, plus a COUNT query with the same filters.
        Page<Order> page = orderRepository.findAll(Specification.allOf(filters), pageable);
        List<OrderResponse> content = page.getContent().stream()
                .map(orderMapper::toResponse)
                .toList();
        return new PageResponse<>(content, page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages());
    }

    // Stock changes here, so clear the product caches (only after a successful commit).
    @CacheEvict(cacheNames = {"product", "products"}, allEntries = true)
    // Read-write transaction: any exception rolls back all changes.
    @Transactional
    public OrderResponse placeOrder(String email, PlaceOrderRequest request) {
        // SELECT user by the caller's email; 404 if not found.
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found for the current login"));
        log.info("Placing order for user {} with {} lines", user.getId(), request.getItems().size());

        // Atomic +1 locks the user row until commit; a rollback undoes it.
        userRepository.incrementOrderCounter(user.getId());
        Order order = new Order();
        order.setOrderNumber(userRepository.findOrderCounter(user.getId()));
        order.setUser(user);
        order.setStatus("PLACED");
        order.setCreatedAt(LocalDateTime.now());

        for (OrderLineRequest line : request.getItems()) {
            // SELECT product; lambda throws 404 if not found.
            Product product = productRepository.findById(line.getProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found with id " + line.getProductId()));

            // Archived products cannot be ordered; checked before any stock change.
            if (!product.isActive()) {
                throw new ResourceNotFoundException("Product is no longer available");
            }

            if (product.getQuantity() < line.getQuantity()) {
                log.warn("Insufficient stock for product {}: requested {}, available {}",
                        product.getId(), line.getQuantity(), product.getQuantity());
                // 409 Conflict; rollback undoes earlier stock changes too.
                // Client message hides stock numbers; the log keeps them.
                throw new InsufficientStockException("Not enough stock for product '" + product.getName() + "'");
            }
            product.setQuantity(product.getQuantity() - line.getQuantity());
            // UPDATE stock; dirty checking would also save it.
            productRepository.save(product);

            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setProduct(product);
            item.setQuantity(line.getQuantity());
            // Keep the price at order time.
            item.setUnitPrice(product.getPrice());
            order.getItems().add(item);
        }

        // INSERT order; cascade inserts items; commits on return.
        Order saved = orderRepository.save(order);
        log.info("Placed order {} with {} lines", saved.getId(), saved.getItems().size());
        startStatusTimerAfterCommit();
        return orderMapper.toResponse(saved);
    }

    // Runs after the commit, so the timer sees the new order.
    private void startStatusTimerAfterCommit() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    startStatusTimer();
                }
            });
        } else {
            startStatusTimer();
        }
    }

    // A failure here must never undo or fail the order.
    private void startStatusTimer() {
        try {
            orderStatusScheduler.ensureRunning();
        } catch (RuntimeException e) {
            log.warn("Could not start the order status timer: {}", e.getMessage());
        }
    }
}
