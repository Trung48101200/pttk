package com.marketplace.reuse.dto;

import jakarta.validation.constraints.NotBlank;

public record UpdateBankInfoRequest(
        @NotBlank(message = "Vui lòng nhập số tài khoản")
        String bankAccountNumber,
        @NotBlank(message = "Vui lòng chọn ngân hàng thụ hưởng")
        String bankName,
        String phone
) {
}
