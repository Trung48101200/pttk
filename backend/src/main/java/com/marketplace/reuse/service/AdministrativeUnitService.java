package com.marketplace.reuse.service;

import com.marketplace.reuse.dto.AdministrativeUnitResponse;
import com.marketplace.reuse.repository.AdministrativeUnitRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class AdministrativeUnitService {

    private final AdministrativeUnitRepository repository;
    private final AdministrativeDataSeeder dataSeeder;

    public AdministrativeUnitService(AdministrativeUnitRepository repository, AdministrativeDataSeeder dataSeeder) {
        this.repository = repository;
        this.dataSeeder = dataSeeder;
    }

    public List<AdministrativeUnitResponse> getProvinces() {
        return repository.findByLevel(1).stream()
                .sorted((a, b) -> a.getName().compareToIgnoreCase(b.getName()))
                .map(unit -> new AdministrativeUnitResponse(unit.getCode(), unit.getName(), unit.getType()))
                .collect(Collectors.toList());
    }

    public List<AdministrativeUnitResponse> getDistricts(String provinceCode) {
        return repository.findByParentCodeOrderByNameAsc(provinceCode).stream()
                .filter(unit -> unit.getLevel() == 2)
                .map(unit -> new AdministrativeUnitResponse(unit.getCode(), unit.getName(), unit.getType()))
                .collect(Collectors.toList());
    }

    public List<AdministrativeUnitResponse> getWards(String districtCode) {
        return repository.findByParentCodeOrderByNameAsc(districtCode).stream()
                .filter(unit -> unit.getLevel() == 3)
                .map(unit -> new AdministrativeUnitResponse(unit.getCode(), unit.getName(), unit.getType()))
                .collect(Collectors.toList());
    }

    @PostConstruct
    public void seedData() {
        // Luôn gọi seedFullData để đảm bảo dữ liệu đầy đủ
        // seedFullData sẽ tự kiểm tra và chỉ seed những gì còn thiếu
        dataSeeder.seedFullData();
    }

}

