package com.example.order_poc.security;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;

// Who is asking: decides which product fields are shown.
public enum Viewer {
    GUEST, USER, ADMIN;

    // No login or anonymous is GUEST; ROLE_ADMIN is ADMIN; else USER.
    public static Viewer from(Authentication authentication) {
        if (authentication == null || authentication instanceof AnonymousAuthenticationToken
                || !authentication.isAuthenticated()) {
            return GUEST;
        }
        boolean admin = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return admin ? ADMIN : USER;
    }
}
