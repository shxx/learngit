package com.wehotel.ledger.masterdata.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.error.FieldErrorItem;
import com.wehotel.ledger.common.security.RequirePermission;
import com.wehotel.ledger.masterdata.service.StoreQueryService;
import com.wehotel.ledger.masterdata.service.StoreService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 门店档案（契约 4.x）。逻辑删除依赖变更审批（workflow M2），本版未暴露。
 */
@RestController
@RequestMapping("/v1/stores")
public class StoreController {

    public record DuplicateCheckRequest(String address, String brandCode, Integer roomCount, String name) {
    }

    private final StoreService storeService;
    private final StoreQueryService storeQueryService;

    public StoreController(StoreService storeService, StoreQueryService storeQueryService) {
        this.storeService = storeService;
        this.storeQueryService = storeQueryService;
    }

    @GetMapping
    @RequirePermission("store:read")
    public ApiResponse<Map<String, Object>> list(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String brand,
            @RequestParam(name = "business_mode", required = false) String businessMode,
            @RequestParam(name = "region_org_id", required = false) String regionOrgId,
            @RequestParam(name = "city_org_id", required = false) String cityOrgId,
            @RequestParam(required = false) String status,
            @RequestParam(name = "license_status", required = false) String licenseStatus,
            @RequestParam(name = "contract_expiry_from", required = false) String contractExpiryFrom,
            @RequestParam(name = "contract_expiry_to", required = false) String contractExpiryTo,
            @RequestParam(name = "compliance_tag", required = false) String complianceTag,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort) {
        StoreQueryService.StoreListQuery query = new StoreQueryService.StoreListQuery(
                keyword, code, name, brand, businessMode, regionOrgId, cityOrgId, status, licenseStatus,
                parseDate(contractExpiryFrom, "contract_expiry_from"),
                parseDate(contractExpiryTo, "contract_expiry_to"),
                complianceTag, page, size, sort);
        return ApiResponse.ok(storeQueryService.list(query));
    }

    @PostMapping("/duplicate-check")
    @RequirePermission("store:create")
    public ApiResponse<Map<String, Object>> duplicateCheck(@RequestBody DuplicateCheckRequest request) {
        var result = storeService.duplicateCheck(request.address(), request.brandCode(),
                request.roomCount(), request.name());
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("hit", result.hit());
        data.put("similar_stores", result.similarStores());
        return ApiResponse.ok(data);
    }

    @PostMapping
    @RequirePermission("store:create")
    public ApiResponse<Map<String, Object>> create(
            @RequestBody StoreService.StoreCreateRequest request,
            @RequestHeader(name = "Idempotency-Key", required = false) String idempotencyKey) {
        return ApiResponse.ok(storeService.create(request, idempotencyKey));
    }

    @GetMapping("/{code}")
    @RequirePermission("store:read")
    public ApiResponse<Map<String, Object>> detail(@PathVariable String code) {
        return ApiResponse.ok(storeService.detail(code));
    }

    @PatchMapping("/{code}")
    @RequirePermission("store:update")
    public ApiResponse<Map<String, Object>> patch(@PathVariable String code, @RequestBody JsonNode body) {
        return ApiResponse.ok(storeService.patch(code, body));
    }

    private LocalDate parseDate(String value, String field) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException e) {
            throw new BizException(ErrorCode.PARAM_INVALID, "参数校验失败",
                    Map.of("field_errors", List.of(new FieldErrorItem(field, "日期格式须为 yyyy-MM-dd"))));
        }
    }
}
