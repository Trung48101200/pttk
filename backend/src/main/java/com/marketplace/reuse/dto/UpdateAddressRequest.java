package com.marketplace.reuse.dto;

import jakarta.validation.constraints.NotBlank;

public record UpdateAddressRequest(
        @NotBlank String street,
        @NotBlank String ward,
        String wardCode,
        @NotBlank String district,
        String districtCode,
        @NotBlank String city,
        String cityCode,
        String province,
        String postalCode
) {
}

