package com.wehotel.ledger.distribution.auth;

import java.util.Set;

public record ApiAppPrincipal(String appId, String clientId, Set<String> authorizedStores,
                              Set<String> authorizedFields) {
}
