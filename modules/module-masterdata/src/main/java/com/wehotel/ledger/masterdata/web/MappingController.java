package com.wehotel.ledger.masterdata.web;

import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.common.security.RequirePermission;
import com.wehotel.ledger.masterdata.service.MappingService;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 外部编码映射（契约 5.x）。注意 5.1/5.2 在 /v1/stores/{code} 下，5.3/5.4 在 /v1/ext-mappings 下。
 */
@RestController
public class MappingController {

    private final MappingService mappingService;

    public MappingController(MappingService mappingService) {
        this.mappingService = mappingService;
    }

    @GetMapping("/v1/stores/{code}/ext-mappings")
    @RequirePermission("mapping:read")
    public ApiResponse<List<MappingService.MappingView>> list(@PathVariable String code) {
        return ApiResponse.ok(mappingService.list(code));
    }

    @PostMapping("/v1/stores/{code}/ext-mappings")
    @RequirePermission("mapping:manage")
    public ApiResponse<MappingService.MappingView> create(@PathVariable String code,
                                                          @RequestBody MappingService.CreateRequest request) {
        return ApiResponse.ok(mappingService.create(code, request));
    }

    @PatchMapping("/v1/ext-mappings/{id}")
    @RequirePermission("mapping:manage")
    public ApiResponse<MappingService.MappingView> update(@PathVariable Long id,
                                                          @RequestBody MappingService.UpdateRequest request) {
        return ApiResponse.ok(mappingService.update(id, request));
    }

    @DeleteMapping("/v1/ext-mappings/{id}")
    @RequirePermission("mapping:manage")
    public ApiResponse<Void> delete(@PathVariable Long id, @RequestParam(required = false) String reason) {
        mappingService.delete(id, reason);
        return ApiResponse.ok();
    }
}
