package com.wehotel.ledger.iam.repository;

import com.wehotel.ledger.iam.entity.LoginTokenTicket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

public interface LoginTokenTicketRepository extends JpaRepository<LoginTokenTicket, String> {

    @Transactional
    @Modifying
    @Query(value = "update login_token_ticket set consumed = 1 where jti = ?1 and consumed = 0", nativeQuery = true)
    int consume(String jti);
}
