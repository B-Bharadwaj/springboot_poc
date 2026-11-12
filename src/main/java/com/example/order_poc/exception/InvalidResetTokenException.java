package com.example.order_poc.exception;

// Thrown for a missing, expired or used reset token.
public class InvalidResetTokenException extends RuntimeException {

    public InvalidResetTokenException() {
        super("Invalid or expired reset token");
    }
}
