package com.marketplace.reuse.controller;

import com.marketplace.reuse.dto.AddCartItemRequest;
import com.marketplace.reuse.dto.CartItemView;
import com.marketplace.reuse.dto.UpdateCartItemRequest;
import com.marketplace.reuse.model.User;
import com.marketplace.reuse.service.AuthService;
import com.marketplace.reuse.service.CartService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;
    private final AuthService authService;

    public CartController(CartService cartService, AuthService authService) {
        this.cartService = cartService;
        this.authService = authService;
    }

    @GetMapping
    public List<CartItemView> list(@RequestHeader("X-Auth-Token") String token) {
        User user = authService.requireUser(token);
        return cartService.list(user.getId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CartItemView add(@RequestHeader("X-Auth-Token") String token,
                            @Valid @RequestBody AddCartItemRequest request) {
        User user = authService.requireUser(token);
        return cartService.add(user.getId(), request);
    }

    @PutMapping("/{id}")
    public CartItemView update(@PathVariable("id") Long id,
                               @RequestHeader("X-Auth-Token") String token,
                               @Valid @RequestBody UpdateCartItemRequest request) {
        User user = authService.requireUser(token);
        return cartService.update(user.getId(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") Long id, @RequestHeader("X-Auth-Token") String token) {
        User user = authService.requireUser(token);
        cartService.delete(user.getId(), id);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clear(@RequestHeader("X-Auth-Token") String token) {
        User user = authService.requireUser(token);
        cartService.clear(user.getId());
    }
}
