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
import java.util.Objects;

@Entity
@Table(name = "role_scope_org")
@IdClass(RoleScopeOrg.Key.class)
@Getter
@Setter
@NoArgsConstructor
public class RoleScopeOrg {

    @Id
    @Column(name = "role_id")
    private Long roleId;

    @Id
    @Column(name = "org_id")
    private Long orgId;

    public static class Key implements Serializable {
        private Long roleId;
        private Long orgId;

        public Key() {
        }

        public Key(Long roleId, Long orgId) {
            this.roleId = roleId;
            this.orgId = orgId;
        }

        @Override
        public boolean equals(Object o) {
            if (this == o) {
                return true;
            }
            if (!(o instanceof Key key)) {
                return false;
            }
            return Objects.equals(roleId, key.roleId) && Objects.equals(orgId, key.orgId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(roleId, orgId);
        }
    }
}
