package com.wehotel.ledger.iam.repository;

import com.wehotel.ledger.iam.entity.AccountExternalIdentity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AccountExternalIdentityRepository extends JpaRepository<AccountExternalIdentity, Long> {

    Optional<AccountExternalIdentity> findByProviderAndExternalId(String provider, String externalId);
}
