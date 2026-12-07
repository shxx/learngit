package com.wehotel.ledger.iam.feishu;

import com.wehotel.ledger.common.audit.AuditEntry;
import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.crypto.SensitiveDataCodec;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.util.Map;

/**
 * 飞书配置管理：secret 只写不读（服务端加密落库），GET 只回脱敏字段；
 * 审计 CONFIG_CHANGE detail 严格白名单 {version, app_id, enabled}，绝不出现 secret 明文或 加密密文。
 */
@Service
public class FeishuConfigAdminService {

    /** version 为空 = 新增配置版本；version 非空 = 回滚/切换既有版本（无需重传 secret）。 */
    public record PutRequest(String appId, String appSecret, String redirectUri, boolean enabled, Long version) {
    }

    private final FeishuConfigStore store;
    private final SensitiveDataCodec codec;
    private final AuditRecorder auditRecorder;

    public FeishuConfigAdminService(FeishuConfigStore store, SensitiveDataCodec codec, AuditRecorder auditRecorder) {
        this.store = store;
        this.codec = codec;
        this.auditRecorder = auditRecorder;
    }

    public FeishuConfigStore.ConfigView get() {
        return store.view();
    }

    @Transactional
    public FeishuConfigStore.ConfigView put(PutRequest request) {
        if (request == null) {
            throw new BizException(ErrorCode.PARAM_INVALID);
        }
        long version;
        String appId;
        if (request.version() != null) {
            // 回滚/切换既有版本：仅校验存在性，不触碰 secret。
            version = request.version();
            if (!store.exists(version)) {
                throw new BizException(ErrorCode.PARAM_INVALID);
            }
            appId = store.viewByVersion(version)
                    .map(FeishuConfigStore.ConfigView::appId)
                    .orElseThrow(() -> new BizException(ErrorCode.PARAM_INVALID));
            if (request.enabled()) {
                store.activate(version);
            } else {
                store.disable(version);
            }
        } else {
            // 新增版本：所有字段必填，redirect_uri 必须 https 绝对地址且路径为前端回调路由。
            appId = request.appId();
            String secret = request.appSecret();
            String redirectUri = request.redirectUri();
            if (isBlank(appId) || isBlank(secret) || isBlank(redirectUri)) {
                throw new BizException(ErrorCode.PARAM_INVALID);
            }
            validateRedirectUri(redirectUri);
            version = store.insert(appId.trim(), codec.encrypt(secret), redirectUri.trim());
            if (request.enabled()) {
                store.activate(version); // 与 insert 同事务：单活切换原子完成
            }
        }
        auditRecorder.record(new AuditEntry("CONFIG_CHANGE", "FEISHU_CONFIG", String.valueOf(version),
                null, "SUCCESS", null, Map.of(
                        "version", version,
                        "app_id", appId,
                        "enabled", request.enabled())));
        return store.view();
    }

    /**
     * redirect_uri 必须是 https 绝对地址，且路径恰为 /login/feishu/callback（与前端路由一致）。
     * 本地开发例外：localhost / 127.0.0.1 允许 http，便于本机前端回调页联调；生产域名仍强制 https。
     * 注意与 D5 的本站相对路径 redirect_url（登录回跳地址）区分，后者不走此校验。
     */
    private void validateRedirectUri(String value) {
        try {
            URI uri = URI.create(value.trim());
            String host = uri.getHost();
            boolean local = "localhost".equalsIgnoreCase(host) || "127.0.0.1".equals(host);
            boolean secure = "https".equalsIgnoreCase(uri.getScheme())
                    || (local && "http".equalsIgnoreCase(uri.getScheme()));
            if (!secure
                    || host == null || host.isBlank()
                    || !"/login/feishu/callback".equals(uri.getPath())
                    || uri.getUserInfo() != null
                    || uri.getFragment() != null) {
                throw new BizException(ErrorCode.PARAM_INVALID);
            }
        } catch (IllegalArgumentException e) {
            throw new BizException(ErrorCode.PARAM_INVALID);
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
