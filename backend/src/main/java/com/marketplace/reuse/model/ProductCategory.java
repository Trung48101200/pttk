package com.marketplace.reuse.model;

public enum ProductCategory {
    TECHNOLOGY("technology", "Đồ công nghệ"),
    HOUSEWARE("houseware", "Đồ gia dụng"),
    FASHION("fashion", "Quần áo"),
    OTHER("other", "Khác");

    private final String code;
    private final String label;

    ProductCategory(String code, String label) {
        this.code = code;
        this.label = label;
    }

    public String getCode() {
        return code;
    }

    public String getLabel() {
        return label;
    }

    public static ProductCategory fromCode(String code) {
        for (ProductCategory category : values()) {
            if (category.code.equalsIgnoreCase(code)) {
                return category;
            }
        }
        return OTHER;
    }
}
