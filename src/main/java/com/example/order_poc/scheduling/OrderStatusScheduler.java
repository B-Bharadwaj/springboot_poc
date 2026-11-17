package com.example.order_poc.scheduling;

import com.example.order_poc.config.AppProperties;
import com.example.order_poc.service.OrderStatusService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ScheduledFuture;

// Background timer: runs only while an order is PLACED or SHIPPED.
@Component
@Slf4j
public class OrderStatusScheduler {

    private final OrderStatusService orderStatusService;
    private final TaskScheduler taskScheduler;
    private final long intervalSeconds;
    // The running timer; null when stopped. Guarded by synchronized.
    private ScheduledFuture<?> future;

    // Spring passes in the service, the scheduler and config.
    public OrderStatusScheduler(OrderStatusService orderStatusService, TaskScheduler taskScheduler,
                                AppProperties appProperties) {
        this.orderStatusService = orderStatusService;
        this.taskScheduler = taskScheduler;
        this.intervalSeconds = appProperties.orders().checkIntervalSeconds();
    }

    // Starts the timer unless it already runs.
    public synchronized void ensureRunning() {
        if (future != null && !future.isDone() && !future.isCancelled()) {
            return;
        }
        // First tick after one interval, so the order has committed.
        future = taskScheduler.scheduleWithFixedDelay(this::tick,
                Instant.now().plusSeconds(intervalSeconds), Duration.ofSeconds(intervalSeconds));
        log.info("Order status timer started");
    }

    // One timer run; a failure is logged and the timer keeps going.
    void tick() {
        try {
            if (!orderStatusService.tick()) {
                stopIfIdle();
            }
        } catch (Exception e) {
            log.warn("Could not advance order statuses: {}", e.getMessage());
        }
    }

    // Looks again under the lock, so an order just committed keeps the timer.
    private synchronized void stopIfIdle() {
        if (!orderStatusService.hasActiveOrders()) {
            stop();
        }
    }

    // Cancels the timer; false: a tick in progress is not interrupted.
    public synchronized void stop() {
        if (future == null) {
            return;
        }
        future.cancel(false);
        future = null;
        log.info("Order status timer stopped, no active orders");
    }

    // After startup: start the timer only if an order still needs advancing.
    @EventListener(ApplicationReadyEvent.class)
    public void onReady() {
        try {
            if (orderStatusService.hasActiveOrders()) {
                ensureRunning();
            }
        } catch (Exception e) {
            log.warn("Could not check for active orders: {}", e.getMessage());
        }
    }
}
