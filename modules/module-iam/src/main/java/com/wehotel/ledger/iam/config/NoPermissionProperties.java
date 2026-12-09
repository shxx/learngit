package com.wehotel.ledger.iam.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 无权限落地页后端配置。
 *
 * <p>配置前缀 {@code ledger.no-permission}：</p>
 * <ul>
 *   <li>{@code recheck-interval-seconds}：重新检测服务端限频窗口，默认 30 秒（PRD AC-07）</li>
 *   <li>{@code ticket-hmac-secret}：提示编码派生密钥；未配置时回退到 ledger.security.jwt-secret。
 *       仅用于 HMAC 派生，不参与鉴权，建议使用独立随机值。</li>
 *   <li>{@code admin-contact.*}：管理员联系方式（邮箱/IM/工单），配置化，不硬编码；
 *       全部为空时前端「联系管理员」走复制文本兜底。</li>
 * </ul>
 */
@ConfigurationProperties(prefix = "ledger.no-permission")
public record NoPermissionProperties(
        long recheckIntervalSeconds,
        String ticketHmacSecret,
        Contact adminContact) {

    public record Contact(String email, String im, String ticketUrl, String displayName) {
    }

    public NoPermissionProperties {
        if (recheckIntervalSeconds <= 0) {
            recheckIntervalSeconds = 30L;
        }
    }
}
