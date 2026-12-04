package com.wehotel.ledger.masterdata.service;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 门店主编码生成：MD + 8 位序列（契约 4.3 [待确认 10.1 #2]）。
 * 借助 LAST_INSERT_ID(next_val + 1) 行内原子自增，update 与 select 必须同连接（@Transactional 保证）。
 */
@Component
public class StoreCodeGenerator {

    static final String SEQ_NAME = "STORE_MD";
    static final long START_VALUE = 10_000_001L;

    private final JdbcTemplate jdbcTemplate;

    public StoreCodeGenerator(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public String nextCode() {
        long value = incrementOrInitialize();
        return "MD" + String.format("%08d", value);
    }

    private long incrementOrInitialize() {
        int updated = jdbcTemplate.update(
                "update code_sequence set next_val = LAST_INSERT_ID(next_val + 1) where seq_name = ?", SEQ_NAME);
        if (updated == 1) {
            return lastInsertId();
        }
        try {
            jdbcTemplate.update("insert into code_sequence(seq_name, next_val) values (?, ?)",
                    SEQ_NAME, START_VALUE);
            return START_VALUE;
        } catch (DuplicateKeyException concurrentInit) {
            jdbcTemplate.update(
                    "update code_sequence set next_val = LAST_INSERT_ID(next_val + 1) where seq_name = ?", SEQ_NAME);
            return lastInsertId();
        }
    }

    private long lastInsertId() {
        Long id = jdbcTemplate.queryForObject("select LAST_INSERT_ID()", Long.class);
        return id == null ? START_VALUE : id;
    }
}
