package com.wehotel.ledger.iam.feishu;

import com.wehotel.ledger.common.audit.AuditEntry;
import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.crypto.SensitiveDataCodec;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** 方案B 配置管理单测：N4 即时生效、N5 轮换、N6 回滚、N8 脱敏审计、N9 参数校验、N11 单活切换。 */
@ExtendWith(MockitoExtension.class)
class FeishuConfigAdminServiceTest {

    private static final String CIPHER_PREFIX = "enc:" + "v1:";
    private static final String FAKE_CIPHER = CIPHER_PREFIX + "FAKE_CIPHER";

    private static final String REDIRECT = "https://ledger.example.com/login/feishu/callback";

    @Mock
    private FeishuConfigStore store;
    @Mock
    private SensitiveDataCodec codec;
    @Mock
    private AuditRecorder auditRecorder;

    @Test
    void putEncryptsSecretAndActivatesNewVersionInOneCall() {
        when(codec.encrypt("placeholder-secret")).thenReturn(FAKE_CIPHER);
        when(store.insert("test-client-id", FAKE_CIPHER, REDIRECT)).thenReturn(2L);
        when(store.view()).thenReturn(view(2L, true));

        FeishuConfigAdminService service = new FeishuConfigAdminService(store, codec, auditRecorder);
        service.put(new FeishuConfigAdminService.PutRequest("test-client-id", "placeholder-secret", REDIRECT, true, null));

        verify(codec).encrypt("placeholder-secret");
        verify(store).insert("test-client-id", FAKE_CIPHER, REDIRECT);
        verify(store).activate(2L);
        assertAuditWhitelist(2L, "test-client-id", true);
    }

    @Test
    void putWithEnabledFalseOnlyInsertsDisabledVersion() {
        when(codec.encrypt("placeholder-secret")).thenReturn(FAKE_CIPHER);
        when(store.insert("test-client-id", FAKE_CIPHER, REDIRECT)).thenReturn(3L);
        when(store.view()).thenReturn(view(3L, false));

        new FeishuConfigAdminService(store, codec, auditRecorder)
                .put(new FeishuConfigAdminService.PutRequest("test-client-id", "placeholder-secret", REDIRECT, false, null));

        verify(store, never()).activate(anyLong());
    }

    @Test
    void rollbackByVersionDoesNotNeedSecretAndDoesNotEncrypt() {
        when(store.exists(1L)).thenReturn(true);
        when(store.viewByVersion(1L)).thenReturn(Optional.of(view(1L, false)));
        when(store.view()).thenReturn(view(1L, true));

        new FeishuConfigAdminService(store, codec, auditRecorder)
                .put(new FeishuConfigAdminService.PutRequest(null, null, null, true, 1L));

        verify(codec, never()).encrypt(anyString());
        verify(store).activate(1L);
        verify(store, never()).insert(anyString(), anyString(), anyString());
    }

    @Test
    void invalidRedirectUriIsRejectedWith40001() {
        FeishuConfigAdminService service = new FeishuConfigAdminService(store, codec, auditRecorder);

        for (String bad : new String[]{
                "http://ledger.example.com/login/feishu/callback",       // 非 https
                "/login/feishu/callback",                                // 非绝对地址
                "https://evil.com/steal",                                // 路径不符
                "https://ledger.example.com/login/feishu/callback#frag", // 含 fragment
                "not a uri"}) {
            assertThatThrownBy(() -> service.put(
                    new FeishuConfigAdminService.PutRequest("test-client-id", "placeholder-secret", bad, true, null)))
                    .isInstanceOf(BizException.class)
                    .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.PARAM_INVALID);
        }
        verify(store, never()).insert(anyString(), anyString(), anyString());
    }

    @Test
    void missingRequiredFieldsAreRejected() {
        FeishuConfigAdminService service = new FeishuConfigAdminService(store, codec, auditRecorder);
        assertThatThrownBy(() -> service.put(
                new FeishuConfigAdminService.PutRequest(null, "placeholder-secret", REDIRECT, true, null)))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.PARAM_INVALID);
        assertThatThrownBy(() -> service.put(
                new FeishuConfigAdminService.PutRequest("test-client-id", null, REDIRECT, true, null)))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.PARAM_INVALID);
    }

    @Test
    void unknownVersionIsRejected() {
        when(store.exists(99L)).thenReturn(false);
        assertThatThrownBy(() -> new FeishuConfigAdminService(store, codec, auditRecorder)
                .put(new FeishuConfigAdminService.PutRequest(null, null, null, true, 99L)))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.PARAM_INVALID);
        verify(store, never()).activate(anyLong());
    }

    @Test
    void getViewNeverContainsSecret() {
        FeishuConfigStore.ConfigView view = view(1L, true);
        when(store.view()).thenReturn(view);
        FeishuConfigStore.ConfigView result = new FeishuConfigAdminService(store, codec, auditRecorder).get();
        assertThat(result.appId()).isEqualTo("test-client-id");
        assertThat(result.redirectUri()).isEqualTo(REDIRECT);
        assertThat(result.secretPresent()).isTrue();
        assertThat(result.toString()).doesNotContain("placeholder-secret", CIPHER_PREFIX, "FAKE_CIPHER");
    }

    private void assertAuditWhitelist(long version, String appId, boolean enabled) {
        ArgumentCaptor<AuditEntry> captor = ArgumentCaptor.forClass(AuditEntry.class);
        verify(auditRecorder).record(captor.capture());
        AuditEntry entry = captor.getValue();
        assertThat(entry.actionType()).isEqualTo("CONFIG_CHANGE");
        assertThat(entry.bizType()).isEqualTo("FEISHU_CONFIG");
        assertThat(entry.result()).isEqualTo("SUCCESS");
        assertThat(entry.detail()).containsOnlyKeys("version", "app_id", "enabled");
        assertThat(entry.detail()).containsEntry("version", version)
                .containsEntry("app_id", appId).containsEntry("enabled", enabled);
        assertThat(entry.detail().toString()).doesNotContain("secret", CIPHER_PREFIX);
    }

    private static FeishuConfigStore.ConfigView view(long version, boolean enabled) {
        return new FeishuConfigStore.ConfigView(true, "test-client-id", REDIRECT, enabled,
                version, LocalDateTime.now(), true);
    }
}
