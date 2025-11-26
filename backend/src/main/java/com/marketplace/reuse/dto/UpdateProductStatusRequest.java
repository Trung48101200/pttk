package com.marketplace.reuse.dto;

import com.marketplace.reuse.model.ProductStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateProductStatusRequest(@NotNull ProductStatus status) {
}

