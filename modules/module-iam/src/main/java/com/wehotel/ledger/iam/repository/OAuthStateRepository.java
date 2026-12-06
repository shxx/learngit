package com.wehotel.ledger.iam.repository;

import com.wehotel.ledger.iam.entity.OAuthState;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface OAuthStateRepository extends JpaRepository<OAuthState, String> {

    /**
     * 原子一次性消费：仅当 state 存在、未消费且未过期时置为已消费。
     * 返回影响行数，0 表示 state 无效/过期/已被消费（→ 40107）。
     */
    @Modifying
    @Query("""
            update OAuthState s set s.consumed = true
            where s.state = :state and s.consumed = false and s.expiresAt > :now
            """)
    int consume(@Param("state") String state, @Param("now") LocalDateTime now);

    /** 机会式清理过期 state，避免全表堆积（每次 authorize 调用）。 */
    @Modifying
    @Query("delete from OAuthState s where s.expiresAt < :now")
    int deleteExpired(@Param("now") LocalDateTime now);

    @Query("select s.redirectUrl from OAuthState s where s.state = :state")
    String findRedirectUrlByState(@Param("state") String state);
}
