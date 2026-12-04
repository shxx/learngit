package com.wehotel.ledger.masterdata.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * 主编码序列（如 STORE_MD → MD+8 位）。通过 LAST_INSERT_ID 原子自增，避免并发重号。
 */
@Entity
@Table(name = "code_sequence")
@Getter
@Setter
@NoArgsConstructor
public class CodeSequence {

    @Id
    @Column(name = "seq_name", length = 32)
    private String seqName;

    @Column(name = "next_val", nullable = false)
    private long nextVal;
}
