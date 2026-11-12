package com.example.order_poc.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// DTO: JSON body for a token-based password reset.
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ResetPasswordRequest {

    @NotBlank(message = "token is required")
    private String token;

    @NotBlank(message = "newPassword is required")
    // Same limits as register; BCrypt uses 72 bytes.
    @Size(min = 8, max = 72, message = "newPassword must be 8 to 72 characters")
    private String newPassword;
}
