package com.blog.store.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request for setting up TOTP (2FA) for the first time.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TotpSetupRequest {

    @NotBlank(message = "TOTP code is required")
    @Size(min = 6, max = 6, message = "TOTP code must be 6 digits")
    private String code;

    @NotBlank(message = "Setup token is required")
    private String setupToken;
}
