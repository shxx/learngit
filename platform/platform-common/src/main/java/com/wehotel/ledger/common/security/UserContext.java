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
        String ip,
        String accountStatus,
        String loginTime,
        String sessionId) {

    /** 兼容旧调用方：默认账号状态 NORMAL，登录时间/会话 ID 未知。 */
    public UserContext(Long accountId, String accountName, String domain, Long orgId, String orgPath,
                       List<String> roles, Set<String> permissions, Map<String, String> fieldPermissions,
                       DataScopeView dataScope, String ip) {
        this(accountId, accountName, domain, orgId, orgPath, roles, permissions, fieldPermissions,
                dataScope, ip, "NORMAL", null, null);
    }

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
