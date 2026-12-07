package com.wehotel.ledger.iam.feishu;

import com.fasterxml.jackson.databind.JsonNode;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.time.Duration;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * 飞书上游接口单点封装（HOTE-14 §7.5）：换 token（v2）+ 取 user_info（v1）。
 * app_secret 仅在这里作为请求体发送，绝不打印日志；上游变更只改本类。
 * 响应兼容信封壳 {code,data:{...}} 与平铺形态，code 兼容数字/字符串（官方文档两种并存）。
 */
@Component
public class FeishuClient {

    private static final String TOKEN_URL = "https://open.feishu.cn/open-apis/authen/v2/oauth/token";
    private static final String USER_INFO_URL = "https://open.feishu.cn/open-apis/authen/v1/user_info";
    private static final int TIMEOUT_MS = 5000;

    /** 飞书 v2 token 接口中明确属于「授权码无效/过期/已用/不匹配」的业务码 → 40108（R-01）。 */
    private static final Set<Integer> CODE_INVALID_CODES = Set.of(20003, 20004, 20024, 20049, 20065, 20071);

    private final RestClient restClient;

    @org.springframework.beans.factory.annotation.Autowired // 两个构造器并存时显式指定 Spring 注入点
    public FeishuClient(RestClient.Builder builder) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofMillis(TIMEOUT_MS));
        factory.setReadTimeout(Duration.ofMillis(TIMEOUT_MS));
        this.restClient = builder.requestFactory(factory).build();
    }

    /** 测试用：注入已绑定 mock 服务端的 RestClient，避免覆盖其 requestFactory。 */
    FeishuClient(RestClient restClient) {
        this.restClient = restClient;
    }

    public record FeishuUserInfo(String unionId, String name) {
    }

    /** code 换 user_access_token；配置由调用方按请求传入；失败/过期/重放 → 40108（不暴露飞书原始错误）。 */
    public String exchangeCode(String code, FeishuConfigStore.FeishuConfig config) {
        JsonNode body;
        try {
            body = restClient.post()
                    .uri(TOKEN_URL)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "grant_type", "authorization_code",
                            "client_id", config.appId(),
                            "client_secret", config.appSecret(),
                            "code", code,
                            "redirect_uri", config.redirectUri()))
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientResponseException e) {
            // HTTP 4xx/5xx：飞书把业务错误码放在响应体内，按错误体区分 code 无效（40108）与上游/配置异常（50301）。
            throw classifyExchangeFailure(e.getResponseBodyAsString());
        } catch (RestClientException e) {
            // 纯传输异常（连接失败/超时）→ 50301。
            throw new BizException(ErrorCode.SSO_UNAVAILABLE);
        }
        if (body == null) {
            throw new BizException(ErrorCode.SSO_UNAVAILABLE);
        }
        if (!isSuccess(body)) {
            throw classifyExchangeFailure(body);
        }
        String accessToken = text(body, "access_token");
        if (accessToken == null || accessToken.isBlank()) {
            throw new BizException(ErrorCode.OAUTH_CODE_INVALID);
        }
        return accessToken;
    }

    /** Bearer user_access_token 取用户信息；union_id 缺失按 40108 处理（R4）。 */
    public FeishuUserInfo getUserInfo(String userAccessToken) {
        JsonNode body;
        try {
            body = restClient.get()
                    .uri(USER_INFO_URL)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + userAccessToken)
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientException e) {
            throw new BizException(ErrorCode.SSO_UNAVAILABLE);
        }
        if (body == null || !isSuccess(body)) {
            throw new BizException(ErrorCode.OAUTH_CODE_INVALID);
        }
        String unionId = text(body, "union_id");
        if (unionId == null || unionId.isBlank()) {
            throw new BizException(ErrorCode.OAUTH_CODE_INVALID);
        }
        return new FeishuUserInfo(unionId, text(body, "name"));
    }

    /** HTTP 错误响应体 → 业务错误码；不打印错误体（不泄露配置/凭证）。 */
    private BizException classifyExchangeFailure(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) {
            return new BizException(ErrorCode.SSO_UNAVAILABLE);
        }
        try {
            return classifyExchangeFailure(new com.fasterxml.jackson.databind.ObjectMapper()
                    .readTree(responseBody));
        } catch (Exception e) {
            return new BizException(ErrorCode.SSO_UNAVAILABLE);
        }
    }

    private BizException classifyExchangeFailure(JsonNode body) {
        if (body == null) {
            return new BizException(ErrorCode.SSO_UNAVAILABLE);
        }
        JsonNode codeNode = body.get("code");
        if (codeNode != null && (codeNode.isInt() || codeNode.canConvertToInt())) {
            int code = codeNode.asInt();
            if (CODE_INVALID_CODES.contains(code)) {
                return new BizException(ErrorCode.OAUTH_CODE_INVALID);
            }
            // 20050/20072 等服务端错误与 20002/20010 等配置/权限错误均按不可用降级。
            if (code != 0) {
                return new BizException(ErrorCode.SSO_UNAVAILABLE);
            }
        }
        JsonNode errorNode = body.get("error");
        String error = errorNode == null || errorNode.isNull() ? "" : errorNode.asText().toLowerCase(Locale.ROOT);
        if ("invalid_grant".equals(error)
                || (error.contains("code") && (error.contains("invalid")
                        || error.contains("expired") || error.contains("used") || error.contains("not found")))) {
            return new BizException(ErrorCode.OAUTH_CODE_INVALID);
        }
        return new BizException(ErrorCode.SSO_UNAVAILABLE);
    }

    private boolean isSuccess(JsonNode body) {
        JsonNode codeNode = body.get("code");
        if (codeNode == null) {
            return false;
        }
        if (codeNode.isNumber()) {
            return codeNode.intValue() == 0;
        }
        return "0".equals(codeNode.asText());
    }

    /** 优先取 data 信封内的字段，其次取根级字段（兼容 v1/v2 响应形态）。 */
    private String text(JsonNode body, String field) {
        JsonNode data = body.get("data");
        if (data != null && data.isObject() && data.hasNonNull(field)) {
            return data.get(field).asText();
        }
        JsonNode value = body.get(field);
        return value == null || value.isNull() ? null : value.asText();
    }
}
