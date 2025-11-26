package com.marketplace.reuse.service;

import com.marketplace.reuse.dto.AddCartItemRequest;
import com.marketplace.reuse.dto.CartItemView;
import com.marketplace.reuse.dto.UpdateCartItemRequest;
import com.marketplace.reuse.exception.BusinessException;
import com.marketplace.reuse.exception.ResourceNotFoundException;
import com.marketplace.reuse.model.CartItem;
import com.marketplace.reuse.model.Product;
import com.marketplace.reuse.model.ProductStatus;
import com.marketplace.reuse.repository.CartItemRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class CartService {

    private final CartItemRepository cartItemRepository;
    private final ProductService productService;
    private final SequenceGeneratorService sequenceGeneratorService;

    public CartService(CartItemRepository cartItemRepository,
                       ProductService productService,
                       SequenceGeneratorService sequenceGeneratorService) {
        this.cartItemRepository = cartItemRepository;
        this.productService = productService;
        this.sequenceGeneratorService = sequenceGeneratorService;
    }

    public List<CartItemView> list(Long userId) {
        return cartItemRepository.findByUserId(userId)
                .stream()
                .map(this::toView)
                .toList();
    }

    public CartItemView add(Long userId, AddCartItemRequest request) {
        Product product = productService.getOrThrow(request.productId());
        if (product.getSeller() != null && product.getSeller().getId().equals(userId)) {
            throw new BusinessException("Bạn không thể thêm sản phẩm của chính mình vào giỏ hàng");
        }
        if (!ProductStatus.AVAILABLE.equals(product.getStatus())) {
            throw new BusinessException("Sản phẩm đã hết hàng hoặc không còn mở bán");
        }
        CartItem existing = cartItemRepository.findByUserIdAndProductId(userId, product.getId()).orElse(null);
        if (existing != null) {
            existing.setQuantity(existing.getQuantity() + request.quantity());
            return toView(cartItemRepository.save(existing));
        }
        Long id = sequenceGeneratorService.generateSequence(CartItem.SEQUENCE_NAME);
        CartItem item = new CartItem(id, userId, product.getId(), request.quantity(), Instant.now());
        return toView(cartItemRepository.save(item));
    }

    public CartItemView update(Long userId, Long id, UpdateCartItemRequest request) {
        CartItem item = cartItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm trong giỏ hàng"));
        if (!item.getUserId().equals(userId)) {
            throw new BusinessException("Bạn không thể chỉnh sửa giỏ hàng của người khác");
        }
        item.setQuantity(request.quantity());
        return toView(cartItemRepository.save(item));
    }

    public void delete(Long userId, Long id) {
        CartItem item = cartItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm trong giỏ hàng"));
        if (!item.getUserId().equals(userId)) {
            throw new BusinessException("Bạn không thể chỉnh sửa giỏ hàng của người khác");
        }
        cartItemRepository.delete(item);
    }

    public void clear(Long userId) {
        cartItemRepository.deleteByUserId(userId);
    }

    private CartItemView toView(CartItem item) {
        Product product = productService.getOrThrow(item.getProductId());
        return new CartItemView(item.getId(), item.getProductId(), item.getQuantity(), item.getAddedAt(), product);
    }
}