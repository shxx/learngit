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

@Entity
@Table(name = "field_permission")
@Getter
@Setter
@NoArgsConstructor
public class FieldPermission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "role_id", nullable = false)
    private Long roleId;

    @Column(name = "field_key", nullable = false, length = 64)
    private String fieldKey;

    /** FULL / MASKED / HIDDEN */
    @Column(name = "perm_level", nullable = false, length = 16)
    private String level;
}
