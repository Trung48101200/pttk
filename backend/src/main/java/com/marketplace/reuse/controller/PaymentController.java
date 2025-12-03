package com.marketplace.reuse.controller;

import com.marketplace.reuse.dto.CalculateDistanceRequest;
import com.marketplace.reuse.dto.CalculateDistanceResponse;
import com.marketplace.reuse.dto.CreatePaymentSessionRequest;
import com.marketplace.reuse.dto.PaymentSessionResponse;
import com.marketplace.reuse.model.PaymentSession;
import com.marketplace.reuse.model.Product;
import com.marketplace.reuse.service.DistanceService;
import com.marketplace.reuse.service.PaymentService;
import com.marketplace.reuse.service.ProductService;
import com.marketplace.reuse.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final ProductService productService;
    private final AuthService authService;
    private final DistanceService distanceService;

    public PaymentController(PaymentService paymentService, ProductService productService, AuthService authService,
                             DistanceService distanceService) {
        this.paymentService = paymentService;
        this.productService = productService;
        this.authService = authService;
        this.distanceService = distanceService;
    }

    @PostMapping("/distance")
    public CalculateDistanceResponse calculateDistance(@RequestHeader("X-Auth-Token") String token,
                                                       @Valid @RequestBody CalculateDistanceRequest request) {
        var buyer = authService.requireUser(token);
        Product product = productService.getOrThrow(request.productId());
        if (buyer.getAddress() == null) {
            return new CalculateDistanceResponse(null, null, "Vui lòng cập nhật địa chỉ giao hàng");
        }
        if (product.getSeller() == null || product.getSeller().getAddress() == null) {
            return new CalculateDistanceResponse(null, null, "Người bán chưa cập nhật địa chỉ");
        }
        try {
            Double distanceKm = distanceService.calculateDistance(
                    product.getSeller().getAddress(),
                    buyer.getAddress()
            );
            Long shippingFee = calculateShippingFee(distanceKm);
            return new CalculateDistanceResponse(distanceKm, shippingFee, null);
        } catch (Exception e) {
            return new CalculateDistanceResponse(null, null, e.getMessage());
        }
    }

    @PostMapping("/session")
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentSessionResponse createSession(@RequestHeader("X-Auth-Token") String token,
                                                @Valid @RequestBody CreatePaymentSessionRequest request) {
        var buyer = authService.requireUser(token);
        PaymentSession session = paymentService.createSession(request, productService.getOrThrow(request.productId()), buyer);
        return toResponse(session);
    }

    @PostMapping("/{sessionId}/confirm")
    public PaymentSessionResponse confirm(@PathVariable("sessionId") UUID sessionId,
                                          @RequestHeader("X-Auth-Token") String token) {
        var buyer = authService.requireUser(token);
        PaymentSession session = paymentService.confirmPayment(sessionId, buyer);
        return toResponse(session);
    }

    private PaymentSessionResponse toResponse(PaymentSession session) {
        return new PaymentSessionResponse(
                session.getId(),
                session.getProductId(),
                session.getBuyerName(),
                session.getBuyerEmail(),
                session.getAmount().doubleValue(),
                session.getShippingFee() != null ? session.getShippingFee().doubleValue() : null,
                session.getDistanceKm(),
                session.getStatus(),
                paymentService.buildQrContent(session),
                session.getCreatedAt()
        );
    }

    private Long calculateShippingFee(Double distanceKm) {
        if (distanceKm <= 5) {
            return 12_000L;
        } else if (distanceKm <= 20) {
            return 30_000L;
        } else if (distanceKm <= 100) {
            return 50_000L;
        } else {
            return 100_000L;
        }
    }
}

