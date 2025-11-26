package com.marketplace.reuse.dto;

import com.marketplace.reuse.model.Product;

import java.time.Instant;

public record CartItemResponse(
        Long id,
        Integer quantity,
        Instant addedAt,
        Product product
) {
}


