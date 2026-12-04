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
@Table(name = "org_node")
@Getter
@Setter
@NoArgsConstructor
public class OrgNode {

    public static final int LEVEL_REGION = 1;
    public static final int LEVEL_CITY = 2;
    public static final int LEVEL_STORE = 3;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "code", nullable = false, length = 32)
    private String code;

    @Column(name = "name", nullable = false, length = 64)
    private String name;

    @Column(name = "node_level", nullable = false)
    private int level;

    @Column(name = "parent_id")
    private Long parentId;

    @Column(name = "path", nullable = false, length = 512)
    private String path;

    @Column(name = "store_code", length = 32)
    private String storeCode;

    @Column(name = "status", nullable = false, length = 16)
    private String status = "ACTIVE";

    @Column(name = "sort_no", nullable = false)
    private int sortNo;

    @Column(name = "source", nullable = false, length = 16)
    private String source = "LOCAL";

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
