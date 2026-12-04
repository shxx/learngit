package com.wehotel.ledger.openapi;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wehotel.ledger.distribution.auth.ApiAppStore;
import com.wehotel.ledger.distribution.auth.HmacAuthFilter;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * open-api HMAC 过滤器装配：在 TraceIdFilter 之后执行，仅拦截 /v1/**。
 */
@Configuration
public class OpenApiConfig {

    @Bean
    public HmacAuthFilter hmacAuthFilter(ApiAppStore apiAppStore, JdbcTemplate jdbcTemplate,
                                         ObjectMapper objectMapper) {
        return new HmacAuthFilter(apiAppStore, jdbcTemplate, objectMapper);
    }

    @Bean
    public FilterRegistrationBean<HmacAuthFilter> hmacAuthFilterRegistration(HmacAuthFilter hmacAuthFilter) {
        FilterRegistrationBean<HmacAuthFilter> registration = new FilterRegistrationBean<>(hmacAuthFilter);
        registration.addUrlPatterns("/v1/*");
        registration.setOrder(Ordered.HIGHEST_PRECEDENCE + 10);
        return registration;
    }
}
