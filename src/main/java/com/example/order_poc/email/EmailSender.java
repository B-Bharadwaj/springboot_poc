package com.example.order_poc.email;

// Sends emails; SmtpEmailSender is the only implementation.
public interface EmailSender {

    void sendPasswordReset(String to, String link);
}
