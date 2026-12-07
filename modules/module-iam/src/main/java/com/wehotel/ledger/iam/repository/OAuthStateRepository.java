package com.wehotel.ledger.iam.repository;

import com.wehotel.ledger.iam.entity.OAuthState;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

public interface OAuthStateRepository extends JpaRepository<OAuthState, String> {

    /**
     * 原子一次性消费：仅当 state 存在、未消费且未过期时置为已消费。
     * 返回影响行数，0 表示 state 无效/过期/已被消费（→ 40107）。
     */
    @Modifying
    @Transactional // Spring Data JPA 的 @Modifying 必须在事务中执行；独立事务即时提交，保持「业务事务前原子消费」语义
    @Query("""
            update OAuthState s set s.consumed = true
            where s.state = :state and s.consumed = false and s.expiresAt > :now
            """)
    int consume(@Param("state") String state, @Param("now") LocalDateTime now);

    /** 机会式清理过期 state，避免全表堆积（每次 authorize 调用）。 */
    @Modifying
    @Transactional // 在 authorize 的 TransactionTemplate 内加入既有事务；单独调用时也能正常运行
    @Query("delete from OAuthState s where s.expiresAt < :now")
    int deleteExpired(@Param("now") LocalDateTime now);

    @Query("select s.redirectUrl from OAuthState s where s.state = :state")
    String findRedirectUrlByState(@Param("state") String state);
}
