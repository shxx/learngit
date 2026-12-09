package com.wehotel.ledger.iam.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "account")
@Getter
@Setter
@NoArgsConstructor
public class Account {

    public static final String DOMAIN_INTERNAL = "INTERNAL";
    public static final String DOMAIN_EXTERNAL = "EXTERNAL";
    public static final String STATUS_ACTIVE = "ACTIVE";
    public static final String STATUS_DISABLED = "DISABLED";
    public static final String STATUS_FROZEN = "FROZEN";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account", nullable = false, length = 64)
    private String account;

    @Column(name = "name", nullable = false, length = 64)
    private String name;

    @Column(name = "domain", nullable = false, length = 16)
    private String domain = DOMAIN_INTERNAL;

    @Column(name = "password_hash", length = 100)
    private String passwordHash;

    @Column(name = "status", nullable = false, length = 16)
    private String status = STATUS_ACTIVE;

    @Column(name = "source", nullable = false, length = 16)
    private String source = "LOCAL";

    @Column(name = "org_id")
    private Long orgId;

    @Column(name = "store_code", length = 32)
    private String storeCode;

    @Column(name = "phone", length = 32)
    private String phone;

    @Column(name = "mfa_required", nullable = false)
    private boolean mfaRequired = true;

    @Column(name = "mfa_secret", length = 64)
    private String mfaSecret;

    @Column(name = "account_expire_at")
    private LocalDateTime accountExpireAt;

    @Column(name = "last_login_at")
    private LocalDateTime lastLoginAt;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
