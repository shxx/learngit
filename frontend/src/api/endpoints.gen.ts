/* eslint-disable */
/**
 * 本文件由 scripts/generate-api.mjs 生成，禁止手工修改。
 * 每个函数对应契约 116 operation 之一；路径与鉴权以 yaml 原样为准（admin 前缀 /api/admin/v1，open-api 前缀 /open-api/v1）。
 */
import { request } from './http'
import type {
  ApiApp,
  ApproveChangeRequestBody,
  ApproveChangeRequestData,
  ApproveChangeRequestPath,
  AssignAccountRolesBody,
  AssignAccountRolesData,
  AssignAccountRolesPath,
  AttachmentInfo,
  ChangeRequestDetail,
  CheckStoreDuplicateBody,
  CheckStoreDuplicateData,
  ConfirmImportBatchBody,
  ConfirmImportBatchData,
  ConfirmImportBatchPath,
  ConfirmMigrationBatchData,
  ConfirmMigrationBatchPath,
  ContractRecord,
  CreateApiAppBody,
  CreateApiAppData,
  CreateContractBody,
  CreateContractPath,
  CreateDictItemBody,
  CreateDictItemPath,
  CreateDisputeBody,
  CreateDisputeData,
  CreateDisputeViaOpenApiBody,
  CreateDisputeViaOpenApiData,
  CreateExtAccountBody,
  CreateExtAccountData,
  CreateLicenseBody,
  CreateLicensePath,
  CreateLifecycleEventBody,
  CreateLifecycleEventPath,
  CreateMigrationBatchData,
  CreateOrgBody,
  CreateOrgData,
  CreateRoleBody,
  CreateStoreBody,
  CreateStoreData,
  CreateStoreExtMappingBody,
  CreateStoreExtMappingPath,
  CreateStoreStatusTransitionBody,
  CreateStoreStatusTransitionData,
  CreateStoreStatusTransitionPath,
  DashboardSummary,
  DelegateChangeRequestBody,
  DelegateChangeRequestData,
  DelegateChangeRequestPath,
  DeleteExtMappingData,
  DeleteExtMappingPath,
  DeleteExtMappingQuery,
  DeleteOrgData,
  DeleteOrgPath,
  DeliverWebhookEventBody,
  DictItem,
  DisputeDetail,
  DownloadImportErrorReportPath,
  ExportStoresBody,
  ExtAccountListItem,
  ExtLoginBody,
  ExtLoginData,
  ExtMapping,
  FeishuAuthorizeQuery,
  FeishuCallbackBody,
  FeishuCallbackData,
  GetAttachmentDownloadUrlData,
  GetAttachmentDownloadUrlPath,
  GetChangeRequestDetailPath,
  GetColumnConfigData,
  GetColumnConfigQuery,
  GetContractDetailPath,
  GetDisputeDetailPath,
  GetImportBatchPath,
  GetMigrationBatchDetailPath,
  GetMigrationReconcileResultQuery,
  GetPermissionsData,
  GetReconSummaryQuery,
  GetRentScheduleData,
  GetRentSchedulePath,
  GetRentScheduleQuery,
  GetStoreDetailPath,
  GetStoreStatusOptionsData,
  GetStoreStatusOptionsPath,
  GetStoreTagsData,
  GetStoreTagsPath,
  GetStoreTimelineData,
  GetStoreTimelinePath,
  GetStoreTimelineQuery,
  GlobalSearchQuery,
  ImportBatchResult,
  InitiateLicenseRenewalBody,
  InitiateLicenseRenewalData,
  InitiateLicenseRenewalPath,
  InitiateLicenseRevokeBody,
  InitiateLicenseRevokeData,
  InitiateLicenseRevokePath,
  InitiateStoreLogicDeleteBody,
  InitiateStoreLogicDeleteData,
  InitiateStoreLogicDeletePath,
  LicenseRecord,
  LifecycleEvent,
  ListAccountsData,
  ListAccountsQuery,
  ListApiAppCallLogsData,
  ListApiAppCallLogsPath,
  ListApiAppCallLogsQuery,
  ListApiAppDeadLettersData,
  ListApiAppDeadLettersPath,
  ListApiAppDeadLettersQuery,
  ListApiAppsData,
  ListApiAppsQuery,
  ListAuditLogsData,
  ListAuditLogsQuery,
  ListChangeRequestsData,
  ListChangeRequestsQuery,
  ListContractsData,
  ListContractsQuery,
  ListDictItemsPath,
  ListDictItemsQuery,
  ListDisputesData,
  ListDisputesQuery,
  ListExpiringContractsData,
  ListExpiringContractsQuery,
  ListExpiringLicensesData,
  ListExpiringLicensesQuery,
  ListExtAccountsData,
  ListExtAccountsQuery,
  ListFieldSnapshotsData,
  ListFieldSnapshotsQuery,
  ListHrSyncConflictsData,
  ListHrSyncConflictsQuery,
  ListLifecycleEventsData,
  ListLifecycleEventsPath,
  ListLifecycleEventsQuery,
  ListMigrationAdjudicationsData,
  ListMigrationAdjudicationsQuery,
  ListMigrationBatchesData,
  ListMigrationBatchesQuery,
  ListNotificationsData,
  ListNotificationsQuery,
  ListOrgsQuery,
  ListReconDiffsData,
  ListReconDiffsQuery,
  ListRolesData,
  ListRolesQuery,
  ListStoreContractsData,
  ListStoreContractsPath,
  ListStoreContractsQuery,
  ListStoreExtMappingsPath,
  ListStoreLicensesData,
  ListStoreLicensesPath,
  ListStoreLicensesQuery,
  ListStoresData,
  ListStoresQuery,
  LoginBody,
  LoginData,
  LogoutData,
  MarkNotificationReadData,
  MarkNotificationReadPath,
  MigrationBatchDetail,
  MigrationReconcileResult,
  OpenFindStoreByExtCodeData,
  OpenFindStoreByExtCodeQuery,
  OpenGetStoreByCodePath,
  OpenGetStoreSummaryData,
  OpenGetStoreSummaryPath,
  OpenListSnapshotsData,
  OpenListSnapshotsQuery,
  OpenListStoreChangesQuery,
  OpenPullEventsData,
  OpenPullEventsQuery,
  OpenStoreProfile,
  QualityReport,
  ReconReportResult,
  ReconSummary,
  ReconcileMigrationBody,
  RejectChangeRequestBody,
  RejectChangeRequestData,
  RejectChangeRequestPath,
  ResetApiAppSecretData,
  ResetApiAppSecretPath,
  ResolveDisputeBody,
  ResolveDisputeData,
  ResolveDisputePath,
  RoleListItem,
  RollbackMigrationBatchBody,
  RollbackMigrationBatchData,
  RollbackMigrationBatchPath,
  SaveColumnConfigBody,
  SaveColumnConfigData,
  SearchResults,
  SendSmsCodeBody,
  SendSmsCodeData,
  SetAccountStatusBody,
  SetAccountStatusData,
  SetAccountStatusPath,
  SignOffMigrationBatchBody,
  SignOffMigrationBatchData,
  SignOffMigrationBatchPath,
  SsoCallbackData,
  SsoCallbackQuery,
  SsoLoginQuery,
  StoreChangePage,
  StoreDetail,
  SubmitAdjudicationBody,
  SubmitAdjudicationData,
  SubmitAdjudicationPath,
  SubmitChangeRequestBody,
  SubmitChangeRequestData,
  SubmitReconReportBody,
  SwitchMigrationBatchData,
  SwitchMigrationBatchPath,
  TransferStoreBody,
  TransferStoreData,
  TriggerHrSyncData,
  TriggerReconJobBody,
  TriggerReconJobData,
  UpdateApiAppBody,
  UpdateApiAppPath,
  UpdateDictItemBody,
  UpdateDictItemPath,
  UpdateExtAccountBody,
  UpdateExtAccountPath,
  UpdateExtMappingBody,
  UpdateExtMappingPath,
  UpdateLicenseBody,
  UpdateLicensePath,
  UpdateOrgBody,
  UpdateOrgData,
  UpdateOrgPath,
  UpdateRoleBody,
  UpdateRolePath,
  UpdateStoreBody,
  UpdateStoreData,
  UpdateStorePath,
  VerifyMfaBody,
  VerifyMfaData,
  WithdrawChangeRequestData,
  WithdrawChangeRequestPath,
} from './types.gen'

export interface EndpointDef {
  id: string
  method: string
  path: string
  tag: string
  auth: 'none' | 'internal' | 'external' | 'any' | 'hmac' | 'webhook'
  summary?: string
}

export const endpoints: Record<string, EndpointDef> = {
  listAccounts: { id: "listAccounts", method: "get", path: "/api/admin/v1/accounts", tag: "认证与权限（AUTH）", auth: "internal", summary: "内部账号列表" },
  assignAccountRoles: { id: "assignAccountRoles", method: "patch", path: "/api/admin/v1/accounts/{id}/roles", tag: "认证与权限（AUTH）", auth: "internal", summary: "角色分配" },
  setAccountStatus: { id: "setAccountStatus", method: "patch", path: "/api/admin/v1/accounts/{id}/status", tag: "认证与权限（AUTH）", auth: "internal", summary: "账号启停" },
  listApiApps: { id: "listApiApps", method: "get", path: "/api/admin/v1/api-apps", tag: "主数据分发-接入管理（OAPI）", auth: "internal", summary: "接入应用列表" },
  createApiApp: { id: "createApiApp", method: "post", path: "/api/admin/v1/api-apps", tag: "主数据分发-接入管理（OAPI）", auth: "internal", summary: "创建接入应用" },
  updateApiApp: { id: "updateApiApp", method: "patch", path: "/api/admin/v1/api-apps/{id}", tag: "主数据分发-接入管理（OAPI）", auth: "internal", summary: "修改接入配置" },
  listApiAppCallLogs: { id: "listApiAppCallLogs", method: "get", path: "/api/admin/v1/api-apps/{id}/call-logs", tag: "主数据分发-接入管理（OAPI）", auth: "internal", summary: "应用调用日志" },
  listApiAppDeadLetters: { id: "listApiAppDeadLetters", method: "get", path: "/api/admin/v1/api-apps/{id}/dead-letters", tag: "主数据分发-接入管理（OAPI）", auth: "internal", summary: "应用死信清单" },
  resetApiAppSecret: { id: "resetApiAppSecret", method: "post", path: "/api/admin/v1/api-apps/{id}/reset-secret", tag: "主数据分发-接入管理（OAPI）", auth: "internal", summary: "重置接入应用凭证" },
  uploadAttachment: { id: "uploadAttachment", method: "post", path: "/api/admin/v1/attachments", tag: "附件（ATT）", auth: "internal", summary: "附件上传（multipart）" },
  getAttachmentDownloadUrl: { id: "getAttachmentDownloadUrl", method: "get", path: "/api/admin/v1/attachments/{id}/download-url", tag: "附件（ATT）", auth: "internal", summary: "附件签名下载地址" },
  listFieldSnapshots: { id: "listFieldSnapshots", method: "get", path: "/api/admin/v1/audit/field-snapshots", tag: "审计（AUD）", auth: "internal", summary: "字段级变更快照" },
  listAuditLogs: { id: "listAuditLogs", method: "get", path: "/api/admin/v1/audit/logs", tag: "审计（AUD）", auth: "internal", summary: "操作日志查询" },
  feishuAuthorize: { id: "feishuAuthorize", method: "get", path: "/api/admin/v1/auth/feishu/authorize", tag: "认证与权限（AUTH）", auth: "none", summary: "飞书登录入口（匿名，302 跳转飞书授权页）" },
  feishuCallback: { id: "feishuCallback", method: "post", path: "/api/admin/v1/auth/feishu/callback", tag: "认证与权限（AUTH）", auth: "none", summary: "飞书授权码换登录态（匿名）" },
  login: { id: "login", method: "post", path: "/api/admin/v1/auth/login", tag: "认证与权限（AUTH）", auth: "none", summary: "内部本地账号登录（匿名）" },
  logout: { id: "logout", method: "post", path: "/api/admin/v1/auth/logout", tag: "认证与权限（AUTH）", auth: "any", summary: "注销" },
  verifyMfa: { id: "verifyMfa", method: "post", path: "/api/admin/v1/auth/mfa", tag: "认证与权限（AUTH）", auth: "none", summary: "MFA 校验完成登录（持 login_token）" },
  getPermissions: { id: "getPermissions", method: "get", path: "/api/admin/v1/auth/permissions", tag: "认证与权限（AUTH）", auth: "any", summary: "权限元数据" },
  ssoCallback: { id: "ssoCallback", method: "get", path: "/api/admin/v1/auth/sso/callback", tag: "认证与权限（AUTH）", auth: "none", summary: "SSO 回调（匿名，IdP 回跳）" },
  ssoLogin: { id: "ssoLogin", method: "get", path: "/api/admin/v1/auth/sso/login", tag: "认证与权限（AUTH）", auth: "none", summary: "SSO 登录入口（匿名，302 跳转集团 IdP）" },
  listChangeRequests: { id: "listChangeRequests", method: "get", path: "/api/admin/v1/change-requests", tag: "变更单与审批（APP）", auth: "internal", summary: "审批工作台列表" },
  submitChangeRequest: { id: "submitChangeRequest", method: "post", path: "/api/admin/v1/change-requests", tag: "变更单与审批（APP）", auth: "internal", summary: "提交变更单" },
  getChangeRequestDetail: { id: "getChangeRequestDetail", method: "get", path: "/api/admin/v1/change-requests/{id}", tag: "变更单与审批（APP）", auth: "internal", summary: "变更单详情" },
  approveChangeRequest: { id: "approveChangeRequest", method: "post", path: "/api/admin/v1/change-requests/{id}/approve", tag: "变更单与审批（APP）", auth: "internal", summary: "审批通过" },
  delegateChangeRequest: { id: "delegateChangeRequest", method: "post", path: "/api/admin/v1/change-requests/{id}/delegate", tag: "变更单与审批（APP）", auth: "internal", summary: "委托/改派" },
  rejectChangeRequest: { id: "rejectChangeRequest", method: "post", path: "/api/admin/v1/change-requests/{id}/reject", tag: "变更单与审批（APP）", auth: "internal", summary: "驳回" },
  withdrawChangeRequest: { id: "withdrawChangeRequest", method: "post", path: "/api/admin/v1/change-requests/{id}/withdraw", tag: "变更单与审批（APP）", auth: "internal", summary: "撤回变更单" },
  getColumnConfig: { id: "getColumnConfig", method: "get", path: "/api/admin/v1/column-config", tag: "查询与导出（QRY）", auth: "any", summary: "列配置读取" },
  saveColumnConfig: { id: "saveColumnConfig", method: "put", path: "/api/admin/v1/column-config", tag: "查询与导出（QRY）", auth: "any", summary: "列配置保存" },
  listContracts: { id: "listContracts", method: "get", path: "/api/admin/v1/contracts", tag: "合同台账（CON）", auth: "internal", summary: "合同检索" },
  getContractDetail: { id: "getContractDetail", method: "get", path: "/api/admin/v1/contracts/{id}", tag: "合同台账（CON）", auth: "internal", summary: "合同详情" },
  getRentSchedule: { id: "getRentSchedule", method: "get", path: "/api/admin/v1/contracts/{id}/rent-schedule", tag: "合同台账（CON）", auth: "internal", summary: "按年度租金查询" },
  listExpiringContracts: { id: "listExpiringContracts", method: "get", path: "/api/admin/v1/contracts/expiring", tag: "合同台账（CON）", auth: "internal", summary: "合同临期清单（180/90/30 天）" },
  getDashboardSummary: { id: "getDashboardSummary", method: "get", path: "/api/admin/v1/dashboard/summary", tag: "查询与导出（QRY）", auth: "any", summary: "工作台汇总" },
  listDictItems: { id: "listDictItems", method: "get", path: "/api/admin/v1/dicts/{type}/items", tag: "字典管理（DIC）", auth: "any", summary: "字典项列表" },
  createDictItem: { id: "createDictItem", method: "post", path: "/api/admin/v1/dicts/{type}/items", tag: "字典管理（DIC）", auth: "internal", summary: "新增字典项" },
  updateDictItem: { id: "updateDictItem", method: "patch", path: "/api/admin/v1/dicts/{type}/items/{id}", tag: "字典管理（DIC）", auth: "internal", summary: "修改/停用字典项" },
  listDisputes: { id: "listDisputes", method: "get", path: "/api/admin/v1/disputes", tag: "对账与差异反馈（REC）", auth: "internal", summary: "差异单列表" },
  createDispute: { id: "createDispute", method: "post", path: "/api/admin/v1/disputes", tag: "对账与差异反馈（REC）", auth: "internal", summary: "差异反馈单提交（admin 双入口之一）" },
  getDisputeDetail: { id: "getDisputeDetail", method: "get", path: "/api/admin/v1/disputes/{id}", tag: "对账与差异反馈（REC）", auth: "internal", summary: "差异单详情" },
  resolveDispute: { id: "resolveDispute", method: "post", path: "/api/admin/v1/disputes/{id}/resolve", tag: "对账与差异反馈（REC）", auth: "internal", summary: "差异单核实与闭环" },
  exportStores: { id: "exportStores", method: "post", path: "/api/admin/v1/exports/stores", tag: "查询与导出（QRY）", auth: "internal", summary: "导出门店 Excel" },
  listExtAccounts: { id: "listExtAccounts", method: "get", path: "/api/admin/v1/ext-accounts", tag: "认证与权限（AUTH）", auth: "internal", summary: "外部账号列表" },
  createExtAccount: { id: "createExtAccount", method: "post", path: "/api/admin/v1/ext-accounts", tag: "认证与权限（AUTH）", auth: "internal", summary: "开通外部账号" },
  updateExtAccount: { id: "updateExtAccount", method: "patch", path: "/api/admin/v1/ext-accounts/{id}", tag: "认证与权限（AUTH）", auth: "internal", summary: "外部账号冻结/续期" },
  extLogin: { id: "extLogin", method: "post", path: "/api/admin/v1/ext-auth/login", tag: "认证与权限（AUTH）", auth: "none", summary: "外部账号登录（匿名，加盟店短信登录）" },
  sendSmsCode: { id: "sendSmsCode", method: "post", path: "/api/admin/v1/ext-auth/sms-code", tag: "认证与权限（AUTH）", auth: "none", summary: "外部账号短信验证码（匿名）" },
  deleteExtMapping: { id: "deleteExtMapping", method: "delete", path: "/api/admin/v1/ext-mappings/{id}", tag: "外部编码映射（MAP）", auth: "internal", summary: "删除映射" },
  updateExtMapping: { id: "updateExtMapping", method: "patch", path: "/api/admin/v1/ext-mappings/{id}", tag: "外部编码映射（MAP）", auth: "internal", summary: "修改映射" },
  triggerHrSync: { id: "triggerHrSync", method: "post", path: "/api/admin/v1/hr/sync", tag: "组织与HR同步（ORG）", auth: "internal", summary: "手动触发 HR 同步" },
  listHrSyncConflicts: { id: "listHrSyncConflicts", method: "get", path: "/api/admin/v1/hr/sync-conflicts", tag: "组织与HR同步（ORG）", auth: "internal", summary: "HR 同步冲突清单" },
  uploadImportBatch: { id: "uploadImportBatch", method: "post", path: "/api/admin/v1/import/batches", tag: "批量导入（IMP）", auth: "internal", summary: "上传＋预校验（multipart，两段式第一步）" },
  getImportBatch: { id: "getImportBatch", method: "get", path: "/api/admin/v1/import/batches/{id}", tag: "批量导入（IMP）", auth: "internal", summary: "校验结果查询（轮询）" },
  confirmImportBatch: { id: "confirmImportBatch", method: "post", path: "/api/admin/v1/import/batches/{id}/confirm", tag: "批量导入（IMP）", auth: "internal", summary: "确认入库（两段式第二步）" },
  downloadImportErrorReport: { id: "downloadImportErrorReport", method: "get", path: "/api/admin/v1/import/batches/{id}/error-report", tag: "批量导入（IMP）", auth: "internal", summary: "错误清单下载" },
  downloadImportTemplate: { id: "downloadImportTemplate", method: "get", path: "/api/admin/v1/import/template", tag: "批量导入（IMP）", auth: "internal", summary: "导入模板下载" },
  listExpiringLicenses: { id: "listExpiringLicenses", method: "get", path: "/api/admin/v1/licenses/expiring", tag: "证照台账（LIC）", auth: "internal", summary: "证照临期清单（90 天窗）" },
  listMigrationAdjudications: { id: "listMigrationAdjudications", method: "get", path: "/api/admin/v1/migration/adjudications", tag: "历史数据迁移（MIG）", auth: "internal", summary: "人工裁决清单" },
  submitAdjudication: { id: "submitAdjudication", method: "post", path: "/api/admin/v1/migration/adjudications/{id}", tag: "历史数据迁移（MIG）", auth: "internal", summary: "裁决提交" },
  listMigrationBatches: { id: "listMigrationBatches", method: "get", path: "/api/admin/v1/migration/batches", tag: "历史数据迁移（MIG）", auth: "internal", summary: "迁移批次列表" },
  createMigrationBatch: { id: "createMigrationBatch", method: "post", path: "/api/admin/v1/migration/batches", tag: "历史数据迁移（MIG）", auth: "internal", summary: "创建迁移批次（multipart）" },
  getMigrationBatchDetail: { id: "getMigrationBatchDetail", method: "get", path: "/api/admin/v1/migration/batches/{id}", tag: "历史数据迁移（MIG）", auth: "internal", summary: "迁移批次详情" },
  confirmMigrationBatch: { id: "confirmMigrationBatch", method: "post", path: "/api/admin/v1/migration/batches/{id}/confirm", tag: "历史数据迁移（MIG）", auth: "internal", summary: "批次整体生效" },
  rollbackMigrationBatch: { id: "rollbackMigrationBatch", method: "post", path: "/api/admin/v1/migration/batches/{id}/rollback", tag: "历史数据迁移（MIG）", auth: "internal", summary: "批次回滚" },
  signOffMigrationBatch: { id: "signOffMigrationBatch", method: "post", path: "/api/admin/v1/migration/batches/{id}/sign-off", tag: "历史数据迁移（MIG）", auth: "internal", summary: "批次双签" },
  switchMigrationBatch: { id: "switchMigrationBatch", method: "post", path: "/api/admin/v1/migration/batches/{id}/switch", tag: "历史数据迁移（MIG）", auth: "internal", summary: "正式切换" },
  downloadMigrationMappingTemplate: { id: "downloadMigrationMappingTemplate", method: "get", path: "/api/admin/v1/migration/mapping-template", tag: "历史数据迁移（MIG）", auth: "internal", summary: "迁移映射模板下载" },
  getMigrationReconcileResult: { id: "getMigrationReconcileResult", method: "get", path: "/api/admin/v1/migration/reconcile", tag: "历史数据迁移（MIG）", auth: "internal", summary: "迁移对账结果查询" },
  reconcileMigration: { id: "reconcileMigration", method: "post", path: "/api/admin/v1/migration/reconcile", tag: "历史数据迁移（MIG）", auth: "internal", summary: "迁移对账（触发重算）" },
  listNotifications: { id: "listNotifications", method: "get", path: "/api/admin/v1/notifications", tag: "通知（NTF）", auth: "any", summary: "通知列表" },
  markNotificationRead: { id: "markNotificationRead", method: "post", path: "/api/admin/v1/notifications/{id}/read", tag: "通知（NTF）", auth: "any", summary: "标记通知已读" },
  listOrgs: { id: "listOrgs", method: "get", path: "/api/admin/v1/orgs", tag: "组织与HR同步（ORG）", auth: "any", summary: "组织树查询" },
  createOrg: { id: "createOrg", method: "post", path: "/api/admin/v1/orgs", tag: "组织与HR同步（ORG）", auth: "internal", summary: "创建组织节点" },
  deleteOrg: { id: "deleteOrg", method: "delete", path: "/api/admin/v1/orgs/{id}", tag: "组织与HR同步（ORG）", auth: "internal", summary: "删除组织节点" },
  updateOrg: { id: "updateOrg", method: "patch", path: "/api/admin/v1/orgs/{id}", tag: "组织与HR同步（ORG）", auth: "internal", summary: "修改组织节点" },
  transferStore: { id: "transferStore", method: "post", path: "/api/admin/v1/orgs/transfer-store", tag: "组织与HR同步（ORG）", auth: "internal", summary: "门店划转" },
  getQualityReport: { id: "getQualityReport", method: "get", path: "/api/admin/v1/quality/report", tag: "查询与导出（QRY）", auth: "internal", summary: "数据质量报表" },
  listReconDiffs: { id: "listReconDiffs", method: "get", path: "/api/admin/v1/recon/diffs", tag: "对账与差异反馈（REC）", auth: "internal", summary: "差异清单" },
  triggerReconJob: { id: "triggerReconJob", method: "post", path: "/api/admin/v1/recon/jobs", tag: "对账与差异反馈（REC）", auth: "internal", summary: "触发对账任务" },
  getReconSummary: { id: "getReconSummary", method: "get", path: "/api/admin/v1/recon/summary", tag: "对账与差异反馈（REC）", auth: "internal", summary: "对账报表" },
  listRoles: { id: "listRoles", method: "get", path: "/api/admin/v1/roles", tag: "认证与权限（AUTH）", auth: "internal", summary: "角色列表" },
  createRole: { id: "createRole", method: "post", path: "/api/admin/v1/roles", tag: "认证与权限（AUTH）", auth: "internal", summary: "新建角色" },
  updateRole: { id: "updateRole", method: "patch", path: "/api/admin/v1/roles/{id}", tag: "认证与权限（AUTH）", auth: "internal", summary: "修改角色" },
  globalSearch: { id: "globalSearch", method: "get", path: "/api/admin/v1/search", tag: "查询与导出（QRY）", auth: "any", summary: "全局搜索" },
  listStores: { id: "listStores", method: "get", path: "/api/admin/v1/stores", tag: "门店档案（STORE）", auth: "any", summary: "门店多条件检索" },
  createStore: { id: "createStore", method: "post", path: "/api/admin/v1/stores", tag: "门店档案（STORE）", auth: "internal", summary: "门店建档 / 存草稿" },
  getStoreDetail: { id: "getStoreDetail", method: "get", path: "/api/admin/v1/stores/{code}", tag: "门店档案（STORE）", auth: "any", summary: "门店详情" },
  updateStore: { id: "updateStore", method: "patch", path: "/api/admin/v1/stores/{code}", tag: "门店档案（STORE）", auth: "internal", summary: "门店非关键字段直改" },
  listStoreContracts: { id: "listStoreContracts", method: "get", path: "/api/admin/v1/stores/{code}/contracts", tag: "合同台账（CON）", auth: "internal", summary: "门店合同列表" },
  createContract: { id: "createContract", method: "post", path: "/api/admin/v1/stores/{code}/contracts", tag: "合同台账（CON）", auth: "internal", summary: "新增合同" },
  listStoreExtMappings: { id: "listStoreExtMappings", method: "get", path: "/api/admin/v1/stores/{code}/ext-mappings", tag: "外部编码映射（MAP）", auth: "internal", summary: "门店映射列表" },
  createStoreExtMapping: { id: "createStoreExtMapping", method: "post", path: "/api/admin/v1/stores/{code}/ext-mappings", tag: "外部编码映射（MAP）", auth: "internal", summary: "新增映射" },
  listStoreLicenses: { id: "listStoreLicenses", method: "get", path: "/api/admin/v1/stores/{code}/licenses", tag: "证照台账（LIC）", auth: "internal", summary: "门店证照列表" },
  createLicense: { id: "createLicense", method: "post", path: "/api/admin/v1/stores/{code}/licenses", tag: "证照台账（LIC）", auth: "internal", summary: "登记证照（新增直接生效）" },
  updateLicense: { id: "updateLicense", method: "patch", path: "/api/admin/v1/stores/{code}/licenses/{id}", tag: "证照台账（LIC）", auth: "internal", summary: "证照信息更正" },
  initiateLicenseRevoke: { id: "initiateLicenseRevoke", method: "post", path: "/api/admin/v1/stores/{code}/licenses/{id}/revoke", tag: "证照台账（LIC）", auth: "internal", summary: "证照作废发起" },
  initiateLicenseRenewal: { id: "initiateLicenseRenewal", method: "post", path: "/api/admin/v1/stores/{code}/licenses/renewal", tag: "证照台账（LIC）", auth: "internal", summary: "发起换证变更单" },
  listLifecycleEvents: { id: "listLifecycleEvents", method: "get", path: "/api/admin/v1/stores/{code}/lifecycle-events", tag: "生命周期与状态机（LIF）", auth: "internal", summary: "生命周期时间轴" },
  createLifecycleEvent: { id: "createLifecycleEvent", method: "post", path: "/api/admin/v1/stores/{code}/lifecycle-events", tag: "生命周期与状态机（LIF）", auth: "internal", summary: "追加事件/备注" },
  initiateStoreLogicDelete: { id: "initiateStoreLogicDelete", method: "post", path: "/api/admin/v1/stores/{code}/logic-delete", tag: "门店档案（STORE）", auth: "internal", summary: "门店逻辑删除发起" },
  getStoreStatusOptions: { id: "getStoreStatusOptions", method: "get", path: "/api/admin/v1/stores/{code}/status-options", tag: "生命周期与状态机（LIF）", auth: "internal", summary: "合法流转选项（前端下拉数据源）" },
  createStoreStatusTransition: { id: "createStoreStatusTransition", method: "post", path: "/api/admin/v1/stores/{code}/status-transitions", tag: "生命周期与状态机（LIF）", auth: "internal", summary: "门店状态流转" },
  getStoreTags: { id: "getStoreTags", method: "get", path: "/api/admin/v1/stores/{code}/tags", tag: "生命周期与状态机（LIF）", auth: "internal", summary: "门店合规异常标记" },
  getStoreTimeline: { id: "getStoreTimeline", method: "get", path: "/api/admin/v1/stores/{code}/timeline", tag: "审计（AUD）", auth: "internal", summary: "门店变更历史时间轴" },
  checkStoreDuplicate: { id: "checkStoreDuplicate", method: "post", path: "/api/admin/v1/stores/duplicate-check", tag: "门店档案（STORE）", auth: "internal", summary: "门店查重预检" },
  createDisputeViaOpenApi: { id: "createDisputeViaOpenApi", method: "post", path: "/open-api/v1/disputes", tag: "对账与差异反馈（REC）", auth: "hmac", summary: "差异反馈单提交（下游 API 入口）" },
  openPullEvents: { id: "openPullEvents", method: "get", path: "/open-api/v1/events", tag: "主数据分发-开放查询（open-api）", auth: "hmac", summary: "事件补偿拉取（≥30 天窗，open-api）" },
  submitReconReport: { id: "submitReconReport", method: "post", path: "/open-api/v1/recon/reports", tag: "对账与差异反馈（REC）", auth: "hmac", summary: "对账上报 API（下游推送）" },
  uploadReconSnapshotFile: { id: "uploadReconSnapshotFile", method: "post", path: "/open-api/v1/recon/snapshot-file", tag: "对账与差异反馈（REC）", auth: "hmac", summary: "对账文件模式上报（multipart）" },
  openListSnapshots: { id: "openListSnapshots", method: "get", path: "/open-api/v1/snapshots", tag: "主数据分发-开放查询（open-api）", auth: "hmac", summary: "门店批量快照（open-api）" },
  openFindStoreByExtCode: { id: "openFindStoreByExtCode", method: "get", path: "/open-api/v1/stores", tag: "主数据分发-开放查询（open-api）", auth: "hmac", summary: "按外部编码查询门店（open-api）" },
  openGetStoreByCode: { id: "openGetStoreByCode", method: "get", path: "/open-api/v1/stores/{code}", tag: "主数据分发-开放查询（open-api）", auth: "hmac", summary: "按主编码查询门店（open-api）" },
  openGetStoreSummary: { id: "openGetStoreSummary", method: "get", path: "/open-api/v1/stores/{code}/summary", tag: "主数据分发-开放查询（open-api）", auth: "hmac", summary: "证照/合同状态摘要（open-api，按需授权）" },
  openListStoreChanges: { id: "openListStoreChanges", method: "get", path: "/open-api/v1/stores/changes", tag: "主数据分发-开放查询（open-api）", auth: "hmac", summary: "门店增量查询（≤7 天窗，open-api）" },
  deliverWebhookEvent: { id: "deliverWebhookEvent", method: "post", path: "/webhooks/event-delivery", tag: "主数据分发-Webhook出站", auth: "webhook", summary: "Webhook 事件投递（出站契约占位路径）" },
}

/** 内部账号列表（GET /api/admin/v1/accounts） */
export function listAccounts(opts: { query?: ListAccountsQuery }): Promise<ListAccountsData> {
  return request<ListAccountsData>({ id: "listAccounts", query: opts.query })
}

/** 角色分配（PATCH /api/admin/v1/accounts/{id}/roles） */
export function assignAccountRoles(opts: { path: AssignAccountRolesPath; body?: AssignAccountRolesBody }): Promise<AssignAccountRolesData> {
  return request<AssignAccountRolesData>({ id: "assignAccountRoles", path: opts.path, body: opts.body })
}

/** 账号启停（PATCH /api/admin/v1/accounts/{id}/status） */
export function setAccountStatus(opts: { path: SetAccountStatusPath; body?: SetAccountStatusBody }): Promise<SetAccountStatusData> {
  return request<SetAccountStatusData>({ id: "setAccountStatus", path: opts.path, body: opts.body })
}

/** 接入应用列表（GET /api/admin/v1/api-apps） */
export function listApiApps(opts: { query?: ListApiAppsQuery }): Promise<ListApiAppsData> {
  return request<ListApiAppsData>({ id: "listApiApps", query: opts.query })
}

/** 创建接入应用（POST /api/admin/v1/api-apps） */
export function createApiApp(opts: { body?: CreateApiAppBody }): Promise<CreateApiAppData> {
  return request<CreateApiAppData>({ id: "createApiApp", body: opts.body })
}

/** 修改接入配置（PATCH /api/admin/v1/api-apps/{id}） */
export function updateApiApp(opts: { path: UpdateApiAppPath; body?: UpdateApiAppBody }): Promise<ApiApp> {
  return request<ApiApp>({ id: "updateApiApp", path: opts.path, body: opts.body })
}

/** 应用调用日志（GET /api/admin/v1/api-apps/{id}/call-logs） */
export function listApiAppCallLogs(opts: { path: ListApiAppCallLogsPath; query?: ListApiAppCallLogsQuery }): Promise<ListApiAppCallLogsData> {
  return request<ListApiAppCallLogsData>({ id: "listApiAppCallLogs", path: opts.path, query: opts.query })
}

/** 应用死信清单（GET /api/admin/v1/api-apps/{id}/dead-letters） */
export function listApiAppDeadLetters(opts: { path: ListApiAppDeadLettersPath; query?: ListApiAppDeadLettersQuery }): Promise<ListApiAppDeadLettersData> {
  return request<ListApiAppDeadLettersData>({ id: "listApiAppDeadLetters", path: opts.path, query: opts.query })
}

/** 重置接入应用凭证（POST /api/admin/v1/api-apps/{id}/reset-secret） */
export function resetApiAppSecret(opts: { path: ResetApiAppSecretPath }): Promise<ResetApiAppSecretData> {
  return request<ResetApiAppSecretData>({ id: "resetApiAppSecret", path: opts.path })
}

/** 附件上传（multipart）（POST /api/admin/v1/attachments） */
export function uploadAttachment(): Promise<AttachmentInfo> {
  return request<AttachmentInfo>({ id: "uploadAttachment" })
}

/** 附件签名下载地址（GET /api/admin/v1/attachments/{id}/download-url） */
export function getAttachmentDownloadUrl(opts: { path: GetAttachmentDownloadUrlPath }): Promise<GetAttachmentDownloadUrlData> {
  return request<GetAttachmentDownloadUrlData>({ id: "getAttachmentDownloadUrl", path: opts.path })
}

/** 字段级变更快照（GET /api/admin/v1/audit/field-snapshots） */
export function listFieldSnapshots(opts: { query?: ListFieldSnapshotsQuery }): Promise<ListFieldSnapshotsData> {
  return request<ListFieldSnapshotsData>({ id: "listFieldSnapshots", query: opts.query })
}

/** 操作日志查询（GET /api/admin/v1/audit/logs） */
export function listAuditLogs(opts: { query?: ListAuditLogsQuery }): Promise<ListAuditLogsData> {
  return request<ListAuditLogsData>({ id: "listAuditLogs", query: opts.query })
}

/** 飞书登录入口（匿名，302 跳转飞书授权页）（GET /api/admin/v1/auth/feishu/authorize） */
export function feishuAuthorize(opts: { query?: FeishuAuthorizeQuery }): Promise<Record<string, never>> {
  return request<Record<string, never>>({ id: "feishuAuthorize", query: opts.query })
}

/** 飞书授权码换登录态（匿名）（POST /api/admin/v1/auth/feishu/callback） */
export function feishuCallback(opts: { body?: FeishuCallbackBody; skipGlobalHandling?: boolean }): Promise<FeishuCallbackData> {
  return request<FeishuCallbackData>({ id: "feishuCallback", body: opts.body, skipGlobalHandling: opts.skipGlobalHandling ?? true })
}

/** 内部本地账号登录（匿名）（POST /api/admin/v1/auth/login） */
export function login(opts: { body?: LoginBody }): Promise<LoginData> {
  return request<LoginData>({ id: "login", body: opts.body })
}

/** 注销（POST /api/admin/v1/auth/logout） */
export function logout(): Promise<LogoutData> {
  return request<LogoutData>({ id: "logout" })
}

/** MFA 校验完成登录（持 login_token）（POST /api/admin/v1/auth/mfa） */
export function verifyMfa(opts: { body?: VerifyMfaBody }): Promise<VerifyMfaData> {
  return request<VerifyMfaData>({ id: "verifyMfa", body: opts.body })
}

/** 权限元数据（GET /api/admin/v1/auth/permissions） */
export function getPermissions(): Promise<GetPermissionsData> {
  return request<GetPermissionsData>({ id: "getPermissions" })
}

/** SSO 回调（匿名，IdP 回跳）（GET /api/admin/v1/auth/sso/callback） */
export function ssoCallback(opts: { query?: SsoCallbackQuery }): Promise<SsoCallbackData> {
  return request<SsoCallbackData>({ id: "ssoCallback", query: opts.query })
}

/** SSO 登录入口（匿名，302 跳转集团 IdP）（GET /api/admin/v1/auth/sso/login） */
export function ssoLogin(opts: { query?: SsoLoginQuery }): Promise<Record<string, never>> {
  return request<Record<string, never>>({ id: "ssoLogin", query: opts.query })
}

/** 审批工作台列表（GET /api/admin/v1/change-requests） */
export function listChangeRequests(opts: { query?: ListChangeRequestsQuery }): Promise<ListChangeRequestsData> {
  return request<ListChangeRequestsData>({ id: "listChangeRequests", query: opts.query })
}

/** 提交变更单（POST /api/admin/v1/change-requests） */
export function submitChangeRequest(opts: { body?: SubmitChangeRequestBody }): Promise<SubmitChangeRequestData> {
  return request<SubmitChangeRequestData>({ id: "submitChangeRequest", body: opts.body })
}

/** 变更单详情（GET /api/admin/v1/change-requests/{id}） */
export function getChangeRequestDetail(opts: { path: GetChangeRequestDetailPath }): Promise<ChangeRequestDetail> {
  return request<ChangeRequestDetail>({ id: "getChangeRequestDetail", path: opts.path })
}

/** 审批通过（POST /api/admin/v1/change-requests/{id}/approve） */
export function approveChangeRequest(opts: { path: ApproveChangeRequestPath; body?: ApproveChangeRequestBody }): Promise<ApproveChangeRequestData> {
  return request<ApproveChangeRequestData>({ id: "approveChangeRequest", path: opts.path, body: opts.body })
}

/** 委托/改派（POST /api/admin/v1/change-requests/{id}/delegate） */
export function delegateChangeRequest(opts: { path: DelegateChangeRequestPath; body?: DelegateChangeRequestBody }): Promise<DelegateChangeRequestData> {
  return request<DelegateChangeRequestData>({ id: "delegateChangeRequest", path: opts.path, body: opts.body })
}

/** 驳回（POST /api/admin/v1/change-requests/{id}/reject） */
export function rejectChangeRequest(opts: { path: RejectChangeRequestPath; body?: RejectChangeRequestBody }): Promise<RejectChangeRequestData> {
  return request<RejectChangeRequestData>({ id: "rejectChangeRequest", path: opts.path, body: opts.body })
}

/** 撤回变更单（POST /api/admin/v1/change-requests/{id}/withdraw） */
export function withdrawChangeRequest(opts: { path: WithdrawChangeRequestPath }): Promise<WithdrawChangeRequestData> {
  return request<WithdrawChangeRequestData>({ id: "withdrawChangeRequest", path: opts.path })
}

/** 列配置读取（GET /api/admin/v1/column-config） */
export function getColumnConfig(opts: { query?: GetColumnConfigQuery }): Promise<GetColumnConfigData> {
  return request<GetColumnConfigData>({ id: "getColumnConfig", query: opts.query })
}

/** 列配置保存（PUT /api/admin/v1/column-config） */
export function saveColumnConfig(opts: { body?: SaveColumnConfigBody }): Promise<SaveColumnConfigData> {
  return request<SaveColumnConfigData>({ id: "saveColumnConfig", body: opts.body })
}

/** 合同检索（GET /api/admin/v1/contracts） */
export function listContracts(opts: { query?: ListContractsQuery }): Promise<ListContractsData> {
  return request<ListContractsData>({ id: "listContracts", query: opts.query })
}

/** 合同详情（GET /api/admin/v1/contracts/{id}） */
export function getContractDetail(opts: { path: GetContractDetailPath }): Promise<ContractRecord> {
  return request<ContractRecord>({ id: "getContractDetail", path: opts.path })
}

/** 按年度租金查询（GET /api/admin/v1/contracts/{id}/rent-schedule） */
export function getRentSchedule(opts: { path: GetRentSchedulePath; query?: GetRentScheduleQuery }): Promise<GetRentScheduleData> {
  return request<GetRentScheduleData>({ id: "getRentSchedule", path: opts.path, query: opts.query })
}

/** 合同临期清单（180/90/30 天）（GET /api/admin/v1/contracts/expiring） */
export function listExpiringContracts(opts: { query?: ListExpiringContractsQuery }): Promise<ListExpiringContractsData> {
  return request<ListExpiringContractsData>({ id: "listExpiringContracts", query: opts.query })
}

/** 工作台汇总（GET /api/admin/v1/dashboard/summary） */
export function getDashboardSummary(): Promise<DashboardSummary> {
  return request<DashboardSummary>({ id: "getDashboardSummary" })
}

/** 字典项列表（GET /api/admin/v1/dicts/{type}/items） */
export function listDictItems(opts: { path: ListDictItemsPath; query?: ListDictItemsQuery }): Promise<unknown> {
  return request<unknown>({ id: "listDictItems", path: opts.path, query: opts.query })
}

/** 新增字典项（POST /api/admin/v1/dicts/{type}/items） */
export function createDictItem(opts: { path: CreateDictItemPath; body?: CreateDictItemBody }): Promise<DictItem> {
  return request<DictItem>({ id: "createDictItem", path: opts.path, body: opts.body })
}

/** 修改/停用字典项（PATCH /api/admin/v1/dicts/{type}/items/{id}） */
export function updateDictItem(opts: { path: UpdateDictItemPath; body?: UpdateDictItemBody }): Promise<DictItem> {
  return request<DictItem>({ id: "updateDictItem", path: opts.path, body: opts.body })
}

/** 差异单列表（GET /api/admin/v1/disputes） */
export function listDisputes(opts: { query?: ListDisputesQuery }): Promise<ListDisputesData> {
  return request<ListDisputesData>({ id: "listDisputes", query: opts.query })
}

/** 差异反馈单提交（admin 双入口之一）（POST /api/admin/v1/disputes） */
export function createDispute(opts: { body?: CreateDisputeBody }): Promise<CreateDisputeData> {
  return request<CreateDisputeData>({ id: "createDispute", body: opts.body })
}

/** 差异单详情（GET /api/admin/v1/disputes/{id}） */
export function getDisputeDetail(opts: { path: GetDisputeDetailPath }): Promise<DisputeDetail> {
  return request<DisputeDetail>({ id: "getDisputeDetail", path: opts.path })
}

/** 差异单核实与闭环（POST /api/admin/v1/disputes/{id}/resolve） */
export function resolveDispute(opts: { path: ResolveDisputePath; body?: ResolveDisputeBody }): Promise<ResolveDisputeData> {
  return request<ResolveDisputeData>({ id: "resolveDispute", path: opts.path, body: opts.body })
}

/** 导出门店 Excel（POST /api/admin/v1/exports/stores） */
export function exportStores(opts: { body?: ExportStoresBody }): Promise<Record<string, never>> {
  return request<Record<string, never>>({ id: "exportStores", body: opts.body })
}

/** 外部账号列表（GET /api/admin/v1/ext-accounts） */
export function listExtAccounts(opts: { query?: ListExtAccountsQuery }): Promise<ListExtAccountsData> {
  return request<ListExtAccountsData>({ id: "listExtAccounts", query: opts.query })
}

/** 开通外部账号（POST /api/admin/v1/ext-accounts） */
export function createExtAccount(opts: { body?: CreateExtAccountBody }): Promise<CreateExtAccountData> {
  return request<CreateExtAccountData>({ id: "createExtAccount", body: opts.body })
}

/** 外部账号冻结/续期（PATCH /api/admin/v1/ext-accounts/{id}） */
export function updateExtAccount(opts: { path: UpdateExtAccountPath; body?: UpdateExtAccountBody }): Promise<ExtAccountListItem> {
  return request<ExtAccountListItem>({ id: "updateExtAccount", path: opts.path, body: opts.body })
}

/** 外部账号登录（匿名，加盟店短信登录）（POST /api/admin/v1/ext-auth/login） */
export function extLogin(opts: { body?: ExtLoginBody }): Promise<ExtLoginData> {
  return request<ExtLoginData>({ id: "extLogin", body: opts.body })
}

/** 外部账号短信验证码（匿名）（POST /api/admin/v1/ext-auth/sms-code） */
export function sendSmsCode(opts: { body?: SendSmsCodeBody }): Promise<SendSmsCodeData> {
  return request<SendSmsCodeData>({ id: "sendSmsCode", body: opts.body })
}

/** 删除映射（DELETE /api/admin/v1/ext-mappings/{id}） */
export function deleteExtMapping(opts: { path: DeleteExtMappingPath; query?: DeleteExtMappingQuery }): Promise<DeleteExtMappingData> {
  return request<DeleteExtMappingData>({ id: "deleteExtMapping", path: opts.path, query: opts.query })
}

/** 修改映射（PATCH /api/admin/v1/ext-mappings/{id}） */
export function updateExtMapping(opts: { path: UpdateExtMappingPath; body?: UpdateExtMappingBody }): Promise<ExtMapping> {
  return request<ExtMapping>({ id: "updateExtMapping", path: opts.path, body: opts.body })
}

/** 手动触发 HR 同步（POST /api/admin/v1/hr/sync） */
export function triggerHrSync(): Promise<TriggerHrSyncData> {
  return request<TriggerHrSyncData>({ id: "triggerHrSync" })
}

/** HR 同步冲突清单（GET /api/admin/v1/hr/sync-conflicts） */
export function listHrSyncConflicts(opts: { query?: ListHrSyncConflictsQuery }): Promise<ListHrSyncConflictsData> {
  return request<ListHrSyncConflictsData>({ id: "listHrSyncConflicts", query: opts.query })
}

/** 上传＋预校验（multipart，两段式第一步）（POST /api/admin/v1/import/batches） */
export function uploadImportBatch(): Promise<ImportBatchResult> {
  return request<ImportBatchResult>({ id: "uploadImportBatch" })
}

/** 校验结果查询（轮询）（GET /api/admin/v1/import/batches/{id}） */
export function getImportBatch(opts: { path: GetImportBatchPath }): Promise<ImportBatchResult> {
  return request<ImportBatchResult>({ id: "getImportBatch", path: opts.path })
}

/** 确认入库（两段式第二步）（POST /api/admin/v1/import/batches/{id}/confirm） */
export function confirmImportBatch(opts: { path: ConfirmImportBatchPath; body?: ConfirmImportBatchBody }): Promise<ConfirmImportBatchData> {
  return request<ConfirmImportBatchData>({ id: "confirmImportBatch", path: opts.path, body: opts.body })
}

/** 错误清单下载（GET /api/admin/v1/import/batches/{id}/error-report） */
export function downloadImportErrorReport(opts: { path: DownloadImportErrorReportPath }): Promise<Record<string, never>> {
  return request<Record<string, never>>({ id: "downloadImportErrorReport", path: opts.path })
}

/** 导入模板下载（GET /api/admin/v1/import/template） */
export function downloadImportTemplate(): Promise<Record<string, never>> {
  return request<Record<string, never>>({ id: "downloadImportTemplate" })
}

/** 证照临期清单（90 天窗）（GET /api/admin/v1/licenses/expiring） */
export function listExpiringLicenses(opts: { query?: ListExpiringLicensesQuery }): Promise<ListExpiringLicensesData> {
  return request<ListExpiringLicensesData>({ id: "listExpiringLicenses", query: opts.query })
}

/** 人工裁决清单（GET /api/admin/v1/migration/adjudications） */
export function listMigrationAdjudications(opts: { query?: ListMigrationAdjudicationsQuery }): Promise<ListMigrationAdjudicationsData> {
  return request<ListMigrationAdjudicationsData>({ id: "listMigrationAdjudications", query: opts.query })
}

/** 裁决提交（POST /api/admin/v1/migration/adjudications/{id}） */
export function submitAdjudication(opts: { path: SubmitAdjudicationPath; body?: SubmitAdjudicationBody }): Promise<SubmitAdjudicationData> {
  return request<SubmitAdjudicationData>({ id: "submitAdjudication", path: opts.path, body: opts.body })
}

/** 迁移批次列表（GET /api/admin/v1/migration/batches） */
export function listMigrationBatches(opts: { query?: ListMigrationBatchesQuery }): Promise<ListMigrationBatchesData> {
  return request<ListMigrationBatchesData>({ id: "listMigrationBatches", query: opts.query })
}

/** 创建迁移批次（multipart）（POST /api/admin/v1/migration/batches） */
export function createMigrationBatch(): Promise<CreateMigrationBatchData> {
  return request<CreateMigrationBatchData>({ id: "createMigrationBatch" })
}

/** 迁移批次详情（GET /api/admin/v1/migration/batches/{id}） */
export function getMigrationBatchDetail(opts: { path: GetMigrationBatchDetailPath }): Promise<MigrationBatchDetail> {
  return request<MigrationBatchDetail>({ id: "getMigrationBatchDetail", path: opts.path })
}

/** 批次整体生效（POST /api/admin/v1/migration/batches/{id}/confirm） */
export function confirmMigrationBatch(opts: { path: ConfirmMigrationBatchPath }): Promise<ConfirmMigrationBatchData> {
  return request<ConfirmMigrationBatchData>({ id: "confirmMigrationBatch", path: opts.path })
}

/** 批次回滚（POST /api/admin/v1/migration/batches/{id}/rollback） */
export function rollbackMigrationBatch(opts: { path: RollbackMigrationBatchPath; body?: RollbackMigrationBatchBody }): Promise<RollbackMigrationBatchData> {
  return request<RollbackMigrationBatchData>({ id: "rollbackMigrationBatch", path: opts.path, body: opts.body })
}

/** 批次双签（POST /api/admin/v1/migration/batches/{id}/sign-off） */
export function signOffMigrationBatch(opts: { path: SignOffMigrationBatchPath; body?: SignOffMigrationBatchBody }): Promise<SignOffMigrationBatchData> {
  return request<SignOffMigrationBatchData>({ id: "signOffMigrationBatch", path: opts.path, body: opts.body })
}

/** 正式切换（POST /api/admin/v1/migration/batches/{id}/switch） */
export function switchMigrationBatch(opts: { path: SwitchMigrationBatchPath }): Promise<SwitchMigrationBatchData> {
  return request<SwitchMigrationBatchData>({ id: "switchMigrationBatch", path: opts.path })
}

/** 迁移映射模板下载（GET /api/admin/v1/migration/mapping-template） */
export function downloadMigrationMappingTemplate(): Promise<Record<string, never>> {
  return request<Record<string, never>>({ id: "downloadMigrationMappingTemplate" })
}

/** 迁移对账结果查询（GET /api/admin/v1/migration/reconcile） */
export function getMigrationReconcileResult(opts: { query?: GetMigrationReconcileResultQuery }): Promise<MigrationReconcileResult> {
  return request<MigrationReconcileResult>({ id: "getMigrationReconcileResult", query: opts.query })
}

/** 迁移对账（触发重算）（POST /api/admin/v1/migration/reconcile） */
export function reconcileMigration(opts: { body?: ReconcileMigrationBody }): Promise<MigrationReconcileResult> {
  return request<MigrationReconcileResult>({ id: "reconcileMigration", body: opts.body })
}

/** 通知列表（GET /api/admin/v1/notifications） */
export function listNotifications(opts: { query?: ListNotificationsQuery }): Promise<ListNotificationsData> {
  return request<ListNotificationsData>({ id: "listNotifications", query: opts.query })
}

/** 标记通知已读（POST /api/admin/v1/notifications/{id}/read） */
export function markNotificationRead(opts: { path: MarkNotificationReadPath }): Promise<MarkNotificationReadData> {
  return request<MarkNotificationReadData>({ id: "markNotificationRead", path: opts.path })
}

/** 组织树查询（GET /api/admin/v1/orgs） */
export function listOrgs(opts: { query?: ListOrgsQuery }): Promise<unknown> {
  return request<unknown>({ id: "listOrgs", query: opts.query })
}

/** 创建组织节点（POST /api/admin/v1/orgs） */
export function createOrg(opts: { body?: CreateOrgBody }): Promise<CreateOrgData> {
  return request<CreateOrgData>({ id: "createOrg", body: opts.body })
}

/** 删除组织节点（DELETE /api/admin/v1/orgs/{id}） */
export function deleteOrg(opts: { path: DeleteOrgPath }): Promise<DeleteOrgData> {
  return request<DeleteOrgData>({ id: "deleteOrg", path: opts.path })
}

/** 修改组织节点（PATCH /api/admin/v1/orgs/{id}） */
export function updateOrg(opts: { path: UpdateOrgPath; body?: UpdateOrgBody }): Promise<UpdateOrgData> {
  return request<UpdateOrgData>({ id: "updateOrg", path: opts.path, body: opts.body })
}

/** 门店划转（POST /api/admin/v1/orgs/transfer-store） */
export function transferStore(opts: { body?: TransferStoreBody }): Promise<TransferStoreData> {
  return request<TransferStoreData>({ id: "transferStore", body: opts.body })
}

/** 数据质量报表（GET /api/admin/v1/quality/report） */
export function getQualityReport(): Promise<QualityReport> {
  return request<QualityReport>({ id: "getQualityReport" })
}

/** 差异清单（GET /api/admin/v1/recon/diffs） */
export function listReconDiffs(opts: { query?: ListReconDiffsQuery }): Promise<ListReconDiffsData> {
  return request<ListReconDiffsData>({ id: "listReconDiffs", query: opts.query })
}

/** 触发对账任务（POST /api/admin/v1/recon/jobs） */
export function triggerReconJob(opts: { body?: TriggerReconJobBody }): Promise<TriggerReconJobData> {
  return request<TriggerReconJobData>({ id: "triggerReconJob", body: opts.body })
}

/** 对账报表（GET /api/admin/v1/recon/summary） */
export function getReconSummary(opts: { query?: GetReconSummaryQuery }): Promise<ReconSummary> {
  return request<ReconSummary>({ id: "getReconSummary", query: opts.query })
}

/** 角色列表（GET /api/admin/v1/roles） */
export function listRoles(opts: { query?: ListRolesQuery }): Promise<ListRolesData> {
  return request<ListRolesData>({ id: "listRoles", query: opts.query })
}

/** 新建角色（POST /api/admin/v1/roles） */
export function createRole(opts: { body?: CreateRoleBody }): Promise<RoleListItem> {
  return request<RoleListItem>({ id: "createRole", body: opts.body })
}

/** 修改角色（PATCH /api/admin/v1/roles/{id}） */
export function updateRole(opts: { path: UpdateRolePath; body?: UpdateRoleBody }): Promise<RoleListItem> {
  return request<RoleListItem>({ id: "updateRole", path: opts.path, body: opts.body })
}

/** 全局搜索（GET /api/admin/v1/search） */
export function globalSearch(opts: { query?: GlobalSearchQuery }): Promise<SearchResults> {
  return request<SearchResults>({ id: "globalSearch", query: opts.query })
}

/** 门店多条件检索（GET /api/admin/v1/stores） */
export function listStores(opts: { query?: ListStoresQuery }): Promise<ListStoresData> {
  return request<ListStoresData>({ id: "listStores", query: opts.query })
}

/** 门店建档 / 存草稿（POST /api/admin/v1/stores） */
export function createStore(opts: { body?: CreateStoreBody }): Promise<CreateStoreData> {
  return request<CreateStoreData>({ id: "createStore", body: opts.body })
}

/** 门店详情（GET /api/admin/v1/stores/{code}） */
export function getStoreDetail(opts: { path: GetStoreDetailPath }): Promise<StoreDetail> {
  return request<StoreDetail>({ id: "getStoreDetail", path: opts.path })
}

/** 门店非关键字段直改（PATCH /api/admin/v1/stores/{code}） */
export function updateStore(opts: { path: UpdateStorePath; body?: UpdateStoreBody }): Promise<UpdateStoreData> {
  return request<UpdateStoreData>({ id: "updateStore", path: opts.path, body: opts.body })
}

/** 门店合同列表（GET /api/admin/v1/stores/{code}/contracts） */
export function listStoreContracts(opts: { path: ListStoreContractsPath; query?: ListStoreContractsQuery }): Promise<ListStoreContractsData> {
  return request<ListStoreContractsData>({ id: "listStoreContracts", path: opts.path, query: opts.query })
}

/** 新增合同（POST /api/admin/v1/stores/{code}/contracts） */
export function createContract(opts: { path: CreateContractPath; body?: CreateContractBody }): Promise<ContractRecord> {
  return request<ContractRecord>({ id: "createContract", path: opts.path, body: opts.body })
}

/** 门店映射列表（GET /api/admin/v1/stores/{code}/ext-mappings） */
export function listStoreExtMappings(opts: { path: ListStoreExtMappingsPath }): Promise<unknown> {
  return request<unknown>({ id: "listStoreExtMappings", path: opts.path })
}

/** 新增映射（POST /api/admin/v1/stores/{code}/ext-mappings） */
export function createStoreExtMapping(opts: { path: CreateStoreExtMappingPath; body?: CreateStoreExtMappingBody }): Promise<ExtMapping> {
  return request<ExtMapping>({ id: "createStoreExtMapping", path: opts.path, body: opts.body })
}

/** 门店证照列表（GET /api/admin/v1/stores/{code}/licenses） */
export function listStoreLicenses(opts: { path: ListStoreLicensesPath; query?: ListStoreLicensesQuery }): Promise<ListStoreLicensesData> {
  return request<ListStoreLicensesData>({ id: "listStoreLicenses", path: opts.path, query: opts.query })
}

/** 登记证照（新增直接生效）（POST /api/admin/v1/stores/{code}/licenses） */
export function createLicense(opts: { path: CreateLicensePath; body?: CreateLicenseBody }): Promise<LicenseRecord> {
  return request<LicenseRecord>({ id: "createLicense", path: opts.path, body: opts.body })
}

/** 证照信息更正（PATCH /api/admin/v1/stores/{code}/licenses/{id}） */
export function updateLicense(opts: { path: UpdateLicensePath; body?: UpdateLicenseBody }): Promise<LicenseRecord> {
  return request<LicenseRecord>({ id: "updateLicense", path: opts.path, body: opts.body })
}

/** 证照作废发起（POST /api/admin/v1/stores/{code}/licenses/{id}/revoke） */
export function initiateLicenseRevoke(opts: { path: InitiateLicenseRevokePath; body?: InitiateLicenseRevokeBody }): Promise<InitiateLicenseRevokeData> {
  return request<InitiateLicenseRevokeData>({ id: "initiateLicenseRevoke", path: opts.path, body: opts.body })
}

/** 发起换证变更单（POST /api/admin/v1/stores/{code}/licenses/renewal） */
export function initiateLicenseRenewal(opts: { path: InitiateLicenseRenewalPath; body?: InitiateLicenseRenewalBody }): Promise<InitiateLicenseRenewalData> {
  return request<InitiateLicenseRenewalData>({ id: "initiateLicenseRenewal", path: opts.path, body: opts.body })
}

/** 生命周期时间轴（GET /api/admin/v1/stores/{code}/lifecycle-events） */
export function listLifecycleEvents(opts: { path: ListLifecycleEventsPath; query?: ListLifecycleEventsQuery }): Promise<ListLifecycleEventsData> {
  return request<ListLifecycleEventsData>({ id: "listLifecycleEvents", path: opts.path, query: opts.query })
}

/** 追加事件/备注（POST /api/admin/v1/stores/{code}/lifecycle-events） */
export function createLifecycleEvent(opts: { path: CreateLifecycleEventPath; body?: CreateLifecycleEventBody }): Promise<LifecycleEvent> {
  return request<LifecycleEvent>({ id: "createLifecycleEvent", path: opts.path, body: opts.body })
}

/** 门店逻辑删除发起（POST /api/admin/v1/stores/{code}/logic-delete） */
export function initiateStoreLogicDelete(opts: { path: InitiateStoreLogicDeletePath; body?: InitiateStoreLogicDeleteBody }): Promise<InitiateStoreLogicDeleteData> {
  return request<InitiateStoreLogicDeleteData>({ id: "initiateStoreLogicDelete", path: opts.path, body: opts.body })
}

/** 合法流转选项（前端下拉数据源）（GET /api/admin/v1/stores/{code}/status-options） */
export function getStoreStatusOptions(opts: { path: GetStoreStatusOptionsPath }): Promise<GetStoreStatusOptionsData> {
  return request<GetStoreStatusOptionsData>({ id: "getStoreStatusOptions", path: opts.path })
}

/** 门店状态流转（POST /api/admin/v1/stores/{code}/status-transitions） */
export function createStoreStatusTransition(opts: { path: CreateStoreStatusTransitionPath; body?: CreateStoreStatusTransitionBody }): Promise<CreateStoreStatusTransitionData> {
  return request<CreateStoreStatusTransitionData>({ id: "createStoreStatusTransition", path: opts.path, body: opts.body })
}

/** 门店合规异常标记（GET /api/admin/v1/stores/{code}/tags） */
export function getStoreTags(opts: { path: GetStoreTagsPath }): Promise<GetStoreTagsData> {
  return request<GetStoreTagsData>({ id: "getStoreTags", path: opts.path })
}

/** 门店变更历史时间轴（GET /api/admin/v1/stores/{code}/timeline） */
export function getStoreTimeline(opts: { path: GetStoreTimelinePath; query?: GetStoreTimelineQuery }): Promise<GetStoreTimelineData> {
  return request<GetStoreTimelineData>({ id: "getStoreTimeline", path: opts.path, query: opts.query })
}

/** 门店查重预检（POST /api/admin/v1/stores/duplicate-check） */
export function checkStoreDuplicate(opts: { body?: CheckStoreDuplicateBody }): Promise<CheckStoreDuplicateData> {
  return request<CheckStoreDuplicateData>({ id: "checkStoreDuplicate", body: opts.body })
}

/** 差异反馈单提交（下游 API 入口）（POST /open-api/v1/disputes） */
export function createDisputeViaOpenApi(opts: { body?: CreateDisputeViaOpenApiBody }): Promise<CreateDisputeViaOpenApiData> {
  return request<CreateDisputeViaOpenApiData>({ id: "createDisputeViaOpenApi", body: opts.body })
}

/** 事件补偿拉取（≥30 天窗，open-api）（GET /open-api/v1/events） */
export function openPullEvents(opts: { query?: OpenPullEventsQuery }): Promise<OpenPullEventsData> {
  return request<OpenPullEventsData>({ id: "openPullEvents", query: opts.query })
}

/** 对账上报 API（下游推送）（POST /open-api/v1/recon/reports） */
export function submitReconReport(opts: { body?: SubmitReconReportBody }): Promise<ReconReportResult> {
  return request<ReconReportResult>({ id: "submitReconReport", body: opts.body })
}

/** 对账文件模式上报（multipart）（POST /open-api/v1/recon/snapshot-file） */
export function uploadReconSnapshotFile(): Promise<ReconReportResult> {
  return request<ReconReportResult>({ id: "uploadReconSnapshotFile" })
}

/** 门店批量快照（open-api）（GET /open-api/v1/snapshots） */
export function openListSnapshots(opts: { query?: OpenListSnapshotsQuery }): Promise<OpenListSnapshotsData> {
  return request<OpenListSnapshotsData>({ id: "openListSnapshots", query: opts.query })
}

/** 按外部编码查询门店（open-api）（GET /open-api/v1/stores） */
export function openFindStoreByExtCode(opts: { query?: OpenFindStoreByExtCodeQuery }): Promise<OpenFindStoreByExtCodeData> {
  return request<OpenFindStoreByExtCodeData>({ id: "openFindStoreByExtCode", query: opts.query })
}

/** 按主编码查询门店（open-api）（GET /open-api/v1/stores/{code}） */
export function openGetStoreByCode(opts: { path: OpenGetStoreByCodePath }): Promise<OpenStoreProfile> {
  return request<OpenStoreProfile>({ id: "openGetStoreByCode", path: opts.path })
}

/** 证照/合同状态摘要（open-api，按需授权）（GET /open-api/v1/stores/{code}/summary） */
export function openGetStoreSummary(opts: { path: OpenGetStoreSummaryPath }): Promise<OpenGetStoreSummaryData> {
  return request<OpenGetStoreSummaryData>({ id: "openGetStoreSummary", path: opts.path })
}

/** 门店增量查询（≤7 天窗，open-api）（GET /open-api/v1/stores/changes） */
export function openListStoreChanges(opts: { query?: OpenListStoreChangesQuery }): Promise<StoreChangePage> {
  return request<StoreChangePage>({ id: "openListStoreChanges", query: opts.query })
}

/** Webhook 事件投递（出站契约占位路径）（POST /webhooks/event-delivery） */
export function deliverWebhookEvent(opts: { body?: DeliverWebhookEventBody }): Promise<Record<string, never>> {
  return request<Record<string, never>>({ id: "deliverWebhookEvent", body: opts.body })
}

