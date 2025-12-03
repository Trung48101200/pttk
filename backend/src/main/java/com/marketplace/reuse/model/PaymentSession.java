package com.marketplace.reuse.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Document(collection = "payment_sessions")
public class PaymentSession {

    @Id
    private UUID id;
    private Long productId;
    private String buyerName;
    private String buyerEmail;
    private BigDecimal amount;
    private BigDecimal shippingFee;
    private Double distanceKm;
    private PaymentStatus status;
    private Instant createdAt;
    private Long buyerId;

    public PaymentSession() {
    }

    public PaymentSession(UUID id, Long productId, String buyerName, String buyerEmail,
                          BigDecimal amount, PaymentStatus status, Instant createdAt, Long buyerId) {
        this.id = id;
        this.productId = productId;
        this.buyerName = buyerName;
        this.buyerEmail = buyerEmail;
        this.amount = amount;
        this.status = status;
        this.createdAt = createdAt;
        this.buyerId = buyerId;
    }

    public UUID getId() {
        return id;
    }

    public Long getProductId() {
        return productId;
    }

    public String getBuyerName() {
        return buyerName;
    }

    public String getBuyerEmail() {
        return buyerEmail;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public PaymentStatus getStatus() {
        return status;
    }

    public void setStatus(PaymentStatus status) {
        this.status = status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Long getBuyerId() {
        return buyerId;
    }

    public BigDecimal getShippingFee() {
        return shippingFee;
    }

    public void setShippingFee(BigDecimal shippingFee) {
        this.shippingFee = shippingFee;
    }

    public Double getDistanceKm() {
        return distanceKm;
    }

    public void setDistanceKm(Double distanceKm) {
        this.distanceKm = distanceKm;
    }
}

