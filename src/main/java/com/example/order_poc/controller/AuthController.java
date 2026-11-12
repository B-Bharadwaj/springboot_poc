package com.example.order_poc.controller;

import com.example.order_poc.dto.AuthResponse;
import com.example.order_poc.dto.ErrorResponse;
import com.example.order_poc.dto.ForgotPasswordRequest;
import com.example.order_poc.dto.LoginRequest;
import com.example.order_poc.dto.MessageResponse;
import com.example.order_poc.dto.RegisterRequest;
import com.example.order_poc.dto.ResetPasswordRequest;
import com.example.order_poc.dto.UserResponse;
import com.example.order_poc.service.AuthService;
import com.example.order_poc.service.PasswordResetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Controller layer: public register and login endpoints.
@RestController
@RequestMapping("/api/auth")
@Tag(name = "Auth", description = "Register and log in")
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordResetService;

    // Spring passes in both services (constructor injection).
    public AuthController(AuthService authService, PasswordResetService passwordResetService) {
        this.authService = authService;
        this.passwordResetService = passwordResetService;
    }

    // 201 with the new user; 400 invalid, 409 email taken.
    @Operation(summary = "Register a new user")
    @ApiResponse(responseCode = "201", description = "User registered",
            content = @Content(schema = @Schema(implementation = UserResponse.class)))
    @ApiResponse(responseCode = "400", description = "Validation failed or malformed JSON",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "409", description = "Email already registered",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    // 200 with a token; 401 on wrong email or password.
    @Operation(summary = "Log in and get a JWT")
    @ApiResponse(responseCode = "200", description = "Logged in",
            content = @Content(schema = @Schema(implementation = AuthResponse.class)))
    @ApiResponse(responseCode = "400", description = "Validation failed or malformed JSON",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "401", description = "Invalid email or password",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    // Always the same 200, so unknown emails stay hidden.
    @Operation(summary = "Request a password reset email")
    @ApiResponse(responseCode = "200", description = "Request accepted",
            content = @Content(schema = @Schema(implementation = MessageResponse.class)))
    @ApiResponse(responseCode = "400", description = "Validation failed or malformed JSON",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @PostMapping("/forgot-password")
    public ResponseEntity<MessageResponse> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        passwordResetService.requestReset(request.getEmail());
        return ResponseEntity.ok(new MessageResponse("If that email exists, a reset link was sent."));
    }

    // 200 on success; 400 invalid input or bad token.
    @Operation(summary = "Set a new password with a reset token")
    @ApiResponse(responseCode = "200", description = "Password updated",
            content = @Content(schema = @Schema(implementation = MessageResponse.class)))
    @ApiResponse(responseCode = "400", description = "Validation failed, or invalid or expired reset token",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @PostMapping("/reset-password")
    public ResponseEntity<MessageResponse> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordResetService.resetPassword(request.getToken(), request.getNewPassword());
        return ResponseEntity.ok(new MessageResponse("Password updated."));
    }
}
