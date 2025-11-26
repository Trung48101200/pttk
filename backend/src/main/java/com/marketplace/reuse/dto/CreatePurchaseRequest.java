package com.marketplace.reuse.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record CreatePurchaseRequest(
        @NotNull Long productId,
        String message,
        @NotNull UUID paymentSessionId
) {
}

