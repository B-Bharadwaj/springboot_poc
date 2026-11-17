package com.example.order_poc.service;

import com.example.order_poc.config.AppProperties;
import com.example.order_poc.repository.OrderRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

// Service layer: moves orders from PLACED to SHIPPED to DELIVERED.
@Service
@Slf4j
public class OrderStatusService {

    // Statuses that still have a next step.
    private static final List<String> ACTIVE_STATUSES = List.of("PLACED", "SHIPPED");

    private final OrderRepository orderRepository;
    private final AppProperties appProperties;

    // Spring passes in the repository and config (constructor injection).
    public OrderStatusService(OrderRepository orderRepository, AppProperties appProperties) {
        this.orderRepository = orderRepository;
        this.appProperties = appProperties;
    }

    // Moves orders on by age: PLACED, then SHIPPED, then DELIVERED.
    @Transactional
    public void advanceStatuses() {
        LocalDateTime now = LocalDateTime.now();
        AppProperties.Orders settings = appProperties.orders();
        // Delivered first, so a very old PLACED order skips SHIPPED.
        int delivered = orderRepository.markDelivered(now.minusMinutes(settings.deliveredAfterMinutes()));
        int shipped = orderRepository.markShipped(now.minusMinutes(settings.shippedAfterMinutes()));
        if (delivered > 0 || shipped > 0) {
            // Counts only: no ids and no emails.
            log.info("Order statuses advanced: {} shipped, {} delivered", shipped, delivered);
        }
    }

    // True while any order is PLACED or SHIPPED.
    @Transactional(readOnly = true)
    public boolean hasActiveOrders() {
        return orderRepository.existsByStatusIn(ACTIVE_STATUSES);
    }

    // One timer tick: advance, then report whether work remains.
    // Transactional itself, so both steps share one transaction.
    @Transactional
    public boolean tick() {
        advanceStatuses();
        return hasActiveOrders();
    }
}
