package com.wehotel.ledger.iam.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.Objects;

@Entity
@Table(name = "account_role")
@IdClass(AccountRole.Key.class)
@Getter
@Setter
@NoArgsConstructor
public class AccountRole {

    @Id
    @Column(name = "account_id")
    private Long accountId;

    @Id
    @Column(name = "role_id")
    private Long roleId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public static class Key implements Serializable {
        private Long accountId;
        private Long roleId;

        public Key() {
        }

        public Key(Long accountId, Long roleId) {
            this.accountId = accountId;
            this.roleId = roleId;
        }

        @Override
        public boolean equals(Object o) {
            if (this == o) {
                return true;
            }
            if (!(o instanceof Key key)) {
                return false;
            }
            return Objects.equals(accountId, key.accountId) && Objects.equals(roleId, key.roleId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(accountId, roleId);
        }
    }
}
