package com.wehotel.ledger.common.security;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class SecurityModelTest {

    @Test
    void allScopeAllowsAnyPath() {
        DataScopeView scope = new DataScopeView("ALL", List.of(), List.of(), "全局");

        assertThat(scope.unrestricted()).isTrue();
        assertThat(scope.allows("R_BJ/C_BJ")).isTrue();
        assertThat(scope.allows("R_SH/C_SH")).isTrue();
    }

    @Test
    void regionScopeMatchesByPathPrefix() {
        DataScopeView scope = new DataScopeView("REGION", List.of(1L), List.of("R_SH"), "大区");

        assertThat(scope.allows("R_SH/C_SH")).isTrue();
        assertThat(scope.allows("R_SH")).isTrue();
        assertThat(scope.allows("R_BJ/C_BJ")).isFalse();
    }

    @Test
    void restrictedScopeRejectsNullAndEmpty() {
        DataScopeView scope = new DataScopeView("CITY", List.of(), List.of(), "城市");

        assertThat(scope.allows(null)).isFalse();
        assertThat(scope.allows("C_SH")).isFalse();
    }

    @Test
    void fullFieldPermissionReturnsValueAndOthersMask() {
        assertThat(SensitiveFields.mask("FULL", "13800000000")).isEqualTo("13800000000");
        assertThat(SensitiveFields.mask("MASKED", "13800000000")).isEqualTo(SensitiveFields.MASK);
        assertThat(SensitiveFields.mask("HIDDEN", "13800000000")).isEqualTo(SensitiveFields.MASK);
        assertThat(SensitiveFields.mask(null, "13800000000")).isEqualTo(SensitiveFields.MASK);
    }

    @Test
    void userContextFieldLevelDefaultsToMasked() {
        UserContext user = new UserContext(1L, "tester", "INTERNAL", 1L, "R_SH", List.of("HQ_ADMIN"),
                java.util.Set.of("store:read"), java.util.Map.of("managerPhone", "FULL"),
                new DataScopeView("ALL", List.of(), List.of(), "全局"), "127.0.0.1");

        assertThat(user.fieldLevel("managerPhone")).isEqualTo("FULL");
        assertThat(user.fieldLevel("ownerIdNo")).isEqualTo("MASKED");
        assertThat(user.hasPermission("store:read")).isTrue();
        assertThat(user.hasPermission("store:delete")).isFalse();
        assertThat(user.internal()).isTrue();
    }
}
