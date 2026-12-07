package com.wehotel.ledger.iam.feishu;

import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withBadRequest;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;

/** R-01：HTTP 错误响应体按飞书业务码区分 40108（code 无效）与 50301（上游/配置异常）。 */
class FeishuClientTest {

    private static final String TOKEN_URL = "https://open.feishu.cn/open-apis/authen/v2/oauth/token";
    private static final FeishuConfigStore.FeishuConfig CONFIG = new FeishuConfigStore.FeishuConfig(
            1L, "test-client-id", "placeholder-secret", "https://ledger.example.com/login/feishu/callback");

    private FeishuClient client;
    private MockRestServiceServer server;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        client = new FeishuClient(builder.build());
    }

    @Test
    void invalidCodeBusinessErrorMapsTo40108() {
        server.expect(requestTo(TOKEN_URL))
                .andRespond(withBadRequest().contentType(MediaType.APPLICATION_JSON)
                        .body("{\"code\":20003,\"error\":\"invalid_grant\",\"error_description\":\"invalid code\"}"));

        assertThatThrownBy(() -> client.exchangeCode("bad-code", CONFIG))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.OAUTH_CODE_INVALID);
        server.verify();
    }

    @Test
    void usedCodeMapsTo40108() {
        server.expect(requestTo(TOKEN_URL))
                .andRespond(withBadRequest().contentType(MediaType.APPLICATION_JSON)
                        .body("{\"code\":20065,\"error\":\"invalid_grant\",\"error_description\":\"code used\"}"));

        assertThatThrownBy(() -> client.exchangeCode("replayed-code", CONFIG))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.OAUTH_CODE_INVALID);
    }

    @Test
    void serverBusinessErrorMapsTo50301() {
        server.expect(requestTo(TOKEN_URL))
                .andRespond(withServerError().contentType(MediaType.APPLICATION_JSON)
                        .body("{\"code\":20050,\"error\":\"server_error\"}"));

        assertThatThrownBy(() -> client.exchangeCode("code", CONFIG))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.SSO_UNAVAILABLE);
    }

    @Test
    void oauthStandardInvalidGrantMapsTo40108() {
        server.expect(requestTo(TOKEN_URL))
                .andRespond(withBadRequest().contentType(MediaType.APPLICATION_JSON)
                        .body("{\"error\":\"invalid_grant\",\"error_description\":\"expired\"}"));

        assertThatThrownBy(() -> client.exchangeCode("expired-code", CONFIG))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.OAUTH_CODE_INVALID);
    }

    @Test
    void malformedErrorBodyMapsTo50301() {
        server.expect(requestTo(TOKEN_URL))
                .andRespond(withBadRequest().contentType(MediaType.TEXT_PLAIN).body("gateway error"));

        assertThatThrownBy(() -> client.exchangeCode("code", CONFIG))
                .isInstanceOf(BizException.class)
                .extracting(e -> ((BizException) e).getErrorCode()).isEqualTo(ErrorCode.SSO_UNAVAILABLE);
    }
}
