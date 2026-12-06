package com.wehotel.ledger.common.error;

/**
 * 契约三件套《接口鉴权与通用错误码规范 v1.0》§5 的 33 个通用错误码，
 * 另含 HOTE-14 飞书登录扩展的 40107/40108/40307。
 * 40105 / 40915 为预留码，禁止复用；50000 为本工程内部兜底码（契约外扩展）。
 */
public enum ErrorCode {

    SUCCESS(0, 200, "ok"),

    PARAM_INVALID(40001, 400, "参数校验失败"),
    TEMPLATE_INVALID(40002, 400, "模板格式不正确，请下载最新模板"),

    UNAUTHENTICATED(40101, 401, "登录已失效，请重新登录"),
    BAD_CREDENTIALS(40102, 401, "账号或密码错误"),
    ACCOUNT_FROZEN(40103, 401, "账号已停用，请联系管理员"),
    MFA_FAILED(40104, 401, "动态码错误，请重新输入"),
    RESERVED_40105(40105, 401, "预留错误码"),
    SIGNATURE_INVALID(40106, 401, "签名校验失败"),
    OAUTH_STATE_INVALID(40107, 401, "授权状态无效，请重新登录"),
    OAUTH_CODE_INVALID(40108, 401, "授权已过期，请重新登录"),

    NO_PERMISSION(40301, 403, "无操作权限"),
    DATA_SCOPE_DENIED(40302, 403, "无权限访问该数据"),
    SELF_APPROVAL(40303, 403, "不能审批自己发起的单据"),
    APPROVAL_REVOKED(40304, 403, "该单据已升级，您无权处理"),
    STORE_CLOSED_READONLY(40305, 403, "门店已关闭，历史字段不可修改"),
    OPEN_RESOURCE_DENIED(40306, 403, "应用未授权该资源"),
    ACCESS_DENIED(40307, 403, "无访问权限，请联系管理员"),

    NOT_FOUND(40401, 404, "资源不存在"),

    CONCURRENT_CREATE_CONFLICT(40901, 409, "该门店已被他人创建"),
    EXT_CODE_OCCUPIED(40902, 409, "该外部编码已被占用"),
    LICENSE_ACTIVE_EXISTS(40903, 409, "该门店已存在有效证照，请走换证流程"),
    FIELD_SET_LOCKED(40904, 409, "该字段集有未完成变更单"),
    VERSION_CONFLICT(40905, 409, "数据已变更，请刷新后重试"),
    ILLEGAL_STATUS_TRANSITION(40906, 409, "当前状态不允许该流转"),
    PRECONDITION_FAILED(40907, 409, "前置条件未满足"),
    CONTRACT_OVERLAP(40908, 409, "合同区间重叠，请填写说明"),
    CODE_DUPLICATED(40909, 409, "编码已存在"),
    ORG_HAS_STORE(40910, 409, "请先移出门店"),
    IMPORT_HAS_FAILED_ROWS(40911, 409, "存在校验失败行，整批未入库"),
    VALIDATION_EXPIRED(40912, 409, "校验结果已过期，请重新上传"),
    MIGRATION_GATE_NOT_MET(40913, 409, "切换闸门未达标"),
    ROLLBACK_BATCH_MISMATCH(40914, 409, "批次号确认不符，回滚未执行"),
    RESERVED_40915(40915, 409, "预留错误码"),
    KEY_FIELD_REQUIRES_APPROVAL(40916, 409, "请走变更审批流程"),
    SIMILAR_STORE_FOUND(40917, 409, "检测到相似门店，请核实是否重复建档"),

    RATE_LIMITED(42901, 429, "请求过于频繁，请稍后重试"),

    SYSTEM_ERROR(50000, 500, "系统繁忙，请稍后重试"),

    SSO_UNAVAILABLE(50301, 503, "统一登录暂不可用");

    private final int code;
    private final int httpStatus;
    private final String defaultMessage;

    ErrorCode(int code, int httpStatus, String defaultMessage) {
        this.code = code;
        this.httpStatus = httpStatus;
        this.defaultMessage = defaultMessage;
    }

    public int code() {
        return code;
    }

    public int httpStatus() {
        return httpStatus;
    }

    public String defaultMessage() {
        return defaultMessage;
    }
}
