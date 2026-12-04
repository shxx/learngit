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
 * 门店外部编码映射（契约 5.x）。唯一约束 (system_code, ext_code, active_flag)：
 * 活跃记录 active_flag=1，逻辑删除置 NULL，MySQL 唯一索引忽略 NULL 以便重建。
 */
@Entity
@Table(name = "store_ext_mapping")
@Getter
@Setter
@NoArgsConstructor
public class StoreExtMapping {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "store_code", nullable = false, length = 32)
    private String storeCode;

    @Column(name = "system_code", nullable = false, length = 32)
    private String systemCode;

    @Column(name = "ext_code", nullable = false, length = 64)
    private String extCode;

    @Column(name = "active_flag")
    private Integer activeFlag = 1;

    @Column(name = "reason", length = 255)
    private String reason;

    @Column(name = "created_by", length = 64)
    private String createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
