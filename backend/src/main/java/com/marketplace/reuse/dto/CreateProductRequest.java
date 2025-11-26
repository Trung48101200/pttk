package com.marketplace.reuse.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record CreateProductRequest(
        @NotBlank String name,
        @NotNull @Min(1) Integer quantity,
        @NotNull @Min(0) Long price,
        Float saleoff,
        @NotBlank String state,
        @NotBlank String detail,
        String note,
        @NotNull @NotEmpty List<@NotBlank String> categoryCodes,
        @NotNull @NotEmpty List<@Valid ImagePayload> images
) {

    public record ImagePayload(
            @NotBlank String url,
            String alt,
            Boolean primary
    ) {
    }
}

