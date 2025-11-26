package com.marketplace.reuse.dto;

import com.marketplace.reuse.model.PurchaseStatus;
import jakarta.validation.constraints.NotNull;

public record UpdatePurchaseStatusRequest(@NotNull PurchaseStatus status) {
}

