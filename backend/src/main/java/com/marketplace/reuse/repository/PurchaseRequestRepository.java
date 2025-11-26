package com.marketplace.reuse.repository;

import com.marketplace.reuse.model.PurchaseRequest;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface PurchaseRequestRepository extends MongoRepository<PurchaseRequest, Long> {
    java.util.List<PurchaseRequest> findByBuyerId(Long buyerId);
    java.util.List<PurchaseRequest> findByProductIdIn(java.util.List<Long> productIds);
}

