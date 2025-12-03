package com.marketplace.reuse.dto;

public record CalculateDistanceResponse(
        Double distanceKm,
        Long shippingFee,
        String errorMessage
) {
}



