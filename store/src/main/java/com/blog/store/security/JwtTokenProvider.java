package com.blog.store.security;

import com.blog.store.domain.entity.User;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Base64;
import java.util.Date;
import java.util.UUID;

@Component
@Slf4j
public class JwtTokenProvider {

    private final SecretKey secretKey;
    private final long expirationMs;
    private final long tempTokenExpirationMs = 5 * 60 * 1000; // 5 minutes for temp tokens

    public JwtTokenProvider(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration}") long expirationMs) {
        this.secretKey = Keys.hmacShaKeyFor(Base64.getDecoder().decode(secret));
        this.expirationMs = expirationMs;
    }

    public String generateToken(User user) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + expirationMs);

        return Jwts.builder()
                .subject(user.getEmail())
                .claim("userId", user.getId().toString())
                .claim("role", user.getRole().name())
                .issuedAt(now)
                .expiration(expiryDate)
                .signWith(secretKey)
                .compact();
    }

    /**
     * Generates a temporary token for 2FA flow.
     * This token is short-lived and used to complete authentication after TOTP verification.
     */
    public String generateTempToken(User user, String purpose) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + tempTokenExpirationMs);

        return Jwts.builder()
                .subject(user.getEmail())
                .claim("userId", user.getId().toString())
                .claim("purpose", purpose) // "totp_verify" or "totp_setup"
                .claim("temp", true)
                .issuedAt(now)
                .expiration(expiryDate)
                .signWith(secretKey)
                .compact();
    }

    /**
     * Generates a setup token that includes the TOTP secret.
     */
    public String generateSetupToken(User user, String totpSecret) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + tempTokenExpirationMs);

        return Jwts.builder()
                .subject(user.getEmail())
                .claim("userId", user.getId().toString())
                .claim("purpose", "totp_setup")
                .claim("totpSecret", totpSecret)
                .claim("temp", true)
                .issuedAt(now)
                .expiration(expiryDate)
                .signWith(secretKey)
                .compact();
    }

    public String getEmailFromToken(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        return claims.getSubject();
    }

    public Claims getClaimsFromToken(String token) {
        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean validateToken(String token) {
        try {
            Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token);
            return true;
        } catch (MalformedJwtException ex) {
            log.error("Invalid JWT token");
        } catch (ExpiredJwtException ex) {
            log.error("Expired JWT token");
        } catch (UnsupportedJwtException ex) {
            log.error("Unsupported JWT token");
        } catch (IllegalArgumentException ex) {
            log.error("JWT claims string is empty");
        }
        return false;
    }

    /**
     * Validates a temporary token and checks its purpose.
     */
    public boolean validateTempToken(String token, String expectedPurpose) {
        try {
            Claims claims = getClaimsFromToken(token);
            Boolean isTemp = claims.get("temp", Boolean.class);
            String purpose = claims.get("purpose", String.class);
            
            return Boolean.TRUE.equals(isTemp) && expectedPurpose.equals(purpose);
        } catch (Exception e) {
            log.error("Invalid temp token", e);
            return false;
        }
    }

    public long getExpirationMs() {
        return expirationMs;
    }
}
