package com.wehotel.ledger.iam.web;

import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.common.security.RequirePermission;
import com.wehotel.ledger.iam.service.RoleAdminService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 契约 1.12 列表、1.13 新建、1.14 修改角色。
 */
@RestController
@RequestMapping("/v1/roles")
@RequirePermission("iam:role:manage")
public class RoleController {

    private final RoleAdminService roleAdminService;

    public RoleController(RoleAdminService roleAdminService) {
        this.roleAdminService = roleAdminService;
    }

    @GetMapping
    public ApiResponse<List<RoleAdminService.RoleView>> list() {
        return ApiResponse.ok(roleAdminService.list());
    }

    @PostMapping
    public ApiResponse<RoleAdminService.RoleView> create(@RequestBody RoleAdminService.RoleUpsert request) {
        return ApiResponse.ok(roleAdminService.create(request));
    }

    @PatchMapping("/{id}")
    public ApiResponse<RoleAdminService.RoleView> update(@PathVariable Long id,
                                                         @RequestBody RoleAdminService.RoleUpsert request) {
        return ApiResponse.ok(roleAdminService.update(id, request));
    }
}
