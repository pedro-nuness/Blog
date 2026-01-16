package com.blog.store.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Unified login response that handles different authentication scenarios:
 * 1. Direct login (TOTP enabled and verified)
 * 2. TOTP verification required (TOTP enabled but needs code)
 * 3. TOTP setup required (TOTP not configured yet)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class LoginResponse {

    /**
     * Authentication status
     */
    private LoginStatus status;

    // Fields for successful authentication
    private String accessToken;
    private String tokenType;
    private Long expiresIn;
    private UserResponse user;

    // Fields for TOTP verification required
    private String tempToken;

    // Fields for TOTP setup required
    private String setupToken;
    private String qrCodeDataUrl;
    private String manualEntryKey;

    // Common field
    private String email;

    public enum LoginStatus {
        SUCCESS,           // Authentication complete, includes accessToken
        TOTP_REQUIRED,     // User has TOTP enabled, needs to verify code
        TOTP_SETUP_REQUIRED // User needs to set up TOTP for the first time
    }

    /**
     * Create a successful login response
     */
    public static LoginResponse success(String accessToken, long expiresIn, UserResponse user) {
        return LoginResponse.builder()
                .status(LoginStatus.SUCCESS)
                .accessToken(accessToken)
                .tokenType("Bearer")
                .expiresIn(expiresIn)
                .user(user)
                .build();
    }

    /**
     * Create a response indicating TOTP verification is required
     */
    public static LoginResponse totpRequired(String tempToken, String email) {
        return LoginResponse.builder()
                .status(LoginStatus.TOTP_REQUIRED)
                .tempToken(tempToken)
                .email(email)
                .build();
    }

    /**
     * Create a response indicating TOTP setup is required
     */
    public static LoginResponse totpSetupRequired(String setupToken, String qrCodeDataUrl, 
                                                   String manualEntryKey, String email) {
        return LoginResponse.builder()
                .status(LoginStatus.TOTP_SETUP_REQUIRED)
                .setupToken(setupToken)
                .qrCodeDataUrl(qrCodeDataUrl)
                .manualEntryKey(manualEntryKey)
                .email(email)
                .build();
    }
}
