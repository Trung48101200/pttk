package com.marketplace.reuse.controller;

import com.marketplace.reuse.repository.AdministrativeUnitRepository;
import com.marketplace.reuse.service.AdministrativeDataSeeder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdministrativeDataSeeder dataSeeder;
    private final AdministrativeUnitRepository repository;

    public AdminController(AdministrativeDataSeeder dataSeeder, AdministrativeUnitRepository repository) {
        this.dataSeeder = dataSeeder;
        this.repository = repository;
    }

    @GetMapping("/address-data-status")
    public Map<String, Object> getAddressDataStatus() {
        Map<String, Object> status = new HashMap<>();
        status.put("total", repository.count());
        status.put("provinces", repository.findByLevel(1).size());
        status.put("districts", repository.findByLevel(2).size());
        status.put("wards", repository.findByLevel(3).size());
        return status;
    }

    @PostMapping("/seed-address-data")
    public Map<String, Object> seedAddressData() {
        long beforeCount = repository.count();
        dataSeeder.seedFullData();
        long afterCount = repository.count();
        
        Map<String, Object> result = new HashMap<>();
        result.put("message", "Đã seed dữ liệu địa giới hành chính");
        result.put("before", beforeCount);
        result.put("after", afterCount);
        result.put("added", afterCount - beforeCount);
        result.put("provinces", repository.findByLevel(1).size());
        result.put("districts", repository.findByLevel(2).size());
        result.put("wards", repository.findByLevel(3).size());
        return result;
    }
}

