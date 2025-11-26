package com.marketplace.reuse.dto;

import jakarta.validation.constraints.NotNull;

public record CreatePaymentSessionRequest(
        @NotNull Long productId
) {
}

