package com.wehotel.ledger.iam.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** 飞书授权 state：服务端生成、TTL 300s、原子一次性消费（HOTE-14 D4）。 */
@Entity
@Table(name = "oauth_state")
@Getter
@Setter
@NoArgsConstructor
public class OAuthState {

    @Id
    @Column(name = "state", nullable = false, length = 64)
    private String state;

    @Column(name = "redirect_url", length = 256)
    private String redirectUrl;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "consumed", nullable = false)
    private boolean consumed;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
