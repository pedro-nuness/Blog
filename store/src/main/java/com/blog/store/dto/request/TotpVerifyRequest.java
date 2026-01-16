package com.blog.store.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request for verifying TOTP code during login.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TotpVerifyRequest {

    @NotBlank(message = "TOTP code is required")
    @Size(min = 6, max = 6, message = "TOTP code must be 6 digits")
    private String code;

    @NotBlank(message = "Temporary token is required")
    private String tempToken;
}
