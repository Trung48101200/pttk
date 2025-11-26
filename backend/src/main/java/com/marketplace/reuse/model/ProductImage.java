package com.marketplace.reuse.model;

public class ProductImage {

    private String url;
    private String alt;
    private boolean primary;

    public ProductImage() {
    }

    public ProductImage(String url, String alt, boolean primary) {
        this.url = url;
        this.alt = alt;
        this.primary = primary;
    }

    public String getUrl() {
        return url;
    }

    public void setUrl(String url) {
        this.url = url;
    }

    public String getAlt() {
        return alt;
    }

    public void setAlt(String alt) {
        this.alt = alt;
    }

    public boolean isPrimary() {
        return primary;
    }

    public void setPrimary(boolean primary) {
        this.primary = primary;
    }
}


