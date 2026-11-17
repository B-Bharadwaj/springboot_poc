package com.example.order_poc.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;

// Config class: Spring runs its @Bean methods at startup.
@Configuration
public class SchedulingConfig {

    // One thread runs the order status timer.
    @Bean
    public ThreadPoolTaskScheduler taskScheduler() {
        ThreadPoolTaskScheduler scheduler = new ThreadPoolTaskScheduler();
        scheduler.setPoolSize(1);
        scheduler.setThreadNamePrefix("order-status-");
        // A cancelled timer leaves the queue at once.
        scheduler.setRemoveOnCancelPolicy(true);
        return scheduler;
    }
}
