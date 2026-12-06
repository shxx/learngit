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

/** 外部身份绑定：本期 (provider, external_id) 与 (provider, account_id) 均 1:1（HOTE-14 D1）。 */
@Entity
@Table(name = "account_external_identity")
@Getter
@Setter
@NoArgsConstructor
public class AccountExternalIdentity {

    public static final String PROVIDER_FEISHU = "FEISHU";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @Column(name = "provider", nullable = false, length = 16)
    private String provider;

    @Column(name = "external_id", nullable = false, length = 128)
    private String externalId;

    @Column(name = "bound_at", nullable = false)
    private LocalDateTime boundAt;
}
