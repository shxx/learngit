package com.wehotel.ledger.iam.feishu;

import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.security.RequirePermission;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 飞书配置管理 API（运维直调，无前端 UI）。权限码 iam:feishu-config:manage 仅授 HQ_ADMIN（V9 种子）。
 * GET 只回脱敏字段；PUT 的 secret 仅服务端加密后写库，响应永不回 secret。
 */
@RestController
@RequestMapping("/v1/iam/feishu-config")
@RequirePermission("iam:feishu-config:manage")
public class FeishuConfigController {

    public record PutBody(String appId, String appSecret, String redirectUri, boolean enabled, Long version) {
    }

    private final FeishuConfigAdminService adminService;

    public FeishuConfigController(FeishuConfigAdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping
    public ApiResponse<FeishuConfigStore.ConfigView> get() {
        return ApiResponse.ok(adminService.get());
    }

    @PutMapping
    public ApiResponse<FeishuConfigStore.ConfigView> put(@RequestBody PutBody body) {
        if (body == null) {
            throw new BizException(ErrorCode.PARAM_INVALID);
        }
        return ApiResponse.ok(adminService.put(new FeishuConfigAdminService.PutRequest(
                body.appId(), body.appSecret(), body.redirectUri(), body.enabled(), body.version())));
    }
}
