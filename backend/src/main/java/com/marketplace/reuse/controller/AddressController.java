package com.marketplace.reuse.controller;

import com.marketplace.reuse.dto.AdministrativeUnitResponse;
import com.marketplace.reuse.service.AdministrativeUnitService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/address")
public class AddressController {

    private final AdministrativeUnitService administrativeUnitService;

    public AddressController(AdministrativeUnitService administrativeUnitService) {
        this.administrativeUnitService = administrativeUnitService;
    }

    @GetMapping("/provinces")
    public List<AdministrativeUnitResponse> getProvinces() {
        return administrativeUnitService.getProvinces();
    }

    @GetMapping("/districts")
    public List<AdministrativeUnitResponse> getDistricts(@RequestParam("provinceCode") String provinceCode) {
        return administrativeUnitService.getDistricts(provinceCode);
    }

    @GetMapping("/wards")
    public List<AdministrativeUnitResponse> getWards(@RequestParam("districtCode") String districtCode) {
        return administrativeUnitService.getWards(districtCode);
    }
}



