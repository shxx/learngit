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

import java.time.Duration;
import java.util.Map;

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

    private final RestClient restClient;
    private final FeishuProperties properties;

    public FeishuClient(RestClient.Builder builder, FeishuProperties properties) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofMillis(TIMEOUT_MS));
        factory.setReadTimeout(Duration.ofMillis(TIMEOUT_MS));
        this.restClient = builder.requestFactory(factory).build();
        this.properties = properties;
    }

    public record FeishuUserInfo(String unionId, String name) {
    }

    /** code 换 user_access_token；失败/过期/重放 → 40108（不暴露飞书原始错误）。 */
    public String exchangeCode(String code) {
        JsonNode body;
        try {
            body = restClient.post()
                    .uri(TOKEN_URL)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "grant_type", "authorization_code",
                            "client_id", properties.appId(),
                            "client_secret", properties.appSecret(),
                            "code", code,
                            "redirect_uri", properties.redirectUri()))
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientException e) {
            throw new BizException(ErrorCode.SSO_UNAVAILABLE);
        }
        if (body == null || !isSuccess(body)) {
            throw new BizException(ErrorCode.OAUTH_CODE_INVALID);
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
