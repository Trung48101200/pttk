package com.marketplace.reuse.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "administrative_units")
public class AdministrativeUnit {

    @Id
    private String code;
    private String name;
    private String type; // PROVINCE, DISTRICT, WARD
    private String parentCode; // Mã đơn vị cha
    private Integer level; // 1: Tỉnh, 2: Quận/Huyện, 3: Phường/Xã

    public AdministrativeUnit() {
    }

    public AdministrativeUnit(String code, String name, String type, String parentCode, Integer level) {
        this.code = code;
        this.name = name;
        this.type = type;
        this.parentCode = parentCode;
        this.level = level;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getParentCode() {
        return parentCode;
    }

    public void setParentCode(String parentCode) {
        this.parentCode = parentCode;
    }

    public Integer getLevel() {
        return level;
    }

    public void setLevel(Integer level) {
        this.level = level;
    }
}



