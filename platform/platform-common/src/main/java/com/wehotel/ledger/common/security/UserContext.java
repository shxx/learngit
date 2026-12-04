package com.wehotel.ledger.common.security;

import java.util.List;
import java.util.Map;
import java.util.Set;

public record UserContext(
        Long accountId,
        String accountName,
        String domain,
        Long orgId,
        String orgPath,
        List<String> roles,
        Set<String> permissions,
        Map<String, String> fieldPermissions,
        DataScopeView dataScope,
        String ip) {

    public boolean internal() {
        return "INTERNAL".equals(domain);
    }

    public boolean hasPermission(String code) {
        return permissions.contains(code);
    }

    public String fieldLevel(String field) {
        return fieldPermissions.getOrDefault(field, "MASKED");
    }
}
