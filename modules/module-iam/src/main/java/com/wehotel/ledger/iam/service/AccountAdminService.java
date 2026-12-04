package com.wehotel.ledger.iam.service;

import com.wehotel.ledger.common.audit.AuditEntry;
import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.api.PageResult;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.error.FieldErrorItem;
import com.wehotel.ledger.iam.entity.Account;
import com.wehotel.ledger.iam.entity.AccountRole;
import com.wehotel.ledger.iam.entity.Role;
import com.wehotel.ledger.iam.repository.AccountRepository;
import com.wehotel.ledger.iam.repository.AccountRoleRepository;
import com.wehotel.ledger.iam.repository.RoleRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 1.10 / 1.11 账号启停与角色分配（契约三件套 §1.10/1.11）。
 */
@Service
public class AccountAdminService {

    private static final Set<String> STATUSES = Set.of(Account.STATUS_ACTIVE, Account.STATUS_FROZEN);

    public record AccountView(String id, String account, String name, String domain, String status,
                              String source, String orgId, String storeCode, String phone,
                              boolean mfaRequired, LocalDateTime accountExpireAt,
                              LocalDateTime lastLoginAt, List<String> roles) {
    }

    public record StatusChange(String status, String reason) {
    }

    public record RoleAssignment(List<Long> roleIds) {
    }

    private final AccountRepository accountRepository;
    private final AccountRoleRepository accountRoleRepository;
    private final RoleRepository roleRepository;
    private final AuditRecorder auditRecorder;

    public AccountAdminService(AccountRepository accountRepository,
                               AccountRoleRepository accountRoleRepository,
                               RoleRepository roleRepository,
                               AuditRecorder auditRecorder) {
        this.accountRepository = accountRepository;
        this.accountRoleRepository = accountRoleRepository;
        this.roleRepository = roleRepository;
        this.auditRecorder = auditRecorder;
    }

    public PageResult<AccountView> list(int page, int size, String keyword) {
        PageRequest pageRequest = PageRequest.of(Math.max(page - 1, 0), size, Sort.by("id").ascending());
        Page<Account> result = StringUtils.hasText(keyword)
                ? accountRepository.findByAccountContainingIgnoreCaseOrNameContainingIgnoreCase(
                        keyword.trim(), keyword.trim(), pageRequest)
                : accountRepository.findAll(pageRequest);
        List<AccountView> views = result.getContent().stream().map(this::toView).toList();
        return new PageResult<>(views, result.getTotalElements(), page, size);
    }

    @Transactional
    public Map<String, Object> changeStatus(Long id, StatusChange request, String operator) {
        if (!STATUSES.contains(request.status())) {
            throw invalid("status", "状态仅允许 ACTIVE / FROZEN");
        }
        if (!StringUtils.hasText(request.reason())) {
            throw invalid("reason", "操作原因不能为空");
        }
        Account account = requireAccount(id);
        String before = account.getStatus();
        account.setStatus(request.status());
        account.setUpdatedAt(LocalDateTime.now());
        accountRepository.save(account);
        auditRecorder.record(new AuditEntry("ACCOUNT_STATUS", "ACCOUNT", String.valueOf(id), null,
                "SUCCESS", null, Map.of(
                        "before", before,
                        "after", request.status(),
                        "reason", request.reason(),
                        "operator", operator == null ? "" : operator)));
        return Map.of("id", String.valueOf(id), "status", request.status());
    }

    @Transactional
    public Map<String, Object> assignRoles(Long id, RoleAssignment request, String operator) {
        Account account = requireAccount(id);
        List<Long> roleIds = request.roleIds() == null ? List.of() : request.roleIds().stream().distinct().toList();
        List<Role> roles = roleRepository.findAllById(roleIds);
        if (roles.size() != roleIds.size()) {
            throw invalid("role_ids", "存在无效的角色 ID");
        }
        List<String> before = roleRepository.findByAccountId(id).stream().map(Role::getCode).toList();
        accountRoleRepository.deleteByAccountId(account.getId());
        for (Long roleId : roleIds) {
            AccountRole link = new AccountRole();
            link.setAccountId(account.getId());
            link.setRoleId(roleId);
            link.setCreatedAt(LocalDateTime.now());
            accountRoleRepository.save(link);
        }
        auditRecorder.record(new AuditEntry("ACCOUNT_ROLES", "ACCOUNT", String.valueOf(id), null,
                "SUCCESS", null, Map.of(
                        "before", before,
                        "after", roles.stream().map(Role::getCode).toList(),
                        "operator", operator == null ? "" : operator)));
        return Map.of("id", String.valueOf(id),
                "role_ids", roleIds.stream().map(String::valueOf).collect(Collectors.toList()));
    }

    private Account requireAccount(Long id) {
        return accountRepository.findById(id).orElseThrow(() -> new BizException(ErrorCode.NOT_FOUND));
    }

    private AccountView toView(Account account) {
        List<String> roles = roleRepository.findByAccountId(account.getId()).stream()
                .map(Role::getCode).toList();
        return new AccountView(
                String.valueOf(account.getId()),
                account.getAccount(),
                account.getName(),
                account.getDomain(),
                account.getStatus(),
                account.getSource(),
                account.getOrgId() == null ? null : String.valueOf(account.getOrgId()),
                account.getStoreCode(),
                account.getPhone(),
                account.isMfaRequired(),
                account.getAccountExpireAt(),
                account.getLastLoginAt(),
                roles);
    }

    private BizException invalid(String field, String reason) {
        return new BizException(ErrorCode.PARAM_INVALID, "参数校验失败",
                Map.of("field_errors", List.of(new FieldErrorItem(field, reason))));
    }
}
