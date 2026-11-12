package com.example.order_poc.repository;

import com.example.order_poc.model.PasswordResetToken;
import com.example.order_poc.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

// Repository layer: database access for password reset tokens.
public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {

    // Derived query: SELECT ... WHERE token_hash = ?
    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    // Derived query: a user's tokens WHERE used = false
    List<PasswordResetToken> findByUserAndUsedFalse(User user);
}
