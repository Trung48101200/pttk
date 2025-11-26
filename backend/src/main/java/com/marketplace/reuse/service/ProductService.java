package com.marketplace.reuse.service;

import com.marketplace.reuse.dto.CreateProductRequest;
import com.marketplace.reuse.dto.UpdateProductRequest;
import com.marketplace.reuse.exception.BusinessException;
import com.marketplace.reuse.exception.ResourceNotFoundException;
import com.marketplace.reuse.model.Category;
import com.marketplace.reuse.model.Category;
import com.marketplace.reuse.model.Product;
import com.marketplace.reuse.model.ProductCategory;
import com.marketplace.reuse.model.ProductImage;
import com.marketplace.reuse.model.ProductStatus;
import com.marketplace.reuse.model.User;
import com.marketplace.reuse.repository.ProductRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ProductService {

    private static final List<Category> CATEGORY_CATALOG = EnumSet.allOf(ProductCategory.class).stream()
            .map(category -> new Category(category.getCode(), category.getLabel()))
            .collect(Collectors.toUnmodifiableList());

    private final ProductRepository productRepository;
    private final SequenceGeneratorService sequenceGeneratorService;

    public ProductService(ProductRepository productRepository, SequenceGeneratorService sequenceGeneratorService) {
        this.productRepository = productRepository;
        this.sequenceGeneratorService = sequenceGeneratorService;
    }

    public List<Product> findAll(String keyword) {
        if (keyword == null || keyword.isBlank()) {
        return productRepository.findAll();
        }
        return productRepository.findByNameContainingIgnoreCase(keyword.trim());
    }

    public List<Product> findBySeller(Long sellerId) {
        return productRepository.findBySeller_Id(sellerId);
    }

    public Product create(CreateProductRequest request, User seller) {
        ensureSellerBankInfo(seller);
        Long id = sequenceGeneratorService.generateSequence(Product.SEQUENCE_NAME);
        Product product = new Product();
        product.setId(id);
        product.setSeller(seller);
        applyWriteFields(product, request.name(), request.quantity(), request.price(),
                request.saleoff(), request.state(), request.detail(), request.note(),
                request.categoryCodes(), request.images());
        product.setStatus(ProductStatus.AVAILABLE);
        product.setCreatedAt(Instant.now());
        return productRepository.save(product);
    }

    public Product update(Long id, UpdateProductRequest request, User seller) {
        Product product = getOrThrow(id);
        if (product.getSeller() != null && !product.getSeller().getId().equals(seller.getId())) {
            throw new BusinessException("Bạn không thể chỉnh sửa sản phẩm của người khác");
        }
        applyWriteFields(product, request.name(), request.quantity(), request.price(),
                request.saleoff(), request.state(), request.detail(), request.note(),
                request.categoryCodes(), request.images());
        return productRepository.save(product);
    }

    public void delete(Long id, User seller) {
        Product product = getOrThrow(id);
        if (product.getSeller() != null && !product.getSeller().getId().equals(seller.getId())) {
            throw new BusinessException("Bạn không thể xoá sản phẩm của người khác");
        }
        productRepository.delete(product);
    }

    public Product getOrThrow(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với id " + id));
    }

    public Product updateStatus(Long id, ProductStatus status) {
        Product product = getOrThrow(id);
        product.setStatus(status);
        return productRepository.save(product);
    }

    public List<Category> getAvailableCategories() {
        return CATEGORY_CATALOG.stream()
                .map(category -> new Category(category.getCode(), category.getName()))
                .toList();
    }

    @PostConstruct
    public void seedData() {
        if (productRepository.count() > 0) {
            return;
        }
        addSeedProduct("iPhone 13 Pro 128GB",
                "Máy đẹp 98%, pin còn 90%, đầy đủ phụ kiện theo máy.",
                "Dòng Pro cao cấp với khả năng chụp hình xuất sắc.",
                14500000L,
                1,
                "LIKE_NEW",
                List.of(ProductCategory.TECHNOLOGY),
                List.of("https://images.unsplash.com/photo-1661961113245-89f77651718f"));

        addSeedProduct("Robot hút bụi thông minh",
                "Robot hút bụi điều hướng laser, phù hợp căn hộ 80m2.",
                "Đầy đủ phụ kiện, bảo hành 3 tháng.",
                5200000L,
                3,
                "USED",
                List.of(ProductCategory.HOUSEWARE),
                List.of("https://images.unsplash.com/photo-1581578731548-c64695cc6952"));
    }

    private void addSeedProduct(String name,
                                String detail,
                                String note,
                                Long price,
                                Integer quantity,
                                String state,
                                List<ProductCategory> categories,
                                List<String> images) {
        Long id = sequenceGeneratorService.generateSequence(Product.SEQUENCE_NAME);
        Product product = new Product();
        product.setId(id);
        product.setName(name);
        product.setDetail(detail);
        product.setNote(note);
        product.setPrice(price);
        product.setQuantity(quantity);
        product.setState(state);
        product.setSaleoff(0f);
        product.setCategories(categories.stream()
                .map(category -> new Category(category.getCode(), category.getLabel()))
                .toList());
        product.setImages(mapImagesFromUrls(images, name));
        product.setStatus(ProductStatus.AVAILABLE);
        product.setCreatedAt(Instant.now());
        productRepository.save(product);
    }

    private void applyWriteFields(Product product,
                                  String name,
                                  Integer quantity,
                                  Long price,
                                  Float saleoff,
                                  String state,
                                  String detail,
                                  String note,
                                  List<String> categoryCodes,
                                  List<CreateProductRequest.ImagePayload> images) {
        product.setName(name);
        product.setQuantity(quantity);
        product.setPrice(price);
        product.setSaleoff(Optional.ofNullable(saleoff).orElse(0f));
        product.setState(state);
        product.setDetail(detail);
        product.setNote(note);
        product.setCategories(mapCategories(categoryCodes));
        product.setImages(mapImages(images, name));
    }

    private List<Category> mapCategories(List<String> categoryCodes) {
        if (categoryCodes == null || categoryCodes.isEmpty()) {
            throw new BusinessException("Vui lòng chọn ít nhất một danh mục");
        }
        EnumSet<ProductCategory> categories = EnumSet.noneOf(ProductCategory.class);
        for (String code : categoryCodes) {
            if (code == null || code.isBlank()) {
                continue;
            }
            categories.add(ProductCategory.fromCode(code));
        }
        if (categories.isEmpty()) {
            categories.add(ProductCategory.OTHER);
        }
        return categories.stream()
                .map(category -> new Category(category.getCode(), category.getLabel()))
                .toList();
    }

    private List<ProductImage> mapImages(List<CreateProductRequest.ImagePayload> images, String productName) {
        if (images == null || images.isEmpty()) {
            return List.of();
        }
        List<ProductImage> result = new ArrayList<>();
        for (int i = 0; i < images.size(); i++) {
            CreateProductRequest.ImagePayload payload = images.get(i);
            if (payload.url() == null || payload.url().isBlank()) {
                continue;
            }
            ProductImage image = new ProductImage(
                    payload.url(),
                    payload.alt() != null ? payload.alt() : defaultAlt(productName, i),
                    payload.primary() != null ? payload.primary() : i == 0
            );
            result.add(image);
        }
        return result;
    }

    private List<ProductImage> mapImagesFromUrls(List<String> urls, String productName) {
        if (urls == null || urls.isEmpty()) {
            return List.of();
        }
        List<ProductImage> images = new ArrayList<>();
        for (int i = 0; i < urls.size(); i++) {
            images.add(new ProductImage(urls.get(i), defaultAlt(productName, i), i == 0));
        }
        return images;
    }

    private String defaultAlt(String productName, int index) {
        String baseName = (productName == null || productName.isBlank()) ? "Ảnh sản phẩm" : productName;
        return baseName + " - hình " + (index + 1);
    }

    private void ensureSellerBankInfo(User seller) {
        if (seller.getBankAccountNumber() == null || seller.getBankAccountNumber().isBlank()
                || seller.getBankName() == null || seller.getBankName().isBlank()) {
            throw new BusinessException("Vui lòng cập nhật thông tin tài khoản ngân hàng trước khi đăng bán");
        }
    }
}