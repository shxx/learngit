package com.wehotel.ledger.iam.feishu;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 飞书凭证与开关：仅服务端环境变量注入，禁止出现在任何前端产物/日志（HOTE-14 AC-08）。
 * enabled 默认 false，凭据就绪前飞书入口返回 50301，本地登录不受影响。
 */
@ConfigurationProperties(prefix = "ledger.feishu")
public record FeishuProperties(
        boolean enabled,
        String appId,
        String appSecret,
        String redirectUri) {
}
