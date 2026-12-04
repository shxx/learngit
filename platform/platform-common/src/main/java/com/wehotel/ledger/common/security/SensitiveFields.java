package com.wehotel.ledger.common.security;

import java.util.Set;

public final class SensitiveFields {

    public static final String MASK = "***";

    /** 契约规范 §7 字段级授权清单（完整清单待 10.2 #11 确认）。 */
    public static final Set<String> STORE = Set.of(
            "ownerIdNo", "bankAccount", "managerPhone", "ownerPhone");

    public static final Set<String> ALL = Set.of(
            "ownerIdNo", "bankAccount", "managerPhone", "ownerPhone", "rentAmount");

    private SensitiveFields() {
    }

    public static String mask(String level, String value) {
        return "FULL".equals(level) ? value : MASK;
    }
}
