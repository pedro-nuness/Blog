package com.blog.store.controller.admin;

import com.blog.store.dto.request.AuthRequest;
import com.blog.store.dto.request.CreateUserRequest;
import com.blog.store.dto.request.TotpSetupRequest;
import com.blog.store.dto.request.TotpVerifyRequest;
import com.blog.store.dto.response.LoginResponse;
import com.blog.store.dto.response.UserResponse;
import com.blog.store.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Admin - Authentication", description = "Authentication endpoints with 2FA support")
public class AuthController {

    private final UserService userService;

    @PostMapping("/login")
    @Operation(summary = "Login", description = "Authenticate user. Returns TOTP_REQUIRED or TOTP_SETUP_REQUIRED if 2FA is needed.")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody AuthRequest request) {
        LoginResponse response = userService.login(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/totp/verify")
    @Operation(summary = "Verify TOTP", description = "Verify TOTP code during login (for users with 2FA enabled)")
    public ResponseEntity<LoginResponse> verifyTotp(@Valid @RequestBody TotpVerifyRequest request) {
        LoginResponse response = userService.verifyTotp(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/totp/setup")
    @Operation(summary = "Complete TOTP Setup", description = "Complete 2FA setup for new users by verifying their first TOTP code")
    public ResponseEntity<LoginResponse> completeTotpSetup(@Valid @RequestBody TotpSetupRequest request) {
        LoginResponse response = userService.completeTotpSetup(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/register")
    @Operation(summary = "Register new user", description = "Create a new admin user (requires SUPER_ADMIN)")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody CreateUserRequest request) {
        UserResponse response = userService.createUser(request);
        return ResponseEntity.ok(response);
    }
}
