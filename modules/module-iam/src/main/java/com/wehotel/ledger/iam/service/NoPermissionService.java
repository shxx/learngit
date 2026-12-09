package com.wehotel.ledger.iam.service;

import com.wehotel.ledger.common.audit.AuditEntry;
import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.security.UserContext;
import com.wehotel.ledger.iam.config.NoPermissionProperties;
import com.wehotel.ledger.iam.config.SecurityProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 无权限落地页后端能力：提示编码派生、登录时间格式化、重新检测限频、无权限事件日志。
 *
 * <p>提示编码规则（与前端约定）：{@code NP-{yyyyMMdd}-{4位大写十六进制}}。
 * 取 token jti + 登录时间做 HMAC-SHA256，截取前 2 字节转大写十六进制。
 * 同一会话（jti 不变）多次请求编码稳定；重新登录后变化，便于按会话定位报障。</p>
 *
 * <p>限频按会话（jti）维度在单机内存实现（30 秒/次）。多实例部署时前端节流 + 网关限流仍生效；
 * 如需跨实例严格一致，可替换为 Redis 实现（见交付物【风险 & 待确认】）。</p>
 */
@Service
public class NoPermissionService {

    private static final Logger log = LoggerFactory.getLogger(NoPermissionService.class);
    private static final ZoneId ZONE_SHANGHAI = ZoneId.of("Asia/Shanghai");
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd")
            .withZone(ZONE_SHANGHAI);
    private static final DateTimeFormatter ISO_FMT = DateTimeFormatter.ISO_OFFSET_DATE_TIME
            .withZone(ZONE_SHANGHAI);
    private static final String HMAC_ALGORITHM = "HmacSHA256";

    /** 审计动作类型：无权限访问事件（区别于通用 PERMISSION_DENIED）。 */
    public static final String ACTION_PERMISSION_EMPTY = "PERMISSION_EMPTY";
    public static final String BIZ_TYPE_ACCESS = "ACCESS";

    private final NoPermissionProperties properties;
    private final byte[] ticketSecret;
    private final ObjectProvider<AuditRecorder> auditRecorderProvider;
    private final ConcurrentHashMap<String, Instant> lastRecheckAt = new ConcurrentHashMap<>();

    public NoPermissionService(NoPermissionProperties properties,
                               SecurityProperties securityProperties,
                               ObjectProvider<AuditRecorder> auditRecorderProvider) {
        this.properties = properties;
        this.auditRecorderProvider = auditRecorderProvider;
        String configured = properties.ticketHmacSecret();
        if (configured == null || configured.isBlank()) {
            configured = securityProperties.jwtSecret();
        }
        // 配置项既可为 Base64（与 jwt-secret 一致）也可为普通文本，避免配置格式导致启动失败。
        byte[] decoded;
        try {
            decoded = Base64.getDecoder().decode(configured);
        } catch (IllegalArgumentException e) {
            decoded = configured.getBytes(StandardCharsets.UTF_8);
        }
        this.ticketSecret = decoded;
    }

    /** 提示编码，会话内稳定；登录时间为空时用当前时间兜底（不应发生）。 */
    public String ticketCode(String sessionId, Instant loginTime) {
        Instant anchor = loginTime == null ? Instant.now() : loginTime;
        String date = DATE_FMT.format(anchor);
        String suffix = hmacHex(sessionId == null ? "" : sessionId, anchor);
        return "NP-" + date + "-" + suffix;
    }

    /** 登录时间，ISO 8601 带时区偏移（Asia/Shanghai）。 */
    public String loginTime(Instant loginTime) {
        Instant anchor = loginTime == null ? Instant.now() : loginTime;
        return ISO_FMT.format(anchor);
    }

    /**
     * 重新检测限频校验。返回 0 表示允许；>0 表示还需等待的秒数（向上取整）。
     * 校验通过时立即占用窗口，防止并发绕过。
     */
    public long checkRateLimit(String sessionId) {
        String key = sessionId == null ? "anonymous" : sessionId;
        long intervalSeconds = properties.recheckIntervalSeconds();
        Instant now = Instant.now();
        // 低频接口（30s/次）：同步块即可保证并发下只有一个请求占用窗口。
        synchronized (lastRecheckAt) {
            Instant last = lastRecheckAt.get(key);
            if (last != null && last.plusSeconds(intervalSeconds).isAfter(now)) {
                long remain = last.plusSeconds(intervalSeconds).getEpochSecond() - now.getEpochSecond();
                return Math.max(remain, 1L);
            }
            lastRecheckAt.put(key, now);
            cleanupExpired(now, intervalSeconds);
            return 0L;
        }
    }

    /** 每次判定为「权限为空」时写一条审计事件（append-only，失败不影响主流程）。 */
    public void recordEmptyPermission(UserContext user, String reasonCategory, String ticketCode) {
        Map<String, Object> detail = Map.of(
                "account", user.accountName(),
                "account_id", String.valueOf(user.accountId()),
                "account_status", user.accountStatus() == null ? "NORMAL" : user.accountStatus(),
                "reason_category", reasonCategory,
                "ticket_code", ticketCode == null ? "" : ticketCode,
                "login_time", user.loginTime() == null ? "" : user.loginTime(),
                "session_id", user.sessionId() == null ? "" : user.sessionId(),
                "ip", user.ip() == null ? "" : user.ip());
        AuditEntry entry = new AuditEntry(ACTION_PERMISSION_EMPTY, BIZ_TYPE_ACCESS,
                String.valueOf(user.accountId()), null, "EMPTY_PERMISSION", ticketCode, detail);
        try {
            AuditRecorder recorder = auditRecorderProvider.getIfAvailable();
            if (recorder == null) {
                log.warn("no AuditRecorder bean available, no-permission event only logged locally: {}", detail);
                return;
            }
            recorder.record(entry);
        } catch (RuntimeException e) {
            // 审计写入失败不得导致权限接口 5xx（PRD AC-09：不得误判为系统异常）
            log.error("failed to record no-permission audit event for account={}", user.accountId(), e);
        }
    }

    /** 管理员联系方式配置（可为 null 字段），前端按存在性渲染入口。 */
    public NoPermissionProperties.Contact adminContact() {
        return properties.adminContact();
    }

    private String hmacHex(String sessionId, Instant loginTime) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(ticketSecret, HMAC_ALGORITHM));
            byte[] digest = mac.doFinal((sessionId + "|" + loginTime.toEpochMilli())
                    .getBytes(StandardCharsets.UTF_8));
            return String.format("%02X%02X", digest[0], digest[1]);
        } catch (Exception e) {
            // HMAC 失败时退化为稳定的会话哈希，绝不抛异常导致权限接口 5xx
            log.warn("HMAC ticket code failed, fallback to session hash", e);
            int hash = sessionId.hashCode();
            return String.format("%04X", hash & 0xFFFF);
        }
    }

    private void cleanupExpired(Instant now, long intervalSeconds) {
        lastRecheckAt.entrySet().removeIf(e -> e.getValue().plusSeconds(intervalSeconds).isBefore(now));
    }
}
