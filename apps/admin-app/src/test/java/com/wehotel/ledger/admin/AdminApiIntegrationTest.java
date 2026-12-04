package com.wehotel.ledger.admin;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wehotel.ledger.iam.auth.TotpVerifier;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * M1 端到端冒烟：真实 MySQL 8 + Flyway 种子数据，覆盖登录/MFA、权限与数据范围、建档/查重/详情、
 * 字段脱敏、外部编码映射、字段快照、门店划转与通用错误码。无 Docker 环境自动跳过。
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class AdminApiIntegrationTest {

    private static final String SEED_MFA_SECRET = "JBSWY3DPEHPK3PXP";
    private static final String SEED_PASSWORD = "Admin@12345";

    @Container
    static final MySQLContainer<?> MYSQL = new MySQLContainer<>("mysql:8.0")
            .withDatabaseName("ledger")
            .withUsername("ledger")
            .withPassword("ledger");

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> MYSQL.getJdbcUrl()
                + "?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Shanghai&characterEncoding=utf8");
        registry.add("spring.datasource.username", MYSQL::getUsername);
        registry.add("spring.datasource.password", MYSQL::getPassword);
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TotpVerifier totpVerifier;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private static String adminToken;
    private static String opsToken;
    private static String shanghaiStoreCode;
    private static String beijingStoreCode;
    private static String confirmedStoreCode;

    @Test
    @Order(1)
    void loginWithPasswordAndMfaGrantsPermissions() throws Exception {
        adminToken = login("admin", SEED_PASSWORD);

        ApiResult permissions = getJson("/v1/auth/permissions", adminToken);

        assertThat(permissions.status()).isEqualTo(200);
        assertThat(permissions.code()).isZero();
        assertThat(permissions.data().path("permissions").toString()).contains("store:create", "org:manage");
        assertThat(permissions.data().path("data_scope").path("type").asText()).isEqualTo("ALL");
        assertThat(permissions.data().path("account").path("name").asText()).isEqualTo("总部管理员");
    }

    @Test
    @Order(2)
    void rejectsRequestWithoutAccessToken() throws Exception {
        ApiResult result = getJson("/v1/stores", null);

        assertThat(result.status()).isEqualTo(401);
        assertThat(result.code()).isEqualTo(40101);
    }

    @Test
    @Order(3)
    void createsStoresAndAppliesFieldMaskingAndDataScope() throws Exception {
        ApiResult created = postJson("/v1/stores",
                storePayload("南京东路测试店", "HZ", "1", "2", "上海市", "上海市", "黄浦区",
                        "上海市黄浦区南京东路100号", "13800000001", "91310000MA1FL0000X"),
                adminToken, "it-create-sh-1");
        assertThat(created.status()).isEqualTo(200);
        assertThat(created.code()).isZero();
        shanghaiStoreCode = created.data().path("code").asText();
        assertThat(shanghaiStoreCode).startsWith("MD");
        assertThat(created.data().path("version").asInt()).isEqualTo(1);
        assertThat(created.data().path("status").asText()).isEqualTo("PREPARING");

        ApiResult beijing = postJson("/v1/stores",
                storePayload("建国路测试店", "HT", "3", "4", "北京市", "北京市", "朝阳区",
                        "北京市朝阳区建国路88号", "13800000002", "91110000MA1FL0001Y"),
                adminToken, "it-create-bj-1");
        assertThat(beijing.code()).isZero();
        beijingStoreCode = beijing.data().path("code").asText();

        String storedPhone = jdbcTemplate.queryForObject(
                "select manager_phone from store where code = ?", String.class, shanghaiStoreCode);
        assertThat(storedPhone).startsWith("enc:v1:");

        opsToken = login("sh.ops", SEED_PASSWORD);

        ApiResult opsList = getJson("/v1/stores?keyword=南京东路", opsToken);
        assertThat(opsList.code()).isZero();
        assertThat(opsList.data().path("total").asInt()).isEqualTo(1);
        assertThat(opsList.data().path("data_scope").path("type").asText()).isEqualTo("CITY");
        assertThat(opsList.data().path("list").get(0).path("manager_phone").asText()).isEqualTo("***");

        ApiResult hiddenBeijing = getJson("/v1/stores?keyword=建国路", opsToken);
        assertThat(hiddenBeijing.data().path("total").asInt()).isZero();

        ApiResult opsDetail = getJson("/v1/stores/" + shanghaiStoreCode, opsToken);
        assertThat(opsDetail.code()).isZero();
        assertThat(opsDetail.data().path("manager_phone").asText()).isEqualTo("***");
        assertThat(opsDetail.data().path("owner_id_no").asText()).isEqualTo("***");

        ApiResult denied = getJson("/v1/stores/" + beijingStoreCode, opsToken);
        assertThat(denied.status()).isEqualTo(403);
        assertThat(denied.code()).isEqualTo(40302);

        ApiResult adminDetail = getJson("/v1/stores/" + shanghaiStoreCode, adminToken);
        assertThat(adminDetail.data().path("manager_phone").asText()).isEqualTo("13800000001");
        assertThat(adminDetail.data().path("owner_id_no").asText()).isEqualTo("310101199001011234");
        assertThat(adminDetail.data().path("license_summary").path("total").asInt()).isZero();
    }

    @Test
    @Order(4)
    void detectsDuplicateAndEnforcesConfirmedCreation() throws Exception {
        Map<String, Object> duplicateProbe = new LinkedHashMap<>();
        duplicateProbe.put("address", "上海市黄浦区南京东路100号");
        duplicateProbe.put("brand_code", "HZ");
        duplicateProbe.put("room_count", 120);
        duplicateProbe.put("name", "南京东路测试店");

        ApiResult check = postJson("/v1/stores/duplicate-check", duplicateProbe, adminToken);
        assertThat(check.code()).isZero();
        assertThat(check.data().path("hit").asBoolean()).isTrue();
        assertThat(check.data().path("similar_stores").isArray()).isTrue();

        ApiResult unconfirmed = postJson("/v1/stores",
                storePayload("南京东路重复店", "HZ", "1", "2", "上海市", "上海市", "黄浦区",
                        "上海市黄浦区南京东路100号", "13800000003", "91310000MA1FL0002Z"),
                adminToken, "it-create-dup-1");
        assertThat(unconfirmed.status()).isEqualTo(409);
        assertThat(unconfirmed.code()).isEqualTo(40917);
        assertThat(unconfirmed.data().path("similar_stores").isArray()).isTrue();

        Map<String, Object> confirmed = storePayload("南京东路复核店", "HZ", "1", "2", "上海市", "上海市", "黄浦区",
                "上海市黄浦区南京东路100号", "13800000004", "91310000MA1FL0003A");
        confirmed.put("dup_confirmed", true);
        confirmed.put("confirm_remark", "已与业主核实为独立门店");
        ApiResult confirmedCreated = postJson("/v1/stores", confirmed, adminToken, "it-create-dup-2");
        assertThat(confirmedCreated.code()).isZero();
        confirmedStoreCode = confirmedCreated.data().path("code").asText();

        ApiResult conflict = postJson("/v1/stores", confirmed, adminToken, "it-create-dup-3");
        assertThat(conflict.status()).isEqualTo(409);
        assertThat(conflict.code()).isEqualTo(40901);
    }

    @Test
    @Order(5)
    void managesExternalMappingsWithConflictGuard() throws Exception {
        Map<String, Object> mapping = Map.of("system_code", "PMS", "ext_code", "PMS-SH-001");
        ApiResult created = postJson("/v1/stores/" + shanghaiStoreCode + "/ext-mappings", mapping, adminToken);
        assertThat(created.code()).isZero();
        long mappingId = created.data().path("id").asLong();
        assertThat(created.data().path("store_code").asText()).isEqualTo(shanghaiStoreCode);

        ApiResult occupied = postJson("/v1/stores/" + beijingStoreCode + "/ext-mappings", mapping, adminToken);
        assertThat(occupied.status()).isEqualTo(409);
        assertThat(occupied.code()).isEqualTo(40902);
        assertThat(occupied.data().path("occupied_store_code").asText()).isEqualTo(shanghaiStoreCode);

        ApiResult updated = patchJson("/v1/ext-mappings/" + mappingId,
                Map.of("ext_code", "PMS-SH-002", "reason", "编码规则调整"), adminToken);
        assertThat(updated.code()).isZero();
        assertThat(updated.data().path("ext_code").asText()).isEqualTo("PMS-SH-002");

        ApiResult listed = getJson("/v1/stores/" + shanghaiStoreCode + "/ext-mappings", adminToken);
        assertThat(listed.data().size()).isEqualTo(1);
        assertThat(listed.data().get(0).path("ext_code").asText()).isEqualTo("PMS-SH-002");

        ApiResult deleted = deleteJson("/v1/ext-mappings/" + mappingId + "?reason=offline", adminToken);
        assertThat(deleted.code()).isZero();

        ApiResult afterDelete = getJson("/v1/stores/" + shanghaiStoreCode + "/ext-mappings", adminToken);
        assertThat(afterDelete.data().size()).isZero();
    }

    @Test
    @Order(6)
    void patchesNonKeyFieldsAndWritesAuditTrail() throws Exception {
        ApiResult patched = patchJson("/v1/stores/" + shanghaiStoreCode,
                Map.of("manager_phone", "13800000009"), adminToken);
        assertThat(patched.code()).isZero();
        assertThat(patched.data().path("version").asInt()).isEqualTo(2);

        Integer snapshots = jdbcTemplate.queryForObject(
                "select count(*) from field_snapshot where store_code = ? and field_key = 'manager_phone'",
                Integer.class, shanghaiStoreCode);
        assertThat(snapshots).isGreaterThanOrEqualTo(1);

        Integer updateAudits = jdbcTemplate.queryForObject(
                "select count(*) from audit_log where store_code = ? and action_type = 'STORE_UPDATE'",
                Integer.class, shanghaiStoreCode);
        assertThat(updateAudits).isGreaterThanOrEqualTo(1);

        Integer outbox = jdbcTemplate.queryForObject(
                "select count(*) from outbox_event where store_code = ? and event_type = 'STORE_UPDATED'",
                Integer.class, shanghaiStoreCode);
        assertThat(outbox).isGreaterThanOrEqualTo(1);

        ApiResult keyField = patchJson("/v1/stores/" + shanghaiStoreCode, Map.of("name", "改名"), adminToken);
        assertThat(keyField.status()).isEqualTo(409);
        assertThat(keyField.code()).isEqualTo(40916);

        ApiResult unknownField = patchJson("/v1/stores/" + shanghaiStoreCode,
                Map.of("unknown_field", "x"), adminToken);
        assertThat(unknownField.status()).isEqualTo(400);
        assertThat(unknownField.code()).isEqualTo(40001);
    }

    @Test
    @Order(7)
    void transfersStoreAndMovesDataScope() throws Exception {
        Map<String, Object> transfer = Map.of(
                "store_code", shanghaiStoreCode,
                "to_org_id", "4",
                "reason", "组织架构调整");
        ApiResult result = postJson("/v1/orgs/transfer-store", transfer, adminToken);

        assertThat(result.code()).isZero();
        assertThat(result.data().path("store_code").asText()).isEqualTo(shanghaiStoreCode);
        assertThat(result.data().path("org_path").asText()).isEqualTo("R_BJ/C_BJ");
        assertThat(result.data().path("version").asInt()).isEqualTo(3);

        ApiResult opsList = getJson("/v1/stores?code=" + shanghaiStoreCode, opsToken);
        assertThat(opsList.data().path("total").asInt()).isZero();
    }

    // ---- helpers ----

    private String login(String account, String password) throws Exception {
        ApiResult login = postJson("/v1/auth/login", Map.of("account", account, "password", password), null);
        assertThat(login.status()).isEqualTo(200);
        assertThat(login.code()).isZero();
        assertThat(login.data().path("mfa_required").asBoolean()).isTrue();
        String loginToken = login.data().path("login_token").asText();
        assertThat(loginToken).isNotBlank();

        String totp = totpVerifier.generate(SEED_MFA_SECRET, Instant.now());
        ApiResult mfa = postJson("/v1/auth/mfa", Map.of("login_token", loginToken, "code", totp), null);
        assertThat(mfa.code()).isZero();
        String accessToken = mfa.data().path("access_token").asText();
        assertThat(accessToken).isNotBlank();
        return accessToken;
    }

    private Map<String, Object> storePayload(String name, String brandCode, String regionOrgId, String cityOrgId,
                                             String province, String city, String district, String address,
                                             String managerPhone, String creditCode) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("name", name);
        payload.put("brand_code", brandCode);
        payload.put("business_mode", "DIRECT");
        payload.put("region_org_id", regionOrgId);
        payload.put("city_org_id", cityOrgId);
        payload.put("management_company", "欢致酒店管理有限公司");
        payload.put("province", province);
        payload.put("city", city);
        payload.put("district", district);
        payload.put("address", address);
        payload.put("room_count", 120);
        payload.put("star_level", "ECONOMY");
        payload.put("manager_name", "张三");
        payload.put("manager_phone", managerPhone);
        payload.put("owner_name", "李四");
        payload.put("owner_phone", "13900000002");
        payload.put("owner_id_no", "310101199001011234");
        payload.put("bank_account", "6222021234567890123");
        payload.put("license_no", "91310000MA1FL0000X");
        payload.put("credit_code", creditCode);
        return payload;
    }

    private ApiResult getJson(String path, String token) throws Exception {
        return perform(MockMvcRequestBuilders.get(path), token);
    }

    private ApiResult postJson(String path, Object body, String token) throws Exception {
        return postJson(path, body, token, null);
    }

    private ApiResult postJson(String path, Object body, String token, String idempotencyKey) throws Exception {
        MockHttpServletRequestBuilder builder = MockMvcRequestBuilders.post(path)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsBytes(body));
        if (idempotencyKey != null) {
            builder.header("Idempotency-Key", idempotencyKey);
        }
        return perform(builder, token);
    }

    private ApiResult patchJson(String path, Object body, String token) throws Exception {
        return perform(MockMvcRequestBuilders.patch(path)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsBytes(body)), token);
    }

    private ApiResult deleteJson(String path, String token) throws Exception {
        return perform(MockMvcRequestBuilders.delete(path), token);
    }

    private ApiResult perform(MockHttpServletRequestBuilder builder, String token) throws Exception {
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        MvcResult result = mockMvc.perform(builder).andReturn();
        String body = result.getResponse().getContentAsString(StandardCharsets.UTF_8);
        JsonNode json = body.isEmpty() ? objectMapper.createObjectNode() : objectMapper.readTree(body);
        return new ApiResult(result.getResponse().getStatus(), json);
    }

    private record ApiResult(int status, JsonNode body) {

        int code() {
            return body.path("code").asInt();
        }

        JsonNode data() {
            return body.path("data");
        }
    }
}
