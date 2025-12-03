package com.marketplace.reuse.dto;

import com.marketplace.reuse.model.PaymentStatus;

import java.time.Instant;
import java.util.UUID;

public record PaymentSessionResponse(
        UUID sessionId,
        Long productId,
        String buyerName,
        String buyerEmail,
        Double amount,
        Double shippingFee,
        Double distanceKm,
        PaymentStatus status,
        String qrContent,
        Instant createdAt
) {
}

