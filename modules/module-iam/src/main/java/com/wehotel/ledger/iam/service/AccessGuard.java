package com.wehotel.ledger.iam.service;

import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.security.CurrentUserHolder;
import com.wehotel.ledger.common.security.UserContext;
import org.springframework.stereotype.Component;

/**
 * 业务侧授权断言：功能权限 40301、数据范围 40302（附 permission_denied 审计）。
 */
@Component
public class AccessGuard {

    private final AuditRecorder auditRecorder;

    public AccessGuard(AuditRecorder auditRecorder) {
        this.auditRecorder = auditRecorder;
    }

    public UserContext current() {
        return CurrentUserHolder.require();
    }

    public void requirePermission(String code) {
        if (!current().hasPermission(code)) {
            throw new BizException(ErrorCode.NO_PERMISSION);
        }
    }

    public void requireScope(String orgPath, String resource) {
        UserContext user = current();
        if (!user.dataScope().allows(orgPath)) {
            auditRecorder.recordPermissionDenied(resource,
                    "account=" + user.accountId() + ",org_path=" + orgPath + ",scope=" + user.dataScope().description());
            throw new BizException(ErrorCode.DATA_SCOPE_DENIED);
        }
    }
}
