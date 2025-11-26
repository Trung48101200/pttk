package com.marketplace.reuse.dto;

public record AuthResponse(
        Long userId,
        String fullName,
        String email,
        String token,
        String phone,
        String bankAccountNumber,
        String bankName
) {
}

