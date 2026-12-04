package com.wehotel.ledger.admin;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

/**
 * 管理端单体应用。显式限定扫描范围：不加载 distribution 的 open-api 组件（HMAC 通道只在 open-api 启用）。
 */
@SpringBootApplication(scanBasePackages = {
        "com.wehotel.ledger.common",
        "com.wehotel.ledger.iam",
        "com.wehotel.ledger.masterdata",
        "com.wehotel.ledger.audit"
})
@EntityScan("com.wehotel.ledger")
@EnableJpaRepositories("com.wehotel.ledger")
public class AdminApplication {

    public static void main(String[] args) {
        SpringApplication.run(AdminApplication.class, args);
    }
}
