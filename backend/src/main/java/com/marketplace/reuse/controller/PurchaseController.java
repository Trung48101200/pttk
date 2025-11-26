package com.marketplace.reuse.controller;

import com.marketplace.reuse.dto.CreatePurchaseRequest;
import com.marketplace.reuse.dto.UpdatePurchaseStatusRequest;
import com.marketplace.reuse.model.PurchaseRequest;
import com.marketplace.reuse.model.User;
import com.marketplace.reuse.service.PaymentService;
import com.marketplace.reuse.service.ProductService;
import com.marketplace.reuse.service.PurchaseService;
import com.marketplace.reuse.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/purchases")
public class PurchaseController {

    private final PurchaseService purchaseService;
    private final PaymentService paymentService;
    private final ProductService productService;
    private final AuthService authService;

    public PurchaseController(PurchaseService purchaseService, PaymentService paymentService,
                              ProductService productService, AuthService authService) {
        this.purchaseService = purchaseService;
        this.paymentService = paymentService;
        this.productService = productService;
        this.authService = authService;
    }

    @GetMapping
    public List<PurchaseRequest> listPurchases() {
        return purchaseService.findAll();
    }

    @GetMapping("/mine")
    public List<PurchaseRequest> listMine(@RequestHeader("X-Auth-Token") String token) {
        User buyer = authService.requireUser(token);
        return purchaseService.findByBuyer(buyer.getId());
    }

    @GetMapping("/seller")
    public List<PurchaseRequest> listSellerRequests(@RequestHeader("X-Auth-Token") String token) {
        User seller = authService.requireUser(token);
        return purchaseService.findBySeller(seller.getId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PurchaseRequest createPurchase(@RequestHeader("X-Auth-Token") String token,
                                          @Valid @RequestBody CreatePurchaseRequest request) {
        User buyer = authService.requireUser(token);
        paymentService.requirePaidSession(request.paymentSessionId(), request.productId(), buyer.getId());
        productService.getOrThrow(request.productId());
        return purchaseService.create(request, request.paymentSessionId(), buyer);
    }

    @PatchMapping("/{id}/status")
    public PurchaseRequest updateStatus(@PathVariable("id") Long id,
                                        @RequestHeader("X-Auth-Token") String token,
                                        @Valid @RequestBody UpdatePurchaseStatusRequest request) {
        User seller = authService.requireUser(token);
        return purchaseService.updateStatus(id, request, seller);
    }
}

