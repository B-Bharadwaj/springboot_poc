package com.example.order_poc.service;

import com.example.order_poc.config.AppProperties;
import com.example.order_poc.email.EmailSender;
import com.example.order_poc.exception.InvalidResetTokenException;
import com.example.order_poc.model.PasswordResetToken;
import com.example.order_poc.model.User;
import com.example.order_poc.repository.PasswordResetTokenRepository;
import com.example.order_poc.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

// Service layer: issues and redeems one-time password reset tokens.
@Service
public class PasswordResetService {

    private static final int TOKEN_BYTES = 32;

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailSender emailSender;
    private final AppProperties appProperties;
    private final SecureRandom secureRandom = new SecureRandom();

    // Spring passes in repositories, encoder, email sender, config.
    public PasswordResetService(UserRepository userRepository, PasswordResetTokenRepository tokenRepository,
                                PasswordEncoder passwordEncoder, EmailSender emailSender,
                                AppProperties appProperties) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailSender = emailSender;
        this.appProperties = appProperties;
    }

    // Returns normally for any email, so accounts stay hidden.
    @Transactional
    public void requestReset(String email) {
        // Generated before the lookup, so both paths do similar work.
        String rawToken = newRawToken();
        String tokenHash = sha256Hex(rawToken);
        User user = userRepository.findByEmail(normalizeEmail(email)).orElse(null);
        if (user == null) {
            return;
        }
        markUnusedTokensUsed(user);

        PasswordResetToken token = new PasswordResetToken();
        token.setUser(user);
        token.setTokenHash(tokenHash);
        LocalDateTime now = LocalDateTime.now();
        token.setCreatedAt(now);
        token.setExpiresAt(now.plusMinutes(appProperties.reset().expirationMinutes()));
        // Flush first, so a database error stops the email.
        tokenRepository.saveAndFlush(token);

        String link = appProperties.reset().baseUrl() + "/reset-password?token=" + rawToken;
        emailSender.sendPasswordReset(user.getEmail(), link);
    }

    // Sets the new password; the token works only once.
    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        PasswordResetToken token = tokenRepository.findByTokenHash(sha256Hex(rawToken))
                .orElseThrow(InvalidResetTokenException::new);
        if (token.isUsed() || !token.getExpiresAt().isAfter(LocalDateTime.now())) {
            throw new InvalidResetTokenException();
        }
        User user = token.getUser();
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        token.setUsed(true);
        markUnusedTokensUsed(user);
    }

    // Older links stop working once a newer one exists.
    private void markUnusedTokensUsed(User user) {
        tokenRepository.findByUserAndUsedFalse(user).forEach(t -> t.setUsed(true));
    }

    // 32 random bytes as URL-safe Base64. 
    private String newRawToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    // SHA-256 as 64 lower-case hex characters.
    private static String sha256Hex(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }

    // Same rule as AuthService: trim and lower-case.
    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
