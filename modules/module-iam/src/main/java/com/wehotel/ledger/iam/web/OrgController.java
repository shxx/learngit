package com.wehotel.ledger.iam.web;

import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.common.security.RequirePermission;
import com.wehotel.ledger.iam.service.OrgService;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * 契约 2.1~2.4 组织树维护。
 */
@RestController
@RequestMapping("/v1/orgs")
public class OrgController {

    private final OrgService orgService;

    public OrgController(OrgService orgService) {
        this.orgService = orgService;
    }

    @GetMapping
    @RequirePermission("org:read")
    public ApiResponse<List<OrgService.OrgTreeNode>> tree() {
        return ApiResponse.ok(orgService.tree());
    }

    @PostMapping
    @RequirePermission("org:manage")
    public ApiResponse<Map<String, Object>> create(@RequestBody OrgService.OrgCreate request) {
        return ApiResponse.ok(orgService.create(request));
    }

    @PatchMapping("/{id}")
    @RequirePermission("org:manage")
    public ApiResponse<Map<String, Object>> update(@PathVariable Long id,
                                                   @RequestBody OrgService.OrgUpdate request) {
        return ApiResponse.ok(orgService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @RequirePermission("org:manage")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        orgService.delete(id);
        return ApiResponse.ok();
    }
}
