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
 * 字典项（契约 3.x）。唯一约束 (type, code)。
 */
@Entity
@Table(name = "dict_item")
@Getter
@Setter
@NoArgsConstructor
public class DictItem {

    public static final String STATUS_ENABLED = "ENABLED";
    public static final String STATUS_DISABLED = "DISABLED";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "type", nullable = false, length = 32)
    private String type;

    @Column(name = "code", nullable = false, length = 64)
    private String code;

    @Column(name = "name", nullable = false, length = 128)
    private String name;

    @Column(name = "sort_no", nullable = false)
    private int sortNo;

    @Column(name = "status", nullable = false, length = 16)
    private String status = STATUS_ENABLED;

    @Column(name = "extra_json", columnDefinition = "json")
    private String extraJson;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
