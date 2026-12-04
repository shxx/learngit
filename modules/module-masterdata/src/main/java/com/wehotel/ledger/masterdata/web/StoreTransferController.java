package com.wehotel.ledger.masterdata.web;

import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.common.security.RequirePermission;
import com.wehotel.ledger.masterdata.service.StoreService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * 门店划转（契约 2.5）。门店聚合归 masterdata 持有，故落在此模块；权限即时跟随新归属。
 */
@RestController
@RequestMapping("/v1/orgs")
public class StoreTransferController {

    public record TransferRequest(String storeCode, String toOrgId, String reason) {
    }

    private final StoreService storeService;

    public StoreTransferController(StoreService storeService) {
        this.storeService = storeService;
    }

    @PostMapping("/transfer-store")
    @RequirePermission("org:manage")
    public ApiResponse<Map<String, Object>> transfer(@RequestBody TransferRequest request) {
        return ApiResponse.ok(storeService.transfer(request.storeCode(), request.toOrgId(), request.reason()));
    }
}
