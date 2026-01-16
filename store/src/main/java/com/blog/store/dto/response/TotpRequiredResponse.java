package com.blog.store.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Response when 2FA verification is required during login.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TotpRequiredResponse {

    /**
     * Indicates this response requires TOTP verification
     */
    private boolean requiresTotp;

    /**
     * Temporary token used to complete the login after TOTP verification
     */
    private String tempToken;

    /**
     * User email (for display purposes)
     */
    private String email;
}
