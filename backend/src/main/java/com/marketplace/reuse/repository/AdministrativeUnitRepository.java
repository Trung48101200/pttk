package com.marketplace.reuse.repository;

import com.marketplace.reuse.model.AdministrativeUnit;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface AdministrativeUnitRepository extends MongoRepository<AdministrativeUnit, String> {
    List<AdministrativeUnit> findByLevel(Integer level);
    List<AdministrativeUnit> findByParentCode(String parentCode);
    List<AdministrativeUnit> findByParentCodeOrderByNameAsc(String parentCode);
}



