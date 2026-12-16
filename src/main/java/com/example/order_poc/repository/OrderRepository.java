package com.example.order_poc.repository;

import com.example.order_poc.model.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

// Repository layer: database access for orders.
// JpaSpecificationExecutor adds findAll(Specification, Pageable) for filters.
public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

    // Custom JPQL query instead of a derived one.
    // One SELECT that join-fetches user, items and products.
    // distinct removes duplicate orders produced by the join.
    @Query("select distinct o from Order o join fetch o.user join fetch o.items i join fetch i.product")
    List<Order> findAllWithItems();

    // Joins user into the filtered page query; items load in batches.
    @EntityGraph(attributePaths = "user")
    // Replaces the inherited findAll(Specification, Pageable) to add the graph.
    @Override
    Page<Order> findAll(Specification<Order> spec, Pageable pageable);

    // Derived query: true if any order has one of these statuses.
    boolean existsByStatusIn(Collection<String> statuses);

    // Marks the query as an UPDATE; flushes before, clears after.
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    // Bulk UPDATE: old enough PLACED orders become SHIPPED.
    @Query("update Order o set o.status = 'SHIPPED' where o.status = 'PLACED' and o.createdAt <= :cutoff")
    // @Param binds the argument to :cutoff; returns rows updated.
    int markShipped(@Param("cutoff") LocalDateTime cutoff);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    // Bulk UPDATE: old enough orders become DELIVERED, never twice.
    @Query("update Order o set o.status = 'DELIVERED' where o.status in ('PLACED', 'SHIPPED') and o.createdAt <= :cutoff")
    int markDelivered(@Param("cutoff") LocalDateTime cutoff);
}
