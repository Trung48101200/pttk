package com.marketplace.reuse.dto;

import com.marketplace.reuse.model.Product;

import java.time.Instant;

public record CartItemView(
        Long id,
        Long productId,
        Integer quantity,
        Instant addedAt,
        Product product
) {
}
