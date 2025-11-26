package com.marketplace.reuse.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "purchase_requests")
public class PurchaseRequest {

    public static final String SEQUENCE_NAME = "purchase_requests_sequence";

    @Id
    private Long id;
    private Long productId;
    private String buyerName;
    private String buyerEmail;
    private String message;
    private PurchaseStatus status;
    private UUID paymentSessionId;
    private Instant requestedAt;
    private Long buyerId;

    public PurchaseRequest() {
    }

    public PurchaseRequest(Long id, Long productId, String buyerName, String buyerEmail, String message,
                           PurchaseStatus status, UUID paymentSessionId, Instant requestedAt, Long buyerId) {
        this.id = id;
        this.productId = productId;
        this.buyerName = buyerName;
        this.buyerEmail = buyerEmail;
        this.message = message;
        this.status = status;
        this.paymentSessionId = paymentSessionId;
        this.requestedAt = requestedAt;
        this.buyerId = buyerId;
    }

    public Long getId() {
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

    public String getMessage() {
        return message;
    }

    public PurchaseStatus getStatus() {
        return status;
    }

    public void setStatus(PurchaseStatus status) {
        this.status = status;
    }

    public UUID getPaymentSessionId() {
        return paymentSessionId;
    }

    public Instant getRequestedAt() {
        return requestedAt;
    }

    public Long getBuyerId() {
        return buyerId;
    }
}

