package com.example.order_poc.scheduling;

import com.example.order_poc.config.AppProperties;
import com.example.order_poc.service.OrderStatusService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.scheduling.TaskScheduler;

import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ScheduledFuture;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Timer rules with mocks: no Spring, no database.
class OrderStatusSchedulerTests {

    private OrderStatusService service;
    private TaskScheduler taskScheduler;
    private ScheduledFuture<?> future;
    private OrderStatusScheduler scheduler;

    @BeforeEach
    void setUp() {
        service = mock(OrderStatusService.class);
        taskScheduler = mock(TaskScheduler.class);
        future = mock(ScheduledFuture.class);
        doReturn(future).when(taskScheduler)
                .scheduleWithFixedDelay(any(Runnable.class), any(Instant.class), any(Duration.class));
        AppProperties properties = new AppProperties(null, null, null, new AppProperties.Orders(1, 2, 15), null);
        scheduler = new OrderStatusScheduler(service, taskScheduler, properties);
    }

    private void verifyScheduled(int times) {
        verify(taskScheduler, times(times))
                .scheduleWithFixedDelay(any(Runnable.class), any(Instant.class), any(Duration.class));
    }

    @Test
    void startsOnceEvenWhenAskedManyTimes() {
        scheduler.ensureRunning();
        scheduler.ensureRunning();
        scheduler.ensureRunning();

        verifyScheduled(1);
    }

    @Test
    void firstTickWaitsOneInterval() {
        Instant before = Instant.now();
        scheduler.ensureRunning();

        org.mockito.ArgumentCaptor<Instant> start = org.mockito.ArgumentCaptor.forClass(Instant.class);
        org.mockito.ArgumentCaptor<Duration> delay = org.mockito.ArgumentCaptor.forClass(Duration.class);
        verify(taskScheduler).scheduleWithFixedDelay(any(Runnable.class), start.capture(), delay.capture());
        org.assertj.core.api.Assertions.assertThat(delay.getValue()).isEqualTo(Duration.ofSeconds(15));
        org.assertj.core.api.Assertions.assertThat(start.getValue()).isAfterOrEqualTo(before.plusSeconds(15));
    }

    @Test
    void startsAgainWhenTheOldTimerIsDoneOrCancelled() {
        scheduler.ensureRunning();
        when(future.isDone()).thenReturn(true);
        scheduler.ensureRunning();
        verifyScheduled(2);

        when(future.isDone()).thenReturn(false);
        when(future.isCancelled()).thenReturn(true);
        scheduler.ensureRunning();
        verifyScheduled(3);
    }

    @Test
    void keepsRunningWhileOrdersAreActive() {
        when(service.tick()).thenReturn(true);
        scheduler.ensureRunning();

        scheduler.tick();

        verify(future, never()).cancel(false);
        scheduler.ensureRunning();
        verifyScheduled(1);
    }

    @Test
    void stopsWhenNothingIsActiveAndStartsAgainLater() {
        when(service.tick()).thenReturn(false);
        when(service.hasActiveOrders()).thenReturn(false);
        scheduler.ensureRunning();

        scheduler.tick();

        // false: a tick in progress is not interrupted.
        verify(future).cancel(false);
        scheduler.ensureRunning();
        verifyScheduled(2);
    }

    @Test
    void anOrderCommittedAtTheLastMomentKeepsTheTimer() {
        when(service.tick()).thenReturn(false);
        // The second look finds an order that was just committed.
        when(service.hasActiveOrders()).thenReturn(true);
        scheduler.ensureRunning();

        scheduler.tick();

        verify(future, never()).cancel(false);
    }

    @Test
    void aFailingTickIsSwallowedAndTheTimerKeepsRunning() {
        when(service.tick()).thenThrow(new IllegalStateException("database is down"));
        scheduler.ensureRunning();

        assertThatCode(scheduler::tick).doesNotThrowAnyException();

        verify(future, never()).cancel(false);
        scheduler.ensureRunning();
        verifyScheduled(1);
    }

    @Test
    void stopWithoutATimerDoesNothing() {
        assertThatCode(scheduler::stop).doesNotThrowAnyException();
        verify(future, never()).cancel(false);
    }

    @Test
    void startupStartsTheTimerOnlyWhenAnOrderIsActive() {
        when(service.hasActiveOrders()).thenReturn(false);
        scheduler.onReady();
        verifyScheduled(0);

        when(service.hasActiveOrders()).thenReturn(true);
        scheduler.onReady();
        verifyScheduled(1);
    }

    @Test
    void aFailingStartupCheckDoesNotBreakStartup() {
        when(service.hasActiveOrders()).thenThrow(new IllegalStateException("database is down"));

        assertThatCode(scheduler::onReady).doesNotThrowAnyException();
        verifyScheduled(0);
    }
}
