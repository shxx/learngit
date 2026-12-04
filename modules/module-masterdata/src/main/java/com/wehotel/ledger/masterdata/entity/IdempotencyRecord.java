package com.wehotel.ledger.masterdata.entity;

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

/**
 * 写接口幂等记录（架构 §6.3）。唯一约束 (account_id, idem_key) 兜底并发重复提交。
 */
@Entity
@Table(name = "idempotency_record")
@Getter
@Setter
@NoArgsConstructor
public class IdempotencyRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "idem_key", nullable = false, length = 64)
    private String idemKey;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @Column(name = "endpoint", nullable = false, length = 64)
    private String endpoint;

    @Column(name = "result_json", nullable = false, columnDefinition = "json")
    private String resultJson;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
