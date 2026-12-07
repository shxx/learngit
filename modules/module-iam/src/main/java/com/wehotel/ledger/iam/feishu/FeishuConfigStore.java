package com.wehotel.ledger.iam.feishu;

import com.wehotel.ledger.common.crypto.SensitiveDataCodec;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.simple.SimpleJdbcInsert;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/**
 * feishu_config 读写（镜像 distribution 的 ApiAppStore）：JdbcTemplate + SensitiveDataCodec。
 * 密文只在库与内存态存在；本类不打印任何配置对象、secret 或密文（AC-08）。
 */
@Component
public class FeishuConfigStore {

    /** 运行时配置：secret 为解密后的内存态明文，仅用于本次登录请求的上游调用，绝不落日志/审计。 */
    public record FeishuConfig(long version, String appId, String appSecret, String redirectUri) {
    }

    /** 管理端展示视图：永不含 secret 明文或 加密密文。 */
    public record ConfigView(boolean configured, String appId, String redirectUri, boolean enabled,
                             Long version, LocalDateTime updatedAt, boolean secretPresent) {
    }

    private final JdbcTemplate jdbcTemplate;
    private final SensitiveDataCodec codec;
    private final DataSource dataSource;

    public FeishuConfigStore(JdbcTemplate jdbcTemplate, SensitiveDataCodec codec, DataSource dataSource) {
        this.jdbcTemplate = jdbcTemplate;
        this.codec = codec;
        this.dataSource = dataSource;
    }

    /** 当前启用的配置（至多一行 enabled=1；id DESC 为确定性次级排序）；无行 → empty。 */
    public Optional<FeishuConfig> findActive() {
        return jdbcTemplate.query("""
                        select id, app_id, app_secret_cipher, redirect_uri
                        from feishu_config where enabled = 1 order by updated_at desc, id desc limit 1
                        """,
                rs -> rs.next()
                        ? Optional.of(toConfig(rs.getLong("id"), rs.getString("app_id"),
                                rs.getString("app_secret_cipher"), rs.getString("redirect_uri")))
                        : Optional.empty());
    }

    /** 版本存在性（回滚激活时用；不解密、不暴露 secret）。 */
    public boolean exists(long version) {
        Integer count = jdbcTemplate.queryForObject("select count(*) from feishu_config where id = ?",
                Integer.class, version);
        return count != null && count > 0;
    }

    /**
     * 管理端 GET：脱敏视图，secret 只回 present 布尔值。
     * enabled DESC 优先展示当前生效版本（P1-01），次级 id DESC 保证时间戳相同时的结果确定。
     */
    public ConfigView view() {
        return jdbcTemplate.query("""
                        select id, app_id, redirect_uri, enabled, updated_at, app_secret_cipher
                        from feishu_config order by enabled desc, updated_at desc, id desc limit 1
                        """,
                rs -> rs.next() ? toView(rs) : new ConfigView(false, null, null, false, null, null, false));
    }

    /** 指定版本的脱敏视图（回滚审计用；不解密 secret）。 */
    public Optional<ConfigView> viewByVersion(long version) {
        return jdbcTemplate.query("""
                        select id, app_id, redirect_uri, enabled, updated_at, app_secret_cipher
                        from feishu_config where id = ?
                        """,
                rs -> rs.next() ? Optional.of(toView(rs)) : Optional.empty(), version);
    }

    private ConfigView toView(java.sql.ResultSet rs) throws java.sql.SQLException {
        String cipher = rs.getString("app_secret_cipher");
        return new ConfigView(true, rs.getString("app_id"), rs.getString("redirect_uri"),
                rs.getBoolean("enabled"), rs.getLong("id"),
                rs.getTimestamp("updated_at").toLocalDateTime(),
                cipher != null && !cipher.isBlank());
    }

    /** 新增一个禁用版本（created_at/updated_at 由服务端生成），返回版本号。 */
    public long insert(String appId, String appSecretCipher, String redirectUri) {
        LocalDateTime now = LocalDateTime.now();
        Map<String, Object> params = new HashMap<>();
        params.put("app_id", appId);
        params.put("app_secret_cipher", appSecretCipher);
        params.put("redirect_uri", redirectUri);
        params.put("enabled", 0);
        params.put("created_at", java.sql.Timestamp.valueOf(now));
        params.put("updated_at", java.sql.Timestamp.valueOf(now));
        return new SimpleJdbcInsert(dataSource).withTableName("feishu_config")
                .usingGeneratedKeyColumns("id").executeAndReturnKey(params).longValue();
    }

    /**
     * 单活切换：一条 CASE UPDATE 按主键顺序锁定全部行，旧行保持 updated_at 不变、目标行刷新时间戳。
     * 相比「先全表置 0 再置 1」的两条语句，避免并发 activate 交叉锁导致的死锁（P1-02）；
     * 同事务内执行，最终恰有目标行 enabled=1。
     */
    public void activate(long version) {
        // NOW(6) 在取得行锁后由 DB 生成时间戳，避免 Java 侧先取时间再等锁导致「后写者的时间戳反而更旧」。
        jdbcTemplate.update("""
                update feishu_config
                set enabled = case when id = ? then 1 else 0 end,
                    updated_at = case when id = ? then NOW(6) else updated_at end
                """, version, version);
    }

    /** 停用指定版本（回滚到「无启用行」时 50301）。调用方须在事务内执行。 */
    public void disable(long version) {
        jdbcTemplate.update("update feishu_config set enabled = 0, updated_at = ? where id = ?",
                java.sql.Timestamp.valueOf(LocalDateTime.now()), version);
    }

    private FeishuConfig toConfig(long id, String appId, String cipher, String redirectUri) {
        // codec.decrypt 失败抛 IllegalStateException，由调用方（FeishuLoginService）捕获 → 50301 + 审计。
        return new FeishuConfig(id, appId, codec.decrypt(cipher), redirectUri);
    }
}
