package com.wehotel.ledger.iam.repository;

import com.wehotel.ledger.iam.entity.RevokedToken;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RevokedTokenRepository extends JpaRepository<RevokedToken, String> {
}
