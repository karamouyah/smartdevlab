package com.smartdevlab.controller;

import com.smartdevlab.controller.ApiDtos.*;
import com.smartdevlab.security.SecurityConfig;
import com.smartdevlab.service.AdminQuotaService;
import com.smartdevlab.service.AuthService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class AuthController {

    private final AuthService authService;
    private final AdminQuotaService adminQuotaService;

    public AuthController(AuthService authService, AdminQuotaService adminQuotaService) {
        this.authService = authService;
        this.adminQuotaService = adminQuotaService;
    }

    @PostMapping("/auth/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        var result = authService.login(req.email(), req.password());
        return new AuthResponse(result.token(), UserDto.from(result.user()));
    }

    @PostMapping("/auth/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        var result = authService.registerStudent(req.fullName(), req.email(), req.password());
        return new AuthResponse(result.token(), UserDto.from(result.user()));
    }

    @GetMapping("/users/me")
    public UserDto me(Authentication auth) {
        return UserDto.from(authService.getUser(SecurityConfig.currentUserId(auth)));
    }

    @GetMapping("/users/me/quotas")
    public List<QuotaTransactionDto> myQuotaHistory(Authentication auth) {
        return adminQuotaService.listQuotaHistory(SecurityConfig.currentUserId(auth)).stream()
                .map(QuotaTransactionDto::from)
                .toList();
    }
}
