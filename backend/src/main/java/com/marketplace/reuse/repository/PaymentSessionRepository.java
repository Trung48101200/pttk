package com.marketplace.reuse.repository;

import com.marketplace.reuse.model.PaymentSession;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.UUID;

public interface PaymentSessionRepository extends MongoRepository<PaymentSession, UUID> {
}

