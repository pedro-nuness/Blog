package com.blog.store.service;

import dev.samstevens.totp.code.CodeGenerator;
import dev.samstevens.totp.code.CodeVerifier;
import dev.samstevens.totp.code.DefaultCodeGenerator;
import dev.samstevens.totp.code.DefaultCodeVerifier;
import dev.samstevens.totp.code.HashingAlgorithm;
import dev.samstevens.totp.exceptions.QrGenerationException;
import dev.samstevens.totp.qr.QrData;
import dev.samstevens.totp.qr.QrGenerator;
import dev.samstevens.totp.qr.ZxingPngQrGenerator;
import dev.samstevens.totp.secret.DefaultSecretGenerator;
import dev.samstevens.totp.secret.SecretGenerator;
import dev.samstevens.totp.time.SystemTimeProvider;
import dev.samstevens.totp.time.TimeProvider;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Base64;

/**
 * Service for handling TOTP (Time-based One-Time Password) operations.
 * Used for Two-Factor Authentication (2FA).
 */
@Service
@Slf4j
public class TotpService {

    private final SecretGenerator secretGenerator;
    private final CodeGenerator codeGenerator;
    private final CodeVerifier codeVerifier;
    private final QrGenerator qrGenerator;

    @Value("${app.totp.issuer:Blog Admin}")
    private String issuer;

    public TotpService() {
        this.secretGenerator = new DefaultSecretGenerator(32);
        this.codeGenerator = new DefaultCodeGenerator(HashingAlgorithm.SHA1, 6);
        TimeProvider timeProvider = new SystemTimeProvider();
        this.codeVerifier = new DefaultCodeVerifier(codeGenerator, timeProvider);
        this.qrGenerator = new ZxingPngQrGenerator();
    }

    /**
     * Generates a new TOTP secret for a user.
     * 
     * @return Base32 encoded secret
     */
    public String generateSecret() {
        return secretGenerator.generate();
    }

    /**
     * Generates a QR code image as Base64 data URL for authenticator app setup.
     * 
     * @param secret The TOTP secret
     * @param email The user's email (used as label in authenticator app)
     * @return Base64 encoded PNG image as data URL
     */
    public String generateQrCodeDataUrl(String secret, String email) {
        QrData qrData = new QrData.Builder()
                .label(email)
                .secret(secret)
                .issuer(issuer)
                .algorithm(HashingAlgorithm.SHA1)
                .digits(6)
                .period(30)
                .build();

        try {
            byte[] imageData = qrGenerator.generate(qrData);
            String base64Image = Base64.getEncoder().encodeToString(imageData);
            return "data:image/png;base64," + base64Image;
        } catch (QrGenerationException e) {
            log.error("Failed to generate QR code for user: {}", email, e);
            throw new RuntimeException("Failed to generate QR code", e);
        }
    }

    /**
     * Verifies a TOTP code against a secret.
     * 
     * @param secret The user's TOTP secret
     * @param code The 6-digit code to verify
     * @return true if the code is valid
     */
    public boolean verifyCode(String secret, String code) {
        if (secret == null || code == null) {
            return false;
        }
        
        // Clean up the code (remove spaces and non-digits)
        String cleanCode = code.replaceAll("[^0-9]", "");
        
        if (cleanCode.length() != 6) {
            return false;
        }
        
        return codeVerifier.isValidCode(secret, cleanCode);
    }

    /**
     * Gets the manual entry key for authenticator apps that don't support QR codes.
     * 
     * @param secret The TOTP secret
     * @return The secret formatted for manual entry
     */
    public String getManualEntryKey(String secret) {
        // Format secret in groups of 4 for easier reading
        StringBuilder formatted = new StringBuilder();
        for (int i = 0; i < secret.length(); i++) {
            if (i > 0 && i % 4 == 0) {
                formatted.append(" ");
            }
            formatted.append(secret.charAt(i));
        }
        return formatted.toString();
    }
}
