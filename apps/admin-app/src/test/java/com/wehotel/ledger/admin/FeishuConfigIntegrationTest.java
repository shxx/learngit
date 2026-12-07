package com.wehotel.ledger.admin;

import com.wehotel.ledger.iam.feishu.FeishuConfigAdminService;
import com.wehotel.ledger.iam.feishu.FeishuConfigStore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * P1-01 / P1-02 真 DB 回归：轮换后 GET 返回启用版本；并发切换恰有一行 enabled=1 且无死锁/50000。
 * 使用真实 MySQL 8 + 真实 FeishuConfigStore/AdminService（不 mock 仓储）。
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
@Testcontainers(disabledWithoutDocker = true)
class FeishuConfigIntegrationTest {

    private static final String REDIRECT = "https://ledger.example.com/login/feishu/callback";

    @Container
    static final MySQLContainer<?> MYSQL = new MySQLContainer<>("mysql:8.0")
            .withDatabaseName("ledger")
            .withUsername("ledger")
            .withPassword("ledger");

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> MYSQL.getJdbcUrl()
                + "?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Shanghai&characterEncoding=utf8");
        registry.add("spring.datasource.username", MYSQL::getUsername);
        registry.add("spring.datasource.password", MYSQL::getPassword);
    }

    @Autowired
    private FeishuConfigStore store;
    @Autowired
    private FeishuConfigAdminService adminService;
    @Autowired
    private JdbcTemplate jdbcTemplate;

    @BeforeEach
    void clean() {
        jdbcTemplate.update("delete from feishu_config");
    }

    @Test
    void rotationViewShowsActiveVersion() {
        long v1 = adminService.put(new FeishuConfigAdminService.PutRequest(
                "test-client-id", "placeholder-secret", REDIRECT, true, null)).version();
        long v2 = adminService.put(new FeishuConfigAdminService.PutRequest(
                "test-client-id-2", "placeholder-secret-2", REDIRECT, true, null)).version();

        assertThat(v2).isGreaterThan(v1);
        assertThat(store.view().version()).isEqualTo(v2);
        assertThat(store.findActive().orElseThrow().version()).isEqualTo(v2);
        assertThat(store.view().appId()).isEqualTo("test-client-id-2");
    }

    @Test
    void concurrentActivateKeepsExactlyOneActiveWithoutDeadlock() throws Exception {
        List<Long> versions = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            versions.add(adminService.put(new FeishuConfigAdminService.PutRequest(
                    "test-client-id-" + i, "placeholder-secret-" + i, REDIRECT, false, null)).version());
        }

        int threads = versions.size();
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<?>> futures = new ArrayList<>();
        for (long version : versions) {
            futures.add(pool.submit(() -> {
                start.await();
                adminService.put(new FeishuConfigAdminService.PutRequest(null, null, null, true, version));
                return null;
            }));
        }
        start.countDown();
        for (Future<?> future : futures) {
            future.get(30, TimeUnit.SECONDS); // 任一死锁/异常都会在此暴露
        }
        pool.shutdown();

        Integer activeCount = jdbcTemplate.queryForObject(
                "select count(*) from feishu_config where enabled = 1", Integer.class);
        assertThat(activeCount).isEqualTo(1);
        Long activeId = jdbcTemplate.queryForObject(
                "select id from feishu_config where enabled = 1", Long.class);
        assertThat(store.view().version()).isEqualTo(activeId);
        assertThat(store.findActive().orElseThrow().version()).isEqualTo(activeId);
    }
}
