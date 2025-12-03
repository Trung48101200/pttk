package com.marketplace.reuse.service;

import com.marketplace.reuse.dto.AuthResponse;
import com.marketplace.reuse.dto.LoginRequest;
import com.marketplace.reuse.dto.RegisterRequest;
import com.marketplace.reuse.dto.UpdateAddressRequest;
import com.marketplace.reuse.dto.UpdateBankInfoRequest;
import com.marketplace.reuse.exception.BusinessException;
import com.marketplace.reuse.exception.UnauthorizedException;
import com.marketplace.reuse.model.Address;
import com.marketplace.reuse.model.User;
import com.marketplace.reuse.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final SequenceGeneratorService sequenceGeneratorService;
    private final Map<String, User> tokenStore = new ConcurrentHashMap<>();

    public AuthService(UserRepository userRepository, SequenceGeneratorService sequenceGeneratorService) {
        this.userRepository = userRepository;
        this.sequenceGeneratorService = sequenceGeneratorService;
    }

    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().toLowerCase();
        if (userRepository.findByEmail(normalizedEmail).isPresent()) {
            throw new BusinessException("Email đã tồn tại, vui lòng đăng nhập");
        }
        Long id = sequenceGeneratorService.generateSequence(User.SEQUENCE_NAME);
        User user = new User();
        user.setId(id);
        user.setFullName(request.fullName());
        user.setEmail(normalizedEmail);
        user.setPasswordDigest(request.password());
        user.setPhone(request.phone());
        user.setBankAccountNumber(request.bankAccountNumber());
        user.setBankName(request.bankName());
        user.setCreatedAt(Instant.now());
        user.setRole("USER");
        user.setEmailConfirmed(false);
        user.setCccdVerified(false);
        User saved = userRepository.save(user);
        return issueToken(saved);
    }

    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().toLowerCase();
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new UnauthorizedException("Sai email hoặc mật khẩu"));
        if (!request.password().equals(user.getPasswordDigest())) {
            throw new UnauthorizedException("Sai email hoặc mật khẩu");
        }
        return issueToken(user);
    }

    public AuthResponse updateBankInfo(String token, UpdateBankInfoRequest request) {
        User user = requireUser(token);
        user.setBankAccountNumber(request.bankAccountNumber());
        user.setBankName(request.bankName());
        if (request.phone() != null && !request.phone().isBlank()) {
            user.setPhone(request.phone());
        }
        User saved = userRepository.save(user);
        tokenStore.put(token, saved);
        return buildAuthResponse(saved, token);
    }

    public User updateAddress(String token, UpdateAddressRequest request) {
        User user = requireUser(token);
        Address address = new Address();
        address.setStreet(request.street());
        address.setWard(request.ward());
        if (request.wardCode() != null && !request.wardCode().isBlank()) {
            // Store ward code if provided (for future reference)
        }
        address.setDistrict(request.district());
        if (request.districtCode() != null && !request.districtCode().isBlank()) {
            // Store district code if provided
        }
        address.setCity(request.city());
        if (request.cityCode() != null && !request.cityCode().isBlank()) {
            // Store city code if provided
        }
        if (request.province() != null && !request.province().isBlank()) {
            address.setProvince(request.province());
        }
        if (request.postalCode() != null && !request.postalCode().isBlank()) {
            address.setPostalCode(request.postalCode());
        }
        address.setCountry("Vietnam");
        user.setAddress(address);
        User saved = userRepository.save(user);
        tokenStore.put(token, saved);
        return saved;
    }

    public User requireUser(String token) {
        if (token == null || token.isBlank()) {
            throw new UnauthorizedException("Thiếu mã phiên đăng nhập");
        }
        User user = tokenStore.get(token);
        if (user == null) {
            throw new UnauthorizedException("Phiên đăng nhập không hợp lệ hoặc đã hết hạn");
        }
        return userRepository.findById(user.getId())
                .map(refreshed -> {
                    tokenStore.put(token, refreshed);
                    return refreshed;
                })
                .orElseThrow(() -> new UnauthorizedException("Tài khoản không còn tồn tại"));
    }

    public User getUser(Long id) {
        return userRepository.findById(id).orElse(null);
    }

    private AuthResponse issueToken(User user) {
        String token = UUID.randomUUID().toString();
        tokenStore.put(token, user);
        return buildAuthResponse(user, token);
    }

    private AuthResponse buildAuthResponse(User user, String token) {
        return new AuthResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                token,
                user.getPhone(),
                user.getBankAccountNumber(),
                user.getBankName()
        );
    }
}

