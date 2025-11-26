package com.marketplace.reuse.service;

import com.marketplace.reuse.dto.CreatePurchaseRequest;
import com.marketplace.reuse.dto.UpdatePurchaseStatusRequest;
import com.marketplace.reuse.exception.ResourceNotFoundException;
import com.marketplace.reuse.exception.UnauthorizedException;
import com.marketplace.reuse.model.Product;
import com.marketplace.reuse.model.ProductStatus;
import com.marketplace.reuse.model.PurchaseRequest;
import com.marketplace.reuse.model.PurchaseStatus;
import com.marketplace.reuse.model.User;
import com.marketplace.reuse.repository.PurchaseRequestRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class PurchaseService {

    private final PurchaseRequestRepository purchaseRequestRepository;
    private final ProductService productService;
    private final SequenceGeneratorService sequenceGeneratorService;

    public PurchaseService(PurchaseRequestRepository purchaseRequestRepository,
                           ProductService productService,
                           SequenceGeneratorService sequenceGeneratorService) {
        this.purchaseRequestRepository = purchaseRequestRepository;
        this.productService = productService;
        this.sequenceGeneratorService = sequenceGeneratorService;
    }

    public List<PurchaseRequest> findAll() {
        return purchaseRequestRepository.findAll();
    }

    public List<PurchaseRequest> findByBuyer(Long buyerId) {
        return purchaseRequestRepository.findByBuyerId(buyerId);
    }

    public List<PurchaseRequest> findBySeller(Long sellerId) {
        List<Product> products = productService.findBySeller(sellerId);
        if (products.isEmpty()) {
            return List.of();
        }
        List<Long> productIds = products.stream().map(Product::getId).toList();
        return purchaseRequestRepository.findByProductIdIn(productIds);
    }

    public PurchaseRequest create(CreatePurchaseRequest request, UUID sessionId, User buyer) {
        Long id = sequenceGeneratorService.generateSequence(PurchaseRequest.SEQUENCE_NAME);
        PurchaseRequest purchase = new PurchaseRequest(
                id,
                request.productId(),
                buyer.getFullName(),
                buyer.getEmail(),
                request.message(),
                PurchaseStatus.WAITING_SELLER,
                sessionId,
                Instant.now(),
                buyer.getId()
        );
        purchaseRequestRepository.save(purchase);
        productService.updateStatus(request.productId(), ProductStatus.PENDING_CONFIRMATION);
        return purchase;
    }

    public PurchaseRequest updateStatus(Long id, UpdatePurchaseStatusRequest request, User seller) {
        PurchaseRequest purchase = purchaseRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu mua hàng"));
        Product product = productService.getOrThrow(purchase.getProductId());
        if (product.getSeller() != null && !product.getSeller().getId().equals(seller.getId())) {
            throw new UnauthorizedException("Bạn không thể xử lý yêu cầu cho sản phẩm của người khác");
        }
        purchase.setStatus(request.status());
        if (request.status() == PurchaseStatus.ACCEPTED) {
            productService.updateStatus(purchase.getProductId(), ProductStatus.SOLD);
        } else if (request.status() == PurchaseStatus.REJECTED) {
            productService.updateStatus(purchase.getProductId(), ProductStatus.AVAILABLE);
        }
        return purchaseRequestRepository.save(purchase);
    }
}

