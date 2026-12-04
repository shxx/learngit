package com.wehotel.ledger.masterdata.web;

import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.common.security.RequirePermission;
import com.wehotel.ledger.masterdata.service.DictService;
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
 * 字典管理（契约 3.x）。
 */
@RestController
@RequestMapping("/v1/dicts/{type}")
public class DictController {

    private final DictService dictService;

    public DictController(DictService dictService) {
        this.dictService = dictService;
    }

    @GetMapping("/items")
    @RequirePermission("dict:read")
    public ApiResponse<List<DictService.ItemView>> list(@PathVariable String type,
                                                        @RequestParam(name = "include_disabled",
                                                                defaultValue = "false") boolean includeDisabled) {
        return ApiResponse.ok(dictService.list(type, includeDisabled));
    }

    @PostMapping("/items")
    @RequirePermission("dict:manage")
    public ApiResponse<DictService.ItemView> create(@PathVariable String type,
                                                    @RequestBody DictService.CreateRequest request) {
        return ApiResponse.ok(dictService.create(type, request));
    }

    @PatchMapping("/items/{id}")
    @RequirePermission("dict:manage")
    public ApiResponse<DictService.ItemView> update(@PathVariable String type, @PathVariable Long id,
                                                    @RequestBody DictService.UpdateRequest request) {
        return ApiResponse.ok(dictService.update(type, id, request));
    }
}
