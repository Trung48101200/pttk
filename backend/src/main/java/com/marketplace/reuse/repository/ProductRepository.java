package com.marketplace.reuse.repository;

import com.marketplace.reuse.model.Product;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ProductRepository extends MongoRepository<Product, Long> {
    List<Product> findBySeller_Id(Long sellerId);
    List<Product> findByNameContainingIgnoreCase(String keyword);
}

