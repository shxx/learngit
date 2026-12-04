package com.wehotel.ledger.audit.web;

import com.wehotel.ledger.audit.AuditQueryService;
import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.common.api.PageResult;
import com.wehotel.ledger.common.security.RequirePermission;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 契约 14.1 / 14.2 / 14.3 审计查询。
 */
@Validated
@RestController
@RequestMapping("/v1")
public class AuditController {

    private final AuditQueryService auditQueryService;

    public AuditController(AuditQueryService auditQueryService) {
        this.auditQueryService = auditQueryService;
    }

    @GetMapping("/audit/logs")
    @RequirePermission("audit:read")
    public ApiResponse<PageResult<AuditQueryService.AuditLogItem>> logs(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String target,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(defaultValue = "1") @Min(1) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok(auditQueryService.queryLogs(type, keyword, target, from, to, page, size));
    }

    @GetMapping("/audit/field-snapshots")
    @RequirePermission("audit:read")
    public ApiResponse<PageResult<AuditQueryService.FieldSnapshotItem>> fieldSnapshots(
            @RequestParam(required = false) String storeCode,
            @RequestParam(required = false) String field,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(defaultValue = "1") @Min(1) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok(auditQueryService.queryFieldSnapshots(storeCode, field, from, to, page, size));
    }

    @GetMapping("/stores/{code}/timeline")
    @RequirePermission("audit:timeline")
    public ApiResponse<PageResult<AuditQueryService.TimelineItem>> timeline(
            @PathVariable String code,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(defaultValue = "1") @Min(1) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return ApiResponse.ok(auditQueryService.timeline(code, type, from, to, page, size));
    }
}
