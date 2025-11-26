package com.marketplace.reuse.controller;

import com.marketplace.reuse.dto.AuthResponse;
import com.marketplace.reuse.dto.LoginRequest;
import com.marketplace.reuse.dto.RegisterRequest;
import com.marketplace.reuse.dto.UpdateBankInfoRequest;
import com.marketplace.reuse.model.User;
import com.marketplace.reuse.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/me")
    public AuthResponse profile(@RequestHeader("X-Auth-Token") String token) {
        User user = authService.requireUser(token);
        return new AuthResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                token,
                user.getPhone(),
                user.getBankAccountNumber(),
                user.getBankName()
        );
    }

    @PatchMapping("/bank")
    public AuthResponse updateBankInfo(@RequestHeader("X-Auth-Token") String token,
                                       @Valid @RequestBody UpdateBankInfoRequest request) {
        return authService.updateBankInfo(token, request);
    }
}

