package com.marketplace.reuse.controller;

import com.marketplace.reuse.dto.CreatePaymentSessionRequest;
import com.marketplace.reuse.dto.PaymentSessionResponse;
import com.marketplace.reuse.model.PaymentSession;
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

    public PaymentController(PaymentService paymentService, ProductService productService, AuthService authService) {
        this.paymentService = paymentService;
        this.productService = productService;
        this.authService = authService;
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
                session.getStatus(),
                paymentService.buildQrContent(session),
                session.getCreatedAt()
        );
    }
}

