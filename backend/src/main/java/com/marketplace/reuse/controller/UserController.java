package com.marketplace.reuse.controller;

import com.marketplace.reuse.dto.AuthResponse;
import com.marketplace.reuse.dto.UpdateAddressRequest;
import com.marketplace.reuse.dto.UpdateBankInfoRequest;
import com.marketplace.reuse.model.User;
import com.marketplace.reuse.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final AuthService authService;
    public UserController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/me")
    public User currentUser(@RequestHeader("X-Auth-Token") String token) {
        return authService.requireUser(token);
    }

    @PutMapping("/me/bank")
    public AuthResponse updateBankInfo(@RequestHeader("X-Auth-Token") String token,
                                       @Valid @RequestBody UpdateBankInfoRequest request) {
        return authService.updateBankInfo(token, request);
    }

    @PutMapping("/me/address")
    public User updateAddress(@RequestHeader("X-Auth-Token") String token,
                              @Valid @RequestBody UpdateAddressRequest request) {
        return authService.updateAddress(token, request);
    }
}
