package com.marketplace.reuse.dto;

import jakarta.validation.constraints.NotNull;

public record CalculateDistanceRequest(
        @NotNull Long productId
) {
}



