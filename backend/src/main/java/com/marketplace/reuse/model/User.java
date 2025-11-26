package com.marketplace.reuse.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.time.LocalDate;

@Document(collection = "users")
public class User {

    public static final String SEQUENCE_NAME = "users_sequence";

    @Id
    private Long id;
    private String fullName;
    private String cccd;
    private boolean cccdVerified;
    private LocalDate dob;
    private Address address;
    private String email;
    private boolean emailConfirmed;
    private String phone;
    private String bankAccountNumber;
    private String bankName;
    @JsonIgnore
    private String passwordDigest;
    private String role;
    private String imageUrl;
    private Instant createdAt;

    public User() {
    }

    public User(Long id, String fullName, String cccd, boolean cccdVerified, LocalDate dob, Address address,
                String email, boolean emailConfirmed, String phone, String bankAccountNumber, String bankName,
                String passwordDigest, String role, String imageUrl, Instant createdAt) {
        this.id = id;
        this.fullName = fullName;
        this.cccd = cccd;
        this.cccdVerified = cccdVerified;
        this.dob = dob;
        this.address = address;
        this.email = email;
        this.emailConfirmed = emailConfirmed;
        this.phone = phone;
        this.bankAccountNumber = bankAccountNumber;
        this.bankName = bankName;
        this.passwordDigest = passwordDigest;
        this.role = role;
        this.imageUrl = imageUrl;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getCccd() {
        return cccd;
    }

    public void setCccd(String cccd) {
        this.cccd = cccd;
    }

    public boolean isCccdVerified() {
        return cccdVerified;
    }

    public void setCccdVerified(boolean cccdVerified) {
        this.cccdVerified = cccdVerified;
    }

    public LocalDate getDob() {
        return dob;
    }

    public void setDob(LocalDate dob) {
        this.dob = dob;
    }

    public Address getAddress() {
        return address;
    }

    public void setAddress(Address address) {
        this.address = address;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public boolean isEmailConfirmed() {
        return emailConfirmed;
    }

    public void setEmailConfirmed(boolean emailConfirmed) {
        this.emailConfirmed = emailConfirmed;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getBankAccountNumber() {
        return bankAccountNumber;
    }

    public void setBankAccountNumber(String bankAccountNumber) {
        this.bankAccountNumber = bankAccountNumber;
    }

    public String getBankName() {
        return bankName;
    }

    public void setBankName(String bankName) {
        this.bankName = bankName;
    }

    public String getPasswordDigest() {
        return passwordDigest;
    }

    public void setPasswordDigest(String passwordDigest) {
        this.passwordDigest = passwordDigest;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}

