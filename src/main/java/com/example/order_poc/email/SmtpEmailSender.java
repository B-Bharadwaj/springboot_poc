package com.example.order_poc.email;

import com.example.order_poc.config.AppProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

// Sends plain-text emails through the spring.mail.* SMTP server.
@Component
@Slf4j
public class SmtpEmailSender implements EmailSender {

    private static final String SUBJECT = "Reset your password";

    private final JavaMailSender mailSender;
    private final AppProperties appProperties;

    // Spring passes in the auto-configured mail sender and config.
    public SmtpEmailSender(JavaMailSender mailSender, AppProperties appProperties) {
        this.mailSender = mailSender;
        this.appProperties = appProperties;
    }

    @Override
    public void sendPasswordReset(String to, String link) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject(SUBJECT);
        message.setText("Use this link within " + appProperties.reset().expirationMinutes()
                + " minutes to choose a new password: " + link
                + ". If you did not ask for this, ignore this email.");
        try {
            mailSender.send(message);
        } catch (MailException e) {
            // No address, link or exception text: they may contain both.
            log.warn("Could not send reset email");
        }
    }
}
