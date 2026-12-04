package com.wehotel.ledger.iam.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "ledger.security")
public record SecurityProperties(
        String jwtSecret,
        long accessTokenTtlSeconds,
        long loginTokenTtlSeconds) {
}
