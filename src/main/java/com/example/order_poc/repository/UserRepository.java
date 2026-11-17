package com.example.order_poc.repository;

import com.example.order_poc.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

// Repository layer: database access for users.
public interface UserRepository extends JpaRepository<User, Long> {

    // Derived query: SELECT ... WHERE email = ?
    Optional<User> findByEmail(String email);

    // Derived query: true if a user has this email.
    boolean existsByEmail(String email);

    // Atomic +1; the row stays locked until commit, so one user's orders queue up.
    // Runs a bulk UPDATE; flushAutomatically saves pending changes first, and the session is not cleared.
    @Modifying(flushAutomatically = true)
    // JPQL query written by hand instead of derived from the method name.
    @Query("update User u set u.orderCounter = u.orderCounter + 1 where u.id = :id")
    int incrementOrderCounter(Long id);

    // Reads the counter straight from the database.
    @Query("select u.orderCounter from User u where u.id = :id")
    int findOrderCounter(Long id);
}
