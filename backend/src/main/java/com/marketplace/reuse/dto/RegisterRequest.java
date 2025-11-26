package com.marketplace.reuse.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank String fullName,
        @Email String email,
        @Size(min = 6, message = "Mật khẩu phải có ít nhất 6 ký tự") String password,
        String phone,
        String bankAccountNumber,
        String bankName
) {
}

