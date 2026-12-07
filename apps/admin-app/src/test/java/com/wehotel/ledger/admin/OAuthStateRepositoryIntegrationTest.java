package com.wehotel.ledger.admin;

import com.wehotel.ledger.iam.entity.OAuthState;
import com.wehotel.ledger.iam.repository.OAuthStateRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * P0-01 真 DB 回归：@Modifying 仓储方法必须在无外层事务时可正常执行（此前抛 TransactionRequiredException → 50000）。
 * 本测试不 mock 仓储，使用真实 MySQL 8 + Flyway V1~V9，直接复现生产调用方式。
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
@Testcontainers(disabledWithoutDocker = true)
class OAuthStateRepositoryIntegrationTest {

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
    private OAuthStateRepository repository;

    @Test
    void modifyingMethodsRunWithoutOuterTransactionAndConsumeIsAtomic() {
        LocalDateTime now = LocalDateTime.now();
        OAuthState state = new OAuthState();
        state.setState("it_state_001");
        state.setRedirectUrl("/dashboard");
        state.setExpiresAt(now.plusMinutes(5));
        state.setConsumed(false);
        state.setCreatedAt(now);
        repository.save(state);

        // 生产路径 FeishuLoginService.callback() 在业务事务之外调用 consume()。
        assertThat(repository.consume("it_state_001", now)).isEqualTo(1);
        assertThat(repository.findById("it_state_001").orElseThrow().isConsumed()).isTrue();
        // 重放必须被拒绝（原子一次性）。
        assertThat(repository.consume("it_state_001", now)).isZero();

        // authorize 机会式清理也在无外层事务时可用。
        OAuthState expired = new OAuthState();
        expired.setState("it_state_expired");
        expired.setExpiresAt(now.minusSeconds(1));
        expired.setConsumed(false);
        expired.setCreatedAt(now.minusMinutes(10));
        repository.save(expired);
        assertThat(repository.deleteExpired(now)).isGreaterThanOrEqualTo(1);
        assertThat(repository.findById("it_state_expired")).isEmpty();
    }
}
