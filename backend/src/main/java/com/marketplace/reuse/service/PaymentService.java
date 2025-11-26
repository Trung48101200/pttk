package com.marketplace.reuse.service;

import com.marketplace.reuse.dto.CreatePaymentSessionRequest;
import com.marketplace.reuse.exception.BusinessException;
import com.marketplace.reuse.exception.ResourceNotFoundException;
import com.marketplace.reuse.model.PaymentSession;
import com.marketplace.reuse.model.PaymentStatus;
import com.marketplace.reuse.model.Product;
import com.marketplace.reuse.model.ProductStatus;
import com.marketplace.reuse.model.User;
import com.marketplace.reuse.repository.PaymentSessionRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.UUID;

@Service
public class PaymentService {

    private final PaymentSessionRepository paymentSessionRepository;

    public PaymentService(PaymentSessionRepository paymentSessionRepository) {
        this.paymentSessionRepository = paymentSessionRepository;
    }

    public PaymentSession createSession(CreatePaymentSessionRequest request, Product product, User buyer) {
        if (!product.getId().equals(request.productId())) {
            throw new BusinessException("Sản phẩm không hợp lệ cho phiên thanh toán này");
        }
        if (!ProductStatus.AVAILABLE.equals(product.getStatus())) {
            throw new BusinessException("Sản phẩm đã được đặt hoặc bán");
        }
        if (product.getSeller() != null && product.getSeller().getId().equals(buyer.getId())) {
            throw new BusinessException("Bạn không thể mua sản phẩm do chính mình đăng");
        }
        UUID id = UUID.randomUUID();
        Long chargeAmount = calculateChargeAmount(product);
        PaymentSession session = new PaymentSession(
                id,
                product.getId(),
                buyer.getFullName(),
                buyer.getEmail(),
                BigDecimal.valueOf(chargeAmount).setScale(0, RoundingMode.HALF_UP),
                PaymentStatus.PENDING,
                Instant.now(),
                buyer.getId()
        );
        return paymentSessionRepository.save(session);
    }

    public PaymentSession confirmPayment(UUID sessionId, User buyer) {
        PaymentSession session = paymentSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiên thanh toán"));
        if (!session.getBuyerId().equals(buyer.getId())) {
            throw new BusinessException("Bạn không thể xác nhận phiên của người khác");
        }
        session.setStatus(PaymentStatus.PAID);
        return paymentSessionRepository.save(session);
    }

    public PaymentSession requirePaidSession(UUID sessionId, Long productId, Long buyerId) {
        PaymentSession session = paymentSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiên thanh toán"));
        if (!session.getProductId().equals(productId)) {
            throw new BusinessException("Phiên thanh toán không thuộc sản phẩm này");
        }
        if (!PaymentStatus.PAID.equals(session.getStatus())) {
            throw new BusinessException("Phiên thanh toán chưa được VNPay xác nhận");
        }
        if (!session.getBuyerId().equals(buyerId)) {
            throw new BusinessException("Phiên thanh toán không thuộc người dùng này");
        }
        return session;
    }

    public String buildQrContent(PaymentSession session) {
        return "https://pay.vnpay.vn/qr/pos?"
                + "code=VNPAYQR"
                + "&amount=" + session.getAmount()
                + "&orderId=" + session.getId()
                + "&product=" + session.getProductId()
                + "&buyer=" + session.getBuyerName().replace(" ", "%20");
    }

    private Long calculateChargeAmount(Product product) {
        Float saleoff = product.getSaleoff();
        if (saleoff == null || saleoff <= 0) {
            return product.getPrice();
        }
        long discount = Math.round(product.getPrice() * (saleoff / 100f));
        long finalAmount = product.getPrice() - discount;
        return Math.max(finalAmount, 0);
    }
}

