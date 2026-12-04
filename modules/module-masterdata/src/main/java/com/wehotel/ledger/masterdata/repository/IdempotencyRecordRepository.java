package com.wehotel.ledger.masterdata.repository;

import com.wehotel.ledger.masterdata.entity.IdempotencyRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface IdempotencyRecordRepository extends JpaRepository<IdempotencyRecord, Long> {

    Optional<IdempotencyRecord> findByAccountIdAndIdemKey(Long accountId, String idemKey);
}
