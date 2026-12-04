package com.wehotel.ledger.iam.web;

import com.wehotel.ledger.common.api.ApiResponse;
import com.wehotel.ledger.common.api.PageResult;
import com.wehotel.ledger.common.security.CurrentUserHolder;
import com.wehotel.ledger.common.security.RequirePermission;
import com.wehotel.ledger.iam.service.AccountAdminService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * 契约 1.9 账号列表、1.10 启停、1.11 角色分配。
 */
@Validated
@RestController
@RequestMapping("/v1/accounts")
@RequirePermission("iam:account:manage")
public class AccountController {

    private final AccountAdminService accountAdminService;

    public AccountController(AccountAdminService accountAdminService) {
        this.accountAdminService = accountAdminService;
    }

    @GetMapping
    public ApiResponse<PageResult<AccountAdminService.AccountView>> list(
            @RequestParam(defaultValue = "1") @Min(1) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
            @RequestParam(required = false) String keyword) {
        return ApiResponse.ok(accountAdminService.list(page, size, keyword));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<Map<String, Object>> changeStatus(@PathVariable Long id,
                                                         @RequestBody AccountAdminService.StatusChange request) {
        String operator = CurrentUserHolder.require().accountName();
        return ApiResponse.ok(accountAdminService.changeStatus(id, request, operator));
    }

    @PatchMapping("/{id}/roles")
    public ApiResponse<Map<String, Object>> assignRoles(@PathVariable Long id,
                                                        @RequestBody AccountAdminService.RoleAssignment request) {
        String operator = CurrentUserHolder.require().accountName();
        return ApiResponse.ok(accountAdminService.assignRoles(id, request, operator));
    }
}
