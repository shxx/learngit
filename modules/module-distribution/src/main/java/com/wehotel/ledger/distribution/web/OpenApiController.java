package com.wehotel.ledger.distribution.web;

import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.distribution.auth.ApiAppPrincipal;
import com.wehotel.ledger.distribution.auth.HmacAuthFilter;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * open-api 联通性探针：验证 HMAC 三头链路（只读、无业务数据）。
 */
@RestController
@RequestMapping("/v1/open")
public class OpenApiController {

    @GetMapping("/ping")
    public ApiResponse<Map<String, Object>> ping(HttpServletRequest request) {
        ApiAppPrincipal principal = (ApiAppPrincipal) request.getAttribute(HmacAuthFilter.ATTR_PRINCIPAL);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("status", "UP");
        data.put("app_id", principal == null ? null : principal.appId());
        data.put("authorized_stores", principal == null ? 0 : principal.authorizedStores().size());
        data.put("authorized_fields", principal == null ? 0 : principal.authorizedFields().size());
        data.put("server_time", LocalDateTime.now());
        return ApiResponse.ok(data);
    }
}
