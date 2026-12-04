package com.wehotel.ledger.common.security;

import java.util.List;

public record DataScopeView(String type, List<Long> orgIds, List<String> orgPaths, String description) {

    public boolean unrestricted() {
        return "ALL".equals(type);
    }

    public boolean allows(String orgPath) {
        if (unrestricted()) {
            return true;
        }
        if (orgPath == null) {
            return false;
        }
        return orgPaths.stream().anyMatch(orgPath::startsWith);
    }
}
