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
 * 门店合规异常标记（契约 9.5 / 架构 §5.2）。由 lifecycle 模块在生产期写入，本模块只读展示。
 */
@Entity
@Table(name = "store_tag")
@Getter
@Setter
@NoArgsConstructor
public class StoreTag {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "store_code", nullable = false, length = 32)
    private String storeCode;

    @Column(name = "tag_code", nullable = false, length = 64)
    private String tagCode;

    @Column(name = "tag_label", nullable = false, length = 128)
    private String tagLabel;

    @Column(name = "active_flag", nullable = false)
    private int activeFlag = 1;

    @Column(name = "since", nullable = false)
    private LocalDateTime since;
}
