/**
 * 通用错误码注册表 —— 与《接口鉴权与通用错误码规范 v1.0》§5 /《API 接口文档 v1.0》§2 一致（33 码），
 * 另含 HOTE-14 飞书登录新增 3 码（40107 / 40108 / 40307，契约 §7.4），共 36 码。
 * message 为契约建议文案（PRD 已给文案引用原文）；40105 / 40915 预留未启用，禁止复用为其他语义。
 */

export interface ErrorCodeDef {
  code: number
  http: number
  name: string
  message: string
  /** 前端处置段（规范 §3.3） */
  segment:
    | 'auth-expired' // 40101/40103/40106 清会话跳登录
    | 'mfa' // 40104 停留 MFA 页
    | 'forbidden' // 40301/40302/40306 提示无权限不重试
    | 'op-denied' // 40303/40304/40305 展示原文并禁用对应操作
    | 'field-errors' // 40001 逐字段标红
    | 'template' // 40002 模板格式
    | 'not-found' // 40401
    | 'conflict-toast' // 409xx 通用提示
    | 'conflict-data' // 40906/40907/40913/40917 页面渲染 data 附加结构
    | 'version-conflict' // 40905 引导刷新
    | 'rate-limit' // 42901 退避重试
    | 'sso-down' // 50301 仅本地兜底
}

export const ERROR_CODES: Record<number, ErrorCodeDef> = {
  0: { code: 0, http: 200, name: 'OK', message: 'ok', segment: 'conflict-data' },
  40001: { code: 40001, http: 400, name: 'BAD_REQUEST', message: '参数校验失败', segment: 'field-errors' },
  40002: { code: 40002, http: 400, name: 'BAD_TEMPLATE', message: '模板格式不正确，请下载最新模板', segment: 'template' },
  40101: { code: 40101, http: 401, name: 'UNAUTHENTICATED', message: '登录已失效，请重新登录', segment: 'auth-expired' },
  40102: { code: 40102, http: 401, name: 'BAD_CREDENTIALS', message: '账号或密码错误', segment: 'conflict-toast' },
  40103: { code: 40103, http: 401, name: 'ACCOUNT_FROZEN', message: '账号已停用，请联系管理员', segment: 'auth-expired' },
  40104: { code: 40104, http: 401, name: 'MFA_FAILED', message: '动态码错误，请重新输入', segment: 'mfa' },
  // 40105 预留未启用
  40106: { code: 40106, http: 401, name: 'SIGNATURE_INVALID', message: '签名校验失败', segment: 'auth-expired' },
  // ---- HOTE-14 飞书登录新增 3 码（契约 §7.4；40105/40915 预留位不动） ----
  40107: { code: 40107, http: 401, name: 'OAUTH_STATE_INVALID', message: '授权状态无效，请重新登录', segment: 'conflict-toast' },
  40108: { code: 40108, http: 401, name: 'OAUTH_CODE_INVALID', message: '授权已过期，请重新登录', segment: 'conflict-toast' },
  40307: { code: 40307, http: 403, name: 'ACCESS_DENIED', message: '无访问权限，请联系管理员', segment: 'forbidden' },
  40301: { code: 40301, http: 403, name: 'FUNC_DENIED', message: '无操作权限', segment: 'forbidden' },
  40302: { code: 40302, http: 403, name: 'SCOPE_DENIED', message: '无权限访问该数据', segment: 'forbidden' },
  40303: { code: 40303, http: 403, name: 'SELF_REVIEW_DENIED', message: '不能审批自己发起的单据', segment: 'op-denied' },
  40304: { code: 40304, http: 403, name: 'APPROVAL_ESCALATED', message: '该单据已升级，您无权处理', segment: 'op-denied' },
  40305: { code: 40305, http: 403, name: 'STORE_CLOSED_READONLY', message: '门店已关闭，历史字段不可修改', segment: 'op-denied' },
  40306: { code: 40306, http: 403, name: 'APP_RESOURCE_DENIED', message: '应用未授权该资源', segment: 'forbidden' },
  40401: { code: 40401, http: 404, name: 'NOT_FOUND', message: '资源不存在', segment: 'not-found' },
  40901: { code: 40901, http: 409, name: 'CREATE_CONFLICT', message: '该门店已被他人创建', segment: 'conflict-toast' },
  40902: { code: 40902, http: 409, name: 'EXT_CODE_OCCUPIED', message: '该外部编码已被其他门店占用', segment: 'conflict-data' },
  40903: { code: 40903, http: 409, name: 'ACTIVE_LICENSE_EXISTS', message: '该门店已存在有效同类型证照，请走换证流程', segment: 'conflict-toast' },
  40904: { code: 40904, http: 409, name: 'FIELD_SET_LOCKED', message: '该字段集有未完成变更单', segment: 'conflict-data' },
  40905: { code: 40905, http: 409, name: 'VERSION_CONFLICT', message: '数据已变更，请刷新后重试', segment: 'version-conflict' },
  40906: { code: 40906, http: 409, name: 'ILLEGAL_TRANSITION', message: '当前状态不允许该流转', segment: 'conflict-data' },
  40907: { code: 40907, http: 409, name: 'PRECONDITION_FAILED', message: '前置条件未满足', segment: 'conflict-data' },
  40908: { code: 40908, http: 409, name: 'CONTRACT_OVERLAP', message: '合同区间重叠，请填写说明', segment: 'conflict-toast' },
  40909: { code: 40909, http: 409, name: 'CODE_DUPLICATED', message: '编码已存在', segment: 'conflict-toast' },
  40910: { code: 40910, http: 409, name: 'ORG_HAS_STORES', message: '请先移出门店', segment: 'conflict-toast' },
  40911: { code: 40911, http: 409, name: 'IMPORT_ROWS_FAILED', message: '存在校验失败行，整批未入库', segment: 'conflict-data' },
  40912: { code: 40912, http: 409, name: 'CHECK_EXPIRED', message: '校验结果已过期，请重新上传', segment: 'conflict-toast' },
  40913: { code: 40913, http: 409, name: 'GATE_NOT_PASSED', message: '切换闸门未达标', segment: 'conflict-data' },
  40914: { code: 40914, http: 409, name: 'ROLLBACK_BATCH_MISMATCH', message: '批次号确认不符，回滚未执行', segment: 'conflict-toast' },
  // 40915 预留未启用
  40916: { code: 40916, http: 409, name: 'KEY_FIELD_NEEDS_APPROVAL', message: '请走变更审批流程', segment: 'conflict-toast' },
  40917: { code: 40917, http: 409, name: 'SIMILAR_STORE_CONFIRM', message: '检测到相似门店，请核实是否重复建档', segment: 'conflict-data' },
  42901: { code: 42901, http: 429, name: 'RATE_LIMITED', message: '请求过于频繁，请稍后重试', segment: 'rate-limit' },
  50301: { code: 50301, http: 503, name: 'SSO_UNAVAILABLE', message: '统一登录暂不可用', segment: 'sso-down' },
}

/** 预留未启用码（禁止复用为其他语义，见规范 §5） */
export const RESERVED_CODES = [40105, 40915]
