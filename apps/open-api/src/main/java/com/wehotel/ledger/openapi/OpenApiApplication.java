package com.wehotel.ledger.openapi;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * 独立分发网关：仅装配 common + distribution，启用 HMAC 通道；不加载 IAM 会话拦截器与 JPA。
 */
@SpringBootApplication(scanBasePackages = {
        "com.wehotel.ledger.common",
        "com.wehotel.ledger.distribution"
})
public class OpenApiApplication {

    public static void main(String[] args) {
        SpringApplication.run(OpenApiApplication.class, args);
    }
}
