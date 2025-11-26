package com.marketplace.reuse.controller;

import com.marketplace.reuse.dto.CreateProductRequest;
import com.marketplace.reuse.dto.UpdateProductRequest;
import com.marketplace.reuse.dto.UpdateProductStatusRequest;
import com.marketplace.reuse.model.Category;
import com.marketplace.reuse.model.Product;
import com.marketplace.reuse.model.User;
import com.marketplace.reuse.service.AuthService;
import com.marketplace.reuse.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;
    private final AuthService authService;

    public ProductController(ProductService productService, AuthService authService) {
        this.productService = productService;
        this.authService = authService;
    }

    @GetMapping
    public List<Product> listProducts(@RequestParam(name = "q", required = false) String keyword) {
        return productService.findAll(keyword);
    }

    @GetMapping("/{id}")
    public Product getProduct(@PathVariable("id") Long id) {
        return productService.getOrThrow(id);
    }

    @GetMapping("/categories")
    public List<Category> listCategories() {
        return productService.getAvailableCategories();
    }

    @GetMapping("/mine")
    public List<Product> listMine(@RequestHeader("X-Auth-Token") String token) {
        User seller = authService.requireUser(token);
        return productService.findBySeller(seller.getId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Product createProduct(@RequestHeader("X-Auth-Token") String token,
                                 @Valid @RequestBody CreateProductRequest request) {
        User seller = authService.requireUser(token);
        return productService.create(request, seller);
    }

    @PutMapping("/{id}")
    public Product updateProduct(@PathVariable("id") Long id,
                                 @RequestHeader("X-Auth-Token") String token,
                                 @Valid @RequestBody UpdateProductRequest request) {
        User seller = authService.requireUser(token);
        return productService.update(id, request, seller);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProduct(@PathVariable("id") Long id,
                              @RequestHeader("X-Auth-Token") String token) {
        User seller = authService.requireUser(token);
        productService.delete(id, seller);
    }

    @PatchMapping("/{id}/status")
    public Product updateStatus(@PathVariable("id") Long id,
                                @RequestHeader("X-Auth-Token") String token,
                                @Valid @RequestBody UpdateProductStatusRequest request) {
        User seller = authService.requireUser(token);
        Product product = productService.getOrThrow(id);
        if (product.getSeller() != null && !product.getSeller().getId().equals(seller.getId())) {
            throw new com.marketplace.reuse.exception.UnauthorizedException("Bạn không thể chỉnh sửa sản phẩm của người khác");
        }
        return productService.updateStatus(id, request.status());
    }
}

