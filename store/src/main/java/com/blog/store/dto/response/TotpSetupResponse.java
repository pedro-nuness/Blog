package com.blog.store.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Response when 2FA setup is required for a user.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TotpSetupResponse {

    /**
     * Indicates this response requires TOTP setup
     */
    private boolean requiresTotpSetup;

    /**
     * Temporary token used to complete the setup
     */
    private String setupToken;

    /**
     * QR code as Base64 data URL for scanning with authenticator app
     */
    private String qrCodeDataUrl;

    /**
     * Manual entry key for authenticator apps that don't support QR codes
     */
    private String manualEntryKey;

    /**
     * User email (for display purposes)
     */
    private String email;
}
