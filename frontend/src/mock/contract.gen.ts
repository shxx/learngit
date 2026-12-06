/* eslint-disable */
/**
 * 本文件由 scripts/generate-api.mjs 生成，禁止手工修改。
 * Mock 引擎（src/mock/*）按端点描述符 + mockSchemas 合成契约响应；schema 内 $ref 字符串运行时解析。
 */
export type SchemaNode = Record<string, unknown>

export interface MockDataShape {
  kind: 'empty' | 'plain' | 'list'
  schema?: SchemaNode
  item?: SchemaNode
  extras?: Record<string, SchemaNode>
}

export interface MockEndpointDef {
  id: string
  method: string
  path: string
  auth: 'none' | 'internal' | 'external' | 'any' | 'hmac' | 'webhook'
  tag: string
  data: MockDataShape
}

export const mockSchemas: Record<string, SchemaNode> = {
  "Envelope": {
    "type": "object",
    "description": "全接口统一响应信封",
    "required": [
      "code",
      "message",
      "trace_id"
    ],
    "properties": {
      "code": {
        "type": "integer",
        "description": "0=成功；业务错误码 5 位、前 3 位＝HTTP 状态（详见 responses.Error 说明）"
      },
      "message": {
        "type": "string",
        "description": "提示文案（PRD 已给文案引用原文，其余为建议文案 [评审定稿]）"
      },
      "data": {
        "nullable": true,
        "description": "业务数据；40001 附 field_errors，40902 附 occupied_store_code，40906 附 allowed_targets，40907 附 missing_items，40913 附 failed_conditions，40917 附 similar_stores"
      },
      "trace_id": {
        "type": "string",
        "description": "链路追踪 ID"
      }
    }
  },
  "PaginatedList": {
    "type": "object",
    "description": "列表接口 data 基础结构 {list, total, page, size}；page 从 1 起，size 1~200 默认 20",
    "required": [
      "list",
      "total",
      "page",
      "size"
    ],
    "properties": {
      "list": {
        "type": "array",
        "items": {}
      },
      "total": {
        "type": "integer",
        "description": "总条数"
      },
      "page": {
        "type": "integer",
        "description": "当前页码"
      },
      "size": {
        "type": "integer",
        "description": "每页条数"
      }
    }
  },
  "UserInfo": {
    "type": "object",
    "description": "用户基础信息 {id, name, roles[]}",
    "properties": {
      "id": {
        "type": "string",
        "description": "用户 ID"
      },
      "name": {
        "type": "string",
        "description": "姓名"
      },
      "roles": {
        "type": "array",
        "description": "角色编码",
        "items": {
          "type": "string"
        }
      }
    }
  },
  "Operator": {
    "type": "object",
    "description": "操作人 {user_id, name}",
    "properties": {
      "user_id": {
        "type": "string",
        "description": "用户 ID"
      },
      "name": {
        "type": "string",
        "description": "姓名"
      }
    }
  },
  "DataScope": {
    "type": "object",
    "description": "数据范围 {type, org_ids[]}",
    "properties": {
      "type": {
        "type": "string",
        "enum": [
          "ALL",
          "REGION",
          "CITY",
          "STORE"
        ],
        "description": "范围类型"
      },
      "org_ids": {
        "type": "array",
        "description": "授权组织节点（REGION/CITY 时）",
        "items": {
          "type": "string"
        }
      }
    }
  },
  "OpenDataScope": {
    "type": "object",
    "description": "open-api 应用数据范围 {brands[], cities[], statuses[]}",
    "properties": {
      "brands": {
        "type": "array",
        "description": "品牌范围；缺省全量",
        "items": {
          "type": "string"
        }
      },
      "cities": {
        "type": "array",
        "description": "城市范围",
        "items": {
          "type": "string"
        }
      },
      "statuses": {
        "type": "array",
        "description": "门店状态范围",
        "items": {
          "$ref": "#/components/schemas/StoreStatus"
        }
      }
    }
  },
  "StoreStatus": {
    "type": "string",
    "description": "门店状态 8 枚举：PREPARING 筹建中 / PENDING_OPEN 待开业 / OPEN 营业中 / RENOVATING 改造中 / SUSPENDED 暂停营业 / CLOSING 闭店中 / CLOSED 已关闭 / TERMINATED 已终止",
    "enum": [
      "PREPARING",
      "PENDING_OPEN",
      "OPEN",
      "RENOVATING",
      "SUSPENDED",
      "CLOSING",
      "CLOSED",
      "TERMINATED"
    ]
  },
  "BusinessMode": {
    "type": "string",
    "description": "经营模式：DIRECT 直营 / FRANCHISE 加盟 / MANAGED 管理输出",
    "enum": [
      "DIRECT",
      "FRANCHISE",
      "MANAGED"
    ]
  },
  "LicenseStatusEnum": {
    "type": "string",
    "description": "证照状态（系统自动计算，不可人工修改）：VALID / EXPIRING / EXPIRED / RENEWING / REVOKED",
    "enum": [
      "VALID",
      "EXPIRING",
      "EXPIRED",
      "RENEWING",
      "REVOKED"
    ]
  },
  "ValidityMode": {
    "type": "string",
    "description": "有效期模式：FIXED 固定期限 / PERMANENT 长期有效 / ANNUAL 年检类",
    "enum": [
      "FIXED",
      "PERMANENT",
      "ANNUAL"
    ]
  },
  "ContractType": {
    "type": "string",
    "description": "合同类型：LEASE 租赁 / FRANCHISE 加盟 / MANAGE 管理输出 / OTHER 其他 [待确认是否含物业]；[字典 contract_type]",
    "enum": [
      "LEASE",
      "FRANCHISE",
      "MANAGE",
      "OTHER"
    ]
  },
  "ChangeRequestStatus": {
    "type": "string",
    "description": "变更单状态：PENDING / APPROVED / REJECTED / WITHDRAWN / CONFLICT / CANCELLED",
    "enum": [
      "PENDING",
      "APPROVED",
      "REJECTED",
      "WITHDRAWN",
      "CONFLICT",
      "CANCELLED"
    ]
  },
  "FieldSet": {
    "type": "string",
    "description": "字段集：BASIC / LICENSE / CONTRACT / STATUS",
    "enum": [
      "BASIC",
      "LICENSE",
      "CONTRACT",
      "STATUS"
    ]
  },
  "DisputeStatus": {
    "type": "string",
    "description": "差异单状态：PENDING / CORRECTING / NOTIFIED / CLOSED",
    "enum": [
      "PENDING",
      "CORRECTING",
      "NOTIFIED",
      "CLOSED"
    ]
  },
  "ReconMode": {
    "type": "string",
    "description": "对账模式：DAILY_INCREMENT 每日增量 / WEEKLY_FULL 每周全量",
    "enum": [
      "DAILY_INCREMENT",
      "WEEKLY_FULL"
    ]
  },
  "BatchStatusEnum": {
    "type": "string",
    "description": "迁移批次状态 8 枚举：VALIDATING 预校验中 / VALIDATED 校验通过 / SIGNED 已双签 / IMPORTED 已生效（并行期）/ PARALLEL 并行中 / SWITCHED 已切换 / ROLLED_BACK 已回滚 / FAILED 失败",
    "enum": [
      "VALIDATING",
      "VALIDATED",
      "SIGNED",
      "IMPORTED",
      "PARALLEL",
      "SWITCHED",
      "ROLLED_BACK",
      "FAILED"
    ]
  },
  "EventTypeEnum": {
    "type": "string",
    "description": "事件类型 10 枚举",
    "enum": [
      "store.created",
      "store.updated",
      "store.status_changed",
      "license.created",
      "license.renewed",
      "license.revoked",
      "contract.created",
      "contract.updated",
      "migration.baseline",
      "migration.rollback"
    ]
  },
  "AccountListItem": {
    "type": "object",
    "description": "内部账号列表元素（1.9）",
    "properties": {
      "id": {
        "type": "string",
        "description": "账号 ID"
      },
      "account": {
        "type": "string",
        "description": "登录账号"
      },
      "name": {
        "type": "string",
        "description": "姓名"
      },
      "status": {
        "type": "string",
        "enum": [
          "ACTIVE",
          "FROZEN"
        ]
      },
      "roles": {
        "type": "array",
        "description": "角色编码",
        "items": {
          "type": "string"
        }
      },
      "org_id": {
        "type": "string",
        "description": "归属组织节点"
      },
      "source": {
        "type": "string",
        "enum": [
          "HR",
          "LOCAL"
        ],
        "description": "HR 同步 / 本地受控"
      },
      "last_login_at": {
        "type": "string",
        "format": "date-time",
        "description": "最近登录"
      }
    }
  },
  "RoleListItem": {
    "type": "object",
    "description": "角色对象（1.12/1.13/1.14 出参）",
    "properties": {
      "id": {
        "type": "string",
        "description": "角色 ID"
      },
      "name": {
        "type": "string",
        "description": "角色名称"
      },
      "data_scope_type": {
        "type": "string",
        "enum": [
          "ALL",
          "REGION",
          "CITY",
          "STORE"
        ]
      },
      "org_ids": {
        "type": "array",
        "description": "授权组织节点（REGION/CITY 时）",
        "items": {
          "type": "string"
        }
      },
      "function_permissions": {
        "type": "array",
        "description": "功能权限码（查看/编辑/审批/导出/字典/删除等）",
        "items": {
          "type": "string"
        }
      },
      "field_permissions": {
        "type": "object",
        "description": "字段级授权 {字段名: FULL/MASKED/HIDDEN}",
        "additionalProperties": {
          "type": "string",
          "enum": [
            "FULL",
            "MASKED",
            "HIDDEN"
          ]
        }
      }
    }
  },
  "ExtAccountListItem": {
    "type": "object",
    "description": "外部账号对象（1.15/1.17 出参）",
    "properties": {
      "id": {
        "type": "string",
        "description": "外部账号 ID"
      },
      "account": {
        "type": "string",
        "description": "登录账号"
      },
      "name": {
        "type": "string",
        "description": "姓名"
      },
      "mobile": {
        "type": "string",
        "description": "🔒手机号（脱敏，未授权 \"***\"）"
      },
      "store_code": {
        "type": "string",
        "description": "绑定门店"
      },
      "expire_at": {
        "type": "string",
        "format": "date-time",
        "description": "账号有效期"
      },
      "status": {
        "type": "string",
        "enum": [
          "ACTIVE",
          "FROZEN",
          "EXPIRED"
        ],
        "description": "到期自动冻结"
      },
      "allowed_fields": {
        "type": "array",
        "description": "最小字段集白名单",
        "items": {
          "type": "string"
        }
      }
    }
  },
  "OrgNode": {
    "type": "object",
    "description": "组织节点（2.1，同结构递归）",
    "properties": {
      "id": {
        "type": "string",
        "description": "节点 ID"
      },
      "name": {
        "type": "string",
        "description": "节点名称"
      },
      "level": {
        "type": "string",
        "enum": [
          "REGION",
          "CITY",
          "STORE"
        ],
        "description": "大区 / 城市 / 门店"
      },
      "parent_id": {
        "type": "string",
        "nullable": true,
        "description": "父节点 ID（根为 null）"
      },
      "org_path": {
        "type": "string",
        "description": "组织路径（数据范围前缀过滤依据）"
      },
      "store_code": {
        "type": "string",
        "nullable": true,
        "description": "level=STORE 时的门店主编码"
      },
      "children": {
        "type": "array",
        "description": "子节点（同结构递归）",
        "items": {
          "$ref": "#/components/schemas/OrgNode"
        }
      }
    }
  },
  "HrSyncConflictItem": {
    "type": "object",
    "description": "HR 同步冲突条目（2.6）",
    "properties": {
      "id": {
        "type": "string",
        "description": "冲突条目 ID"
      },
      "type": {
        "type": "string",
        "enum": [
          "ORG_DIFF",
          "ACCOUNT_DIFF"
        ],
        "description": "组织差异 / 账号差集"
      },
      "hr_value": {
        "type": "object",
        "description": "HR 侧值（结构随 type）"
      },
      "local_value": {
        "type": "object",
        "description": "本系统侧值"
      },
      "detected_at": {
        "type": "string",
        "format": "date-time",
        "description": "发现时间"
      },
      "status": {
        "type": "string",
        "enum": [
          "OPEN",
          "RESOLVED"
        ]
      }
    }
  },
  "DictItem": {
    "type": "object",
    "description": "字典项（3.1/3.2/3.3 出参）",
    "properties": {
      "id": {
        "type": "string",
        "description": "字典项 ID"
      },
      "type": {
        "type": "string",
        "description": "字典类型"
      },
      "code": {
        "type": "string",
        "description": "编码（类型内唯一）"
      },
      "name": {
        "type": "string",
        "description": "名称"
      },
      "sort": {
        "type": "integer",
        "description": "排序号"
      },
      "status": {
        "type": "string",
        "enum": [
          "ENABLED",
          "DISABLED"
        ]
      },
      "extra": {
        "type": "object",
        "description": "扩展属性：license_type 含 {is_core: bool, conditional: string, region: string}（地区扩展项）"
      }
    }
  },
  "ComplianceTag": {
    "type": "object",
    "description": "合规异常标记",
    "properties": {
      "code": {
        "type": "string",
        "enum": [
          "LICENSE_EXPIRED",
          "LICENSE_MISSING",
          "LICENSE_RENEWING",
          "CONTRACT_EXPIRED_NO_RENEWAL"
        ],
        "description": "标记编码"
      },
      "label": {
        "type": "string",
        "description": "中文标签"
      },
      "since": {
        "type": "string",
        "format": "date-time",
        "description": "标记产生时间（列表摘要元素可不返回）"
      }
    }
  },
  "StoreListItem": {
    "type": "object",
    "description": "门店列表元素（4.1）",
    "properties": {
      "code": {
        "type": "string",
        "description": "主编码"
      },
      "name": {
        "type": "string",
        "description": "门店名称"
      },
      "brand_code": {
        "type": "string",
        "description": "品牌 [字典]"
      },
      "business_mode": {
        "$ref": "#/components/schemas/BusinessMode"
      },
      "region_org_id": {
        "type": "string",
        "description": "归属大区节点"
      },
      "city_org_id": {
        "type": "string",
        "description": "归属城市节点"
      },
      "city_name": {
        "type": "string",
        "description": "城市名（展示冗余）"
      },
      "status": {
        "$ref": "#/components/schemas/StoreStatus"
      },
      "room_count": {
        "type": "integer",
        "description": "客房数"
      },
      "address": {
        "type": "string",
        "description": "详细地址"
      },
      "manager_name": {
        "type": "string",
        "description": "店长姓名"
      },
      "manager_phone": {
        "type": "string",
        "description": "🔒店长电话（未授权 \"***\"）"
      },
      "compliance_tags": {
        "type": "array",
        "description": "合规异常标记",
        "items": {
          "$ref": "#/components/schemas/ComplianceTag"
        }
      },
      "version": {
        "type": "integer",
        "description": "门店版本"
      },
      "updated_at": {
        "type": "string",
        "format": "date-time",
        "description": "最近更新时间"
      }
    }
  },
  "SimilarStore": {
    "type": "object",
    "description": "相似门店（4.2）",
    "properties": {
      "code": {
        "type": "string",
        "description": "门店主编码"
      },
      "name": {
        "type": "string",
        "description": "门店名称"
      },
      "address": {
        "type": "string",
        "description": "详细地址"
      },
      "brand_code": {
        "type": "string",
        "description": "品牌"
      },
      "room_count": {
        "type": "integer",
        "description": "客房数"
      },
      "similarity": {
        "type": "number",
        "description": "相似度 0~1"
      }
    }
  },
  "StatusOption": {
    "type": "object",
    "description": "合法流转选项（9.1 targets 元素；4.4 allowed_status_targets 同结构）",
    "properties": {
      "to_status": {
        "$ref": "#/components/schemas/StoreStatus"
      },
      "route": {
        "type": "string",
        "enum": [
          "DIRECT",
          "APPROVAL"
        ],
        "description": "直接流转 / 强审批"
      },
      "required_role": {
        "type": "string",
        "description": "最低操作角色（如 CITY_OPS / REGION_OPS / HQ_ADMIN）"
      },
      "preconditions_met": {
        "type": "boolean",
        "description": "前置校验当前是否满足"
      },
      "missing_items": {
        "type": "array",
        "description": "不满足时的缺失项清单（如「食品经营许可证」「生效合同」「客房数」）",
        "items": {
          "type": "string"
        }
      }
    }
  },
  "LicenseSummary": {
    "type": "object",
    "description": "证照摘要（4.4 license_summary / 15.11）",
    "properties": {
      "total": {
        "type": "integer",
        "description": "证照总数"
      },
      "expiring": {
        "type": "integer",
        "description": "临期数（90 天窗）"
      },
      "expired": {
        "type": "integer",
        "description": "已过期数"
      },
      "missing_core": {
        "type": "array",
        "description": "缺失核心证照类型名",
        "items": {
          "type": "string"
        }
      }
    }
  },
  "ContractSummary": {
    "type": "object",
    "description": "合同摘要（4.4 contract_summary / 15.11）",
    "properties": {
      "active": {
        "type": "integer",
        "description": "生效中合同数"
      },
      "expiring": {
        "type": "integer",
        "description": "临期合同数"
      }
    }
  },
  "ExtMapping": {
    "type": "object",
    "description": "外部编码映射（5.1/5.2/5.3 出参）",
    "properties": {
      "id": {
        "type": "string",
        "description": "映射 ID"
      },
      "store_code": {
        "type": "string",
        "description": "门店主编码"
      },
      "system_code": {
        "type": "string",
        "description": "外部系统 [字典 ext_system：PMS/CRS/FIN/FRANCHISE 等]"
      },
      "ext_code": {
        "type": "string",
        "description": "外部编码（同系统内全局唯一）"
      },
      "created_by": {
        "type": "string",
        "description": "创建人"
      },
      "created_at": {
        "type": "string",
        "format": "date-time",
        "description": "创建时间"
      },
      "updated_at": {
        "type": "string",
        "format": "date-time",
        "description": "更新时间"
      }
    }
  },
  "AttachmentInfo": {
    "type": "object",
    "description": "附件信息（6.1 出参）",
    "properties": {
      "id": {
        "type": "string",
        "description": "附件 ID"
      },
      "file_name": {
        "type": "string",
        "description": "文件名"
      },
      "size": {
        "type": "integer",
        "description": "字节数"
      },
      "content_type": {
        "type": "string",
        "description": "魔数识别的 MIME 类型"
      },
      "biz_type": {
        "type": "string",
        "enum": [
          "license",
          "contract",
          "change_request",
          "other"
        ],
        "description": "业务类型"
      },
      "biz_id": {
        "type": "string",
        "description": "关联单据"
      },
      "uploaded_by": {
        "type": "string",
        "description": "上传人"
      },
      "uploaded_at": {
        "type": "string",
        "format": "date-time",
        "description": "上传时间"
      }
    }
  },
  "LicenseUpsert": {
    "type": "object",
    "description": "证照登记/换证新证载荷（7.3 new_license 子字段，语义同 7.2）",
    "properties": {
      "type_code": {
        "type": "string",
        "description": "新证类型 [字典]，通常与旧证同类型"
      },
      "license_no": {
        "type": "string",
        "description": "新证编号"
      },
      "issuing_authority": {
        "type": "string",
        "description": "发证机关"
      },
      "issue_date": {
        "type": "string",
        "format": "date",
        "description": "发证日期"
      },
      "validity_mode": {
        "$ref": "#/components/schemas/ValidityMode"
      },
      "valid_from": {
        "type": "string",
        "format": "date",
        "description": "有效期起；FIXED 必填"
      },
      "valid_to": {
        "type": "string",
        "format": "date",
        "nullable": true,
        "description": "有效期止；FIXED 必填，校验同 7.2"
      },
      "next_inspection_date": {
        "type": "string",
        "format": "date",
        "nullable": true,
        "description": "下次年检日期；ANNUAL 必填"
      },
      "attachment_ids": {
        "type": "array",
        "description": "新证附件",
        "items": {
          "type": "string"
        }
      }
    }
  },
  "LicenseRecord": {
    "type": "object",
    "description": "证照记录全字段（7.1/7.2/7.5 出参；7.6 追加 store_name）",
    "properties": {
      "id": {
        "type": "string",
        "description": "证照记录 ID"
      },
      "store_code": {
        "type": "string",
        "description": "所属门店主编码"
      },
      "type_code": {
        "type": "string",
        "description": "证照类型 [字典 license_type]，含核心/条件核心属性、地区扩展项 [待确认 10.1 #4]"
      },
      "license_no": {
        "type": "string",
        "description": "证照编号"
      },
      "issuing_authority": {
        "type": "string",
        "description": "发证机关"
      },
      "issue_date": {
        "type": "string",
        "format": "date",
        "description": "发证日期"
      },
      "validity_mode": {
        "$ref": "#/components/schemas/ValidityMode"
      },
      "valid_from": {
        "type": "string",
        "format": "date",
        "nullable": true,
        "description": "有效期起；FIXED 必填"
      },
      "valid_to": {
        "type": "string",
        "format": "date",
        "nullable": true,
        "description": "有效期止；FIXED 必填且≥起；PERMANENT 为 null"
      },
      "next_inspection_date": {
        "type": "string",
        "format": "date",
        "nullable": true,
        "description": "下次年检日期；ANNUAL 必填，按年检周期计算临期/逾期"
      },
      "status": {
        "$ref": "#/components/schemas/LicenseStatusEnum"
      },
      "is_active": {
        "type": "boolean",
        "description": "只读，活跃记录标记（VALID/EXPIRING/RENEWING 之一为活跃；同店同类型同时刻仅一条）"
      },
      "renewal_in_progress": {
        "type": "boolean",
        "description": "只读，换证单在途；临期清单高亮「换证办理中」"
      },
      "days_left": {
        "type": "integer",
        "nullable": true,
        "description": "只读，剩余天数（PERMANENT 为 null；已过期为负数）"
      },
      "attachment_ids": {
        "type": "array",
        "items": {
          "type": "string"
        }
      },
      "created_at": {
        "type": "string",
        "format": "date-time",
        "description": "创建时间"
      },
      "updated_at": {
        "type": "string",
        "format": "date-time",
        "description": "更新时间"
      }
    }
  },
  "EscalationClause": {
    "type": "object",
    "description": "结构化递增条款（🔒未授权角色整体 \"***\"）；参数不完整→40001",
    "properties": {
      "period_years": {
        "type": "integer",
        "description": "递增周期：每 N 年（≥1，有递增时必填）"
      },
      "method": {
        "type": "string",
        "enum": [
          "FIXED_AMOUNT",
          "PERCENTAGE"
        ],
        "description": "固定金额 / 按百分比"
      },
      "base": {
        "type": "string",
        "enum": [
          "FIRST_PERIOD",
          "LAST_PERIOD"
        ],
        "description": "首期租金 / 上期租金"
      },
      "value": {
        "type": "number",
        "description": "递增额/百分比（如 5 表示 5%）；百分比方式缺 value→40001"
      }
    }
  },
  "ContractRecord": {
    "type": "object",
    "description": "合同全字段（8.1/8.2/8.3/8.4/8.6 出参）；rent_amount/escalation 财务/法务/管理员明文，其他角色 \"***\"",
    "properties": {
      "id": {
        "type": "string",
        "description": "合同 ID"
      },
      "store_code": {
        "type": "string",
        "description": "所属门店主编码"
      },
      "contract_no": {
        "type": "string",
        "description": "合同编号，全局唯一（重复→40909）"
      },
      "type": {
        "$ref": "#/components/schemas/ContractType"
      },
      "party_a": {
        "type": "string",
        "description": "签约主体"
      },
      "party_b": {
        "type": "string",
        "description": "对方主体"
      },
      "start_date": {
        "type": "string",
        "format": "date",
        "description": "合同起"
      },
      "end_date": {
        "type": "string",
        "format": "date",
        "description": "合同止（≥起，倒置→40001）"
      },
      "amount_type": {
        "type": "string",
        "enum": [
          "RENT",
          "FRANCHISE_FEE"
        ],
        "description": "租金 / 加盟费"
      },
      "rent_amount": {
        "type": "number",
        "description": "🔒首期金额；财务/法务/管理员明文，其他角色 \"***\""
      },
      "escalation": {
        "$ref": "#/components/schemas/EscalationClause"
      },
      "status": {
        "type": "string",
        "enum": [
          "ACTIVE",
          "EXPIRING",
          "EXPIRED",
          "TERMINATED",
          "RENEWED"
        ],
        "description": "只读，按日期自动计算"
      },
      "renewal_status": {
        "type": "string",
        "description": "续约状态"
      },
      "overlap_remark": {
        "type": "string",
        "description": "区间重叠说明（重叠时必填，留痕）"
      },
      "attachment_ids": {
        "type": "array",
        "items": {
          "type": "string"
        }
      },
      "attachment_missing": {
        "type": "boolean",
        "description": "只读，无附件标记（允许保存）"
      },
      "days_left": {
        "type": "integer",
        "description": "只读，距到期剩余天数"
      }
    }
  },
  "LifecycleEvent": {
    "type": "object",
    "description": "生命周期事件（9.3/9.4 出参；14.3 时间轴同结构）",
    "properties": {
      "id": {
        "type": "string",
        "description": "事件 ID"
      },
      "store_code": {
        "type": "string",
        "description": "门店主编码"
      },
      "type": {
        "type": "string",
        "description": "事件类型（STATUS_CHANGE 状态变更 / REMARK 备注 / FIELD_CHANGE 等）"
      },
      "from_status": {
        "type": "string",
        "nullable": true,
        "description": "变更前状态（STATUS_CHANGE 时有值；备注为 null）"
      },
      "to_status": {
        "type": "string",
        "nullable": true,
        "description": "变更后状态（STATUS_CHANGE 时有值；备注为 null）"
      },
      "content": {
        "type": "string",
        "description": "事件内容/备注/原因"
      },
      "operator": {
        "$ref": "#/components/schemas/Operator"
      },
      "effective_date": {
        "type": "string",
        "format": "date",
        "description": "生效日期（备注默认当日）"
      },
      "occurred_at": {
        "type": "string",
        "format": "date-time",
        "description": "发生时间"
      },
      "source_ref": {
        "type": "string",
        "description": "来源单据号（变更单/直接操作留痕引用）"
      }
    }
  },
  "StoreDetail": {
    "type": "object",
    "description": "门店详情全字段（4.4）；★关键字段修改走变更审批；主编码创建后不可改",
    "properties": {
      "code": {
        "type": "string",
        "description": "主编码（创建后不可改）"
      },
      "name": {
        "type": "string",
        "description": "★门店名称"
      },
      "former_names": {
        "type": "array",
        "description": "曾用名（只读累积）",
        "items": {
          "type": "string"
        }
      },
      "brand_code": {
        "type": "string",
        "description": "★品牌"
      },
      "business_mode": {
        "$ref": "#/components/schemas/BusinessMode"
      },
      "region_org_id": {
        "type": "string",
        "description": "★归属大区节点"
      },
      "city_org_id": {
        "type": "string",
        "description": "★归属城市节点"
      },
      "org_path": {
        "type": "string",
        "description": "组织路径（只读）"
      },
      "management_company": {
        "type": "string",
        "description": "★管理公司"
      },
      "province": {
        "type": "string",
        "description": "省"
      },
      "city": {
        "type": "string",
        "description": "市"
      },
      "district": {
        "type": "string",
        "description": "区县"
      },
      "address": {
        "type": "string",
        "description": "★详细地址"
      },
      "longitude": {
        "type": "number",
        "nullable": true,
        "description": "经度"
      },
      "latitude": {
        "type": "number",
        "nullable": true,
        "description": "纬度"
      },
      "business_area": {
        "type": "string",
        "nullable": true,
        "description": "商圈"
      },
      "building_area": {
        "type": "number",
        "nullable": true,
        "description": "建筑面积"
      },
      "room_count": {
        "type": "integer",
        "description": "★客房数"
      },
      "meeting_room_count": {
        "type": "integer",
        "nullable": true,
        "description": "会议室数"
      },
      "parking_count": {
        "type": "integer",
        "nullable": true,
        "description": "停车位数"
      },
      "opening_date": {
        "type": "string",
        "format": "date",
        "nullable": true,
        "description": "开业日期"
      },
      "listing_date": {
        "type": "string",
        "format": "date",
        "nullable": true,
        "description": "挂牌日期"
      },
      "star_level": {
        "type": "string",
        "description": "星级"
      },
      "customer_segment": {
        "type": "string",
        "nullable": true,
        "description": "客群定位"
      },
      "status": {
        "$ref": "#/components/schemas/StoreStatus"
      },
      "manager_name": {
        "type": "string",
        "description": "店长姓名"
      },
      "manager_phone": {
        "type": "string",
        "description": "🔒店长电话"
      },
      "owner_name": {
        "type": "string",
        "description": "★业主名称"
      },
      "owner_phone": {
        "type": "string",
        "nullable": true,
        "description": "★🔒业主联系方式"
      },
      "owner_id_no": {
        "type": "string",
        "nullable": true,
        "description": "🔒业主证件号"
      },
      "bank_account": {
        "type": "string",
        "nullable": true,
        "description": "🔒银行账号"
      },
      "license_no": {
        "type": "string",
        "description": "营业执照号"
      },
      "credit_code": {
        "type": "string",
        "description": "统一社会信用代码"
      },
      "compliance_tags": {
        "type": "array",
        "items": {
          "allOf": [
            {
              "$ref": "#/components/schemas/ComplianceTag"
            }
          ]
        }
      },
      "version": {
        "type": "integer",
        "description": "门店版本"
      },
      "draft": {
        "type": "boolean",
        "description": "草稿标记"
      },
      "license_summary": {
        "$ref": "#/components/schemas/LicenseSummary"
      },
      "contract_summary": {
        "$ref": "#/components/schemas/ContractSummary"
      },
      "ext_mappings": {
        "type": "array",
        "description": "外部编码映射摘要",
        "items": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string"
            },
            "system_code": {
              "type": "string"
            },
            "ext_code": {
              "type": "string"
            }
          }
        }
      },
      "allowed_status_targets": {
        "type": "array",
        "description": "合法下一状态（同 9.1）",
        "items": {
          "$ref": "#/components/schemas/StatusOption"
        }
      },
      "created_at": {
        "type": "string",
        "format": "date-time",
        "description": "创建时间"
      },
      "updated_at": {
        "type": "string",
        "format": "date-time",
        "description": "更新时间"
      },
      "created_by": {
        "type": "string",
        "description": "创建人"
      }
    }
  },
  "ChangeRequestItem": {
    "type": "object",
    "description": "变更单字段级变更项（10.2 items 元素；10.3 同结构加 before）",
    "properties": {
      "field": {
        "type": "string",
        "description": "变更字段名（★关键字段清单见 PRD 4.6）"
      },
      "after": {
        "description": "新值；before 由服务端按 base_version 取快照，不接受客户端传入"
      },
      "reason": {
        "type": "string",
        "description": "字段级原因"
      }
    }
  },
  "ApproverRef": {
    "type": "object",
    "description": "审批人/发起人引用 {user_id, name, org}",
    "properties": {
      "user_id": {
        "type": "string",
        "description": "用户 ID"
      },
      "name": {
        "type": "string",
        "description": "姓名"
      },
      "org": {
        "type": "string",
        "description": "归属组织"
      }
    }
  },
  "ChangeRequestSummary": {
    "type": "object",
    "description": "变更单摘要（10.1 list 元素）",
    "properties": {
      "id": {
        "type": "string",
        "description": "单号（CR-yyyy-序列）"
      },
      "store_code": {
        "type": "string",
        "description": "门店主编码"
      },
      "store_name": {
        "type": "string",
        "description": "门店名称"
      },
      "field_set": {
        "$ref": "#/components/schemas/FieldSet"
      },
      "change_type": {
        "type": "string",
        "enum": [
          "FIELD",
          "LICENSE_RENEWAL",
          "LICENSE_REVOKE",
          "STATUS",
          "LOGIC_DELETE"
        ]
      },
      "status": {
        "$ref": "#/components/schemas/ChangeRequestStatus"
      },
      "applicant": {
        "$ref": "#/components/schemas/ApproverRef"
      },
      "approver": {
        "$ref": "#/components/schemas/ApproverRef"
      },
      "reason": {
        "type": "string",
        "description": "整单变更原因"
      },
      "timeout_flags": {
        "$ref": "#/components/schemas/TimeoutFlags"
      },
      "submitted_at": {
        "type": "string",
        "format": "date-time",
        "description": "提交时间"
      }
    }
  },
  "TimeoutFlags": {
    "type": "object",
    "description": "审批超时标记（只读）",
    "properties": {
      "reminded_48h": {
        "type": "boolean",
        "description": "48h 已提醒"
      },
      "escalated_72h": {
        "type": "boolean",
        "description": "72h 已升级收权"
      }
    }
  },
  "ChangeRequestDetail": {
    "type": "object",
    "description": "变更单全字段（10.3）",
    "properties": {
      "id": {
        "type": "string",
        "description": "单号"
      },
      "store_code": {
        "type": "string",
        "description": "门店主编码"
      },
      "field_set": {
        "$ref": "#/components/schemas/FieldSet"
      },
      "change_type": {
        "type": "string",
        "enum": [
          "FIELD",
          "LICENSE_RENEWAL",
          "LICENSE_REVOKE",
          "STATUS",
          "LOGIC_DELETE"
        ]
      },
      "items": {
        "type": "array",
        "description": "FIELD 类字段级前后对比",
        "items": {
          "type": "object",
          "properties": {
            "field": {
              "type": "string",
              "description": "字段名"
            },
            "before": {
              "nullable": true,
              "description": "变更前值（服务端快照，🔒按角色脱敏）"
            },
            "after": {
              "nullable": true,
              "description": "变更后值"
            },
            "reason": {
              "type": "string",
              "description": "字段级原因"
            }
          }
        }
      },
      "payload": {
        "type": "object",
        "description": "非 FIELD 类载荷，按 change_type 取子字段集",
        "properties": {
          "old_license_id": {
            "type": "string",
            "description": "LICENSE_RENEWAL：旧证 ID"
          },
          "new_license": {
            "$ref": "#/components/schemas/LicenseUpsert"
          },
          "license_id": {
            "type": "string",
            "description": "LICENSE_REVOKE：待作废证照 ID"
          },
          "to_status": {
            "$ref": "#/components/schemas/StoreStatus"
          },
          "effective_date": {
            "type": "string",
            "format": "date",
            "description": "STATUS：生效日期"
          },
          "reason": {
            "type": "string",
            "description": "LOGIC_DELETE / LICENSE_REVOKE：原因"
          }
        }
      },
      "base_version": {
        "type": "integer",
        "description": "提交时门店版本快照"
      },
      "reason": {
        "type": "string",
        "description": "整单变更原因"
      },
      "attachment_ids": {
        "type": "array",
        "items": {
          "type": "string"
        }
      },
      "applicant": {
        "$ref": "#/components/schemas/ApproverRef"
      },
      "approver": {
        "$ref": "#/components/schemas/ApproverRef"
      },
      "approver_chain": {
        "type": "array",
        "description": "解析/委托/升级/转交链",
        "items": {
          "type": "object",
          "properties": {
            "user": {
              "$ref": "#/components/schemas/ApproverRef"
            },
            "action": {
              "type": "string",
              "enum": [
                "RESOLVED",
                "DELEGATED",
                "ESCALATED",
                "TRANSFERRED"
              ]
            },
            "at": {
              "type": "string",
              "format": "date-time"
            },
            "reason": {
              "type": "string"
            }
          }
        }
      },
      "status": {
        "$ref": "#/components/schemas/ChangeRequestStatus"
      },
      "source": {
        "type": "string",
        "enum": [
          "MANUAL",
          "API",
          "MIGRATION"
        ],
        "description": "手工 / 接口 / 迁移"
      },
      "opinion": {
        "type": "string",
        "nullable": true,
        "description": "审批意见（通过时）"
      },
      "reject_reason": {
        "type": "string",
        "nullable": true,
        "description": "驳回原因（驳回必填）"
      },
      "timeout_flags": {
        "$ref": "#/components/schemas/TimeoutFlags"
      },
      "submitted_at": {
        "type": "string",
        "format": "date-time",
        "description": "提交时间"
      },
      "processed_at": {
        "type": "string",
        "format": "date-time",
        "nullable": true,
        "description": "处理时间（未处理为 null）"
      }
    }
  },
  "RowError": {
    "type": "object",
    "description": "逐行错误定位（11.2/11.3/17.4 errors 元素）",
    "properties": {
      "row": {
        "type": "integer",
        "description": "行号"
      },
      "field": {
        "type": "string",
        "description": "字段"
      },
      "reason": {
        "type": "string",
        "description": "错误原因"
      }
    }
  },
  "ImportBatchResult": {
    "type": "object",
    "description": "导入批次校验结果（11.2/11.3 出参）",
    "properties": {
      "batch_id": {
        "type": "string",
        "description": "批次 ID"
      },
      "status": {
        "type": "string",
        "enum": [
          "VALIDATING",
          "VALIDATED",
          "FAILED"
        ],
        "description": "校验中（大文件异步）/ 校验完成 / 校验失败"
      },
      "total_rows": {
        "type": "integer",
        "description": "总行数"
      },
      "success_rows": {
        "type": "integer",
        "description": "预校验通过行数"
      },
      "fail_rows": {
        "type": "integer",
        "description": "失败行数"
      },
      "errors": {
        "type": "array",
        "description": "逐行错误定位",
        "items": {
          "$ref": "#/components/schemas/RowError"
        }
      },
      "expires_at": {
        "type": "string",
        "format": "date-time",
        "description": "校验结果失效时间（校验完成+24h；过期确认→40912）"
      }
    }
  },
  "ColumnConfigEntry": {
    "type": "object",
    "description": "列配置项（12.1/12.2）",
    "properties": {
      "field": {
        "type": "string",
        "description": "列字段名"
      },
      "visible": {
        "type": "boolean",
        "description": "是否可见"
      },
      "order": {
        "type": "integer",
        "description": "排序号"
      }
    }
  },
  "SearchResults": {
    "type": "object",
    "description": "全局搜索结果（12.4；每类 ≤8 条，元素字段为建议最小集 [评审确认]）",
    "properties": {
      "stores": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "code": {
              "type": "string"
            },
            "name": {
              "type": "string"
            },
            "status": {
              "$ref": "#/components/schemas/StoreStatus"
            },
            "city_name": {
              "type": "string"
            }
          }
        }
      },
      "licenses": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string"
            },
            "store_code": {
              "type": "string"
            },
            "store_name": {
              "type": "string"
            },
            "type_code": {
              "type": "string"
            },
            "license_no": {
              "type": "string"
            },
            "status": {
              "$ref": "#/components/schemas/LicenseStatusEnum"
            }
          }
        }
      },
      "change_requests": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string"
            },
            "store_code": {
              "type": "string"
            },
            "store_name": {
              "type": "string"
            },
            "field_set": {
              "$ref": "#/components/schemas/FieldSet"
            },
            "status": {
              "$ref": "#/components/schemas/ChangeRequestStatus"
            }
          }
        }
      }
    }
  },
  "DashboardSummary": {
    "type": "object",
    "description": "工作台汇总（12.5）",
    "properties": {
      "store_total": {
        "type": "integer",
        "description": "范围内门店总数"
      },
      "by_status": {
        "type": "object",
        "description": "状态分布（8 枚举键）",
        "additionalProperties": {
          "type": "integer"
        }
      },
      "expiring_licenses": {
        "type": "integer",
        "description": "临期证照数（90 天窗）"
      },
      "compliance_abnormal": {
        "type": "integer",
        "description": "合规异常门店数"
      },
      "pending_approvals": {
        "type": "integer",
        "description": "我的待审批数"
      },
      "recent_activities": {
        "type": "array",
        "description": "最近动态（条数上限 [评审确认]）",
        "items": {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "description": "动态类型"
            },
            "store_code": {
              "type": "string"
            },
            "store_name": {
              "type": "string"
            },
            "content": {
              "type": "string"
            },
            "occurred_at": {
              "type": "string",
              "format": "date-time"
            }
          }
        }
      }
    }
  },
  "QualityReport": {
    "type": "object",
    "description": "数据质量报表（12.6）",
    "properties": {
      "field_completeness": {
        "type": "array",
        "description": "字段完整率",
        "items": {
          "type": "object",
          "properties": {
            "field": {
              "type": "string"
            },
            "filled": {
              "type": "integer"
            },
            "total": {
              "type": "integer"
            },
            "rate": {
              "type": "number"
            }
          }
        }
      },
      "duplicate_count": {
        "type": "integer",
        "description": "疑似重复档案数（软阻断口径）"
      },
      "abnormal_status_count": {
        "type": "integer",
        "description": "异常状态门店数"
      }
    }
  },
  "Notification": {
    "type": "object",
    "description": "通知（13.1 list 元素）",
    "properties": {
      "id": {
        "type": "string",
        "description": "通知 ID"
      },
      "type": {
        "type": "string",
        "enum": [
          "APPROVAL_RESULT",
          "EXPIRY_WARN",
          "TIMEOUT_WARN",
          "SYSTEM"
        ],
        "description": "审批结果 / 临期提醒 / 超时提醒 / 系统"
      },
      "title": {
        "type": "string",
        "description": "标题"
      },
      "content": {
        "type": "string",
        "description": "内容"
      },
      "link": {
        "type": "string",
        "description": "跳转链接（单据/门店详情）"
      },
      "read": {
        "type": "boolean",
        "description": "是否已读"
      },
      "created_at": {
        "type": "string",
        "format": "date-time",
        "description": "产生时间"
      }
    }
  },
  "AuditLog": {
    "type": "object",
    "description": "操作日志（14.1 list 元素）",
    "properties": {
      "id": {
        "type": "string",
        "description": "日志 ID"
      },
      "type": {
        "type": "string",
        "enum": [
          "login",
          "create",
          "edit",
          "delete",
          "approve",
          "withdraw",
          "delegate",
          "import",
          "export",
          "permission_change",
          "api_call",
          "permission_denied",
          "account_freeze"
        ],
        "description": "操作类型"
      },
      "operator": {
        "$ref": "#/components/schemas/Operator"
      },
      "time": {
        "type": "string",
        "format": "date-time",
        "description": "操作时间"
      },
      "ip": {
        "type": "string",
        "description": "来源 IP"
      },
      "target": {
        "type": "string",
        "description": "目标对象标识"
      },
      "detail": {
        "type": "object",
        "description": "操作详情（条件/条数/是否含敏感字段等，按 type 结构不同）"
      },
      "source_ref": {
        "type": "string",
        "description": "来源单据号"
      }
    }
  },
  "FieldSnapshot": {
    "type": "object",
    "description": "字段级变更快照（14.2 list 元素）",
    "properties": {
      "id": {
        "type": "string",
        "description": "快照 ID"
      },
      "store_code": {
        "type": "string",
        "description": "门店主编码"
      },
      "field": {
        "type": "string",
        "description": "变更字段名"
      },
      "before": {
        "nullable": true,
        "description": "变更前值（🔒敏感字段按角色脱敏）"
      },
      "after": {
        "nullable": true,
        "description": "变更后值（同上）"
      },
      "operator": {
        "$ref": "#/components/schemas/Operator"
      },
      "time": {
        "type": "string",
        "format": "date-time",
        "description": "变更时间"
      },
      "ip": {
        "type": "string",
        "description": "来源 IP"
      },
      "source_ref": {
        "type": "string",
        "description": "来源单据号（变更单/导入批次）"
      }
    }
  },
  "ApiApp": {
    "type": "object",
    "description": "接入应用（15.2/15.3 出参；不含 client_secret）",
    "properties": {
      "id": {
        "type": "string",
        "description": "应用 ID"
      },
      "name": {
        "type": "string",
        "description": "应用名称"
      },
      "client_id": {
        "type": "string",
        "description": "凭证 ID（不含 secret）"
      },
      "authorized_field_sets": {
        "type": "array",
        "description": "授权字段集",
        "items": {
          "type": "string"
        }
      },
      "data_scope": {
        "$ref": "#/components/schemas/OpenDataScope"
      },
      "webhook_url": {
        "type": "string",
        "description": "事件投递地址"
      },
      "rate_limit_qps": {
        "type": "integer",
        "description": "限流值"
      },
      "status": {
        "type": "string",
        "enum": [
          "ENABLED",
          "DISABLED"
        ]
      },
      "created_at": {
        "type": "string",
        "format": "date-time",
        "description": "创建时间"
      }
    }
  },
  "ApiCallLog": {
    "type": "object",
    "description": "open-api 调用日志（15.5 list 元素）",
    "properties": {
      "time": {
        "type": "string",
        "format": "date-time",
        "description": "调用时间"
      },
      "endpoint": {
        "type": "string",
        "description": "接口路径"
      },
      "store_codes": {
        "type": "array",
        "description": "本次查询涉及的门店（谁/何时/查了哪些门店）",
        "items": {
          "type": "string"
        }
      },
      "result": {
        "type": "string",
        "enum": [
          "SUCCESS",
          "DENIED",
          "ERROR"
        ]
      },
      "ip": {
        "type": "string",
        "description": "调用方 IP"
      }
    }
  },
  "DeadLetter": {
    "type": "object",
    "description": "死信（15.6 list 元素）",
    "properties": {
      "event_id": {
        "type": "string",
        "description": "事件 ID"
      },
      "store_code": {
        "type": "string",
        "description": "门店主编码"
      },
      "store_version": {
        "type": "integer",
        "description": "事件版本"
      },
      "fail_reason": {
        "type": "string",
        "description": "最后一次失败原因"
      },
      "retry_count": {
        "type": "integer",
        "description": "已重试次数（上限 5）"
      },
      "last_attempt_at": {
        "type": "string",
        "format": "date-time",
        "description": "最后尝试时间"
      }
    }
  },
  "OpenStoreProfile": {
    "type": "object",
    "description": "open-api Store 候选全集（15.7/15.8/15.10 及 15.9/15.12 data）；仅返回 authorized_field_sets 内字段，未授权字段不出现（字段过滤）；🔒字段须显式授权",
    "properties": {
      "code": {
        "type": "string",
        "description": "主编码"
      },
      "name": {
        "type": "string",
        "description": "门店名称"
      },
      "brand_code": {
        "type": "string",
        "description": "品牌"
      },
      "business_mode": {
        "$ref": "#/components/schemas/BusinessMode"
      },
      "region_org_id": {
        "type": "string",
        "description": "归属大区节点"
      },
      "city_org_id": {
        "type": "string",
        "description": "归属城市节点"
      },
      "management_company": {
        "type": "string",
        "description": "管理公司"
      },
      "province": {
        "type": "string",
        "description": "省"
      },
      "city": {
        "type": "string",
        "description": "市"
      },
      "district": {
        "type": "string",
        "description": "区县"
      },
      "address": {
        "type": "string",
        "description": "详细地址"
      },
      "longitude": {
        "type": "number",
        "nullable": true,
        "description": "经度"
      },
      "latitude": {
        "type": "number",
        "nullable": true,
        "description": "纬度"
      },
      "business_area": {
        "type": "string",
        "nullable": true,
        "description": "商圈"
      },
      "building_area": {
        "type": "number",
        "nullable": true,
        "description": "建筑面积"
      },
      "room_count": {
        "type": "integer",
        "description": "客房数"
      },
      "meeting_room_count": {
        "type": "integer",
        "nullable": true,
        "description": "会议室数"
      },
      "parking_count": {
        "type": "integer",
        "nullable": true,
        "description": "停车位数"
      },
      "opening_date": {
        "type": "string",
        "format": "date",
        "nullable": true,
        "description": "开业日期"
      },
      "listing_date": {
        "type": "string",
        "format": "date",
        "nullable": true,
        "description": "挂牌日期"
      },
      "star_level": {
        "type": "string",
        "description": "星级"
      },
      "customer_segment": {
        "type": "string",
        "nullable": true,
        "description": "客群定位"
      },
      "status": {
        "$ref": "#/components/schemas/StoreStatus"
      },
      "manager_name": {
        "type": "string",
        "description": "店长姓名"
      },
      "manager_phone": {
        "type": "string",
        "description": "🔒店长电话（须显式授权）"
      },
      "license_no": {
        "type": "string",
        "description": "营业执照号"
      },
      "credit_code": {
        "type": "string",
        "description": "统一社会信用代码"
      },
      "ext_mappings": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "system_code": {
              "type": "string"
            },
            "ext_code": {
              "type": "string"
            }
          }
        }
      },
      "version": {
        "type": "integer",
        "description": "门店版本（单调递增，幂等键组成）"
      },
      "updated_at": {
        "type": "string",
        "format": "date-time",
        "description": "更新时间"
      }
    }
  },
  "StoreChangePage": {
    "type": "object",
    "description": "增量查询结果（15.9 data）",
    "properties": {
      "list": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "store_code": {
              "type": "string",
              "description": "门店主编码"
            },
            "version": {
              "type": "integer",
              "description": "变更后版本"
            },
            "changed_fields": {
              "type": "array",
              "description": "变更字段名列表",
              "items": {
                "type": "string"
              }
            },
            "changed_at": {
              "type": "string",
              "format": "date-time",
              "description": "变更时间"
            },
            "data": {
              "$ref": "#/components/schemas/OpenStoreProfile"
            }
          }
        }
      },
      "next_cursor": {
        "type": "string",
        "nullable": true,
        "description": "下页游标；null 表示无更多"
      }
    }
  },
  "EventEnvelope": {
    "type": "object",
    "description": "事件信封（15.12 events 元素 / 15.13 Webhook body）；幂等键 store_code + store_version，下游按序应用、旧版本丢弃、重复幂等",
    "properties": {
      "event_id": {
        "type": "string",
        "description": "事件唯一 ID"
      },
      "event_type": {
        "$ref": "#/components/schemas/EventTypeEnum"
      },
      "store_code": {
        "type": "string",
        "description": "门店主编码"
      },
      "store_version": {
        "type": "integer",
        "description": "门店版本（单调）"
      },
      "changed_fields": {
        "type": "array",
        "description": "变更字段",
        "items": {
          "type": "string"
        }
      },
      "occurred_at": {
        "type": "string",
        "format": "date-time",
        "description": "事件时间"
      },
      "data": {
        "$ref": "#/components/schemas/OpenStoreProfile"
      },
      "baseline_version": {
        "type": "string",
        "nullable": true,
        "description": "仅 migration.baseline：全量快照基线版本"
      }
    }
  },
  "ReconReportResult": {
    "type": "object",
    "description": "对账上报结果（16.1/16.2 出参）",
    "properties": {
      "report_id": {
        "type": "string",
        "description": "上报批次 ID（入暂存表）"
      },
      "accepted_rows": {
        "type": "integer",
        "description": "接收行数"
      },
      "rejected": {
        "type": "array",
        "description": "拒收行",
        "items": {
          "type": "object",
          "properties": {
            "row": {
              "type": "integer",
              "description": "行号"
            },
            "reason": {
              "type": "string",
              "description": "拒收原因"
            }
          }
        }
      }
    }
  },
  "ReconDiff": {
    "type": "object",
    "description": "对账差异（16.4 list 元素）",
    "properties": {
      "diff_id": {
        "type": "string",
        "description": "差异 ID"
      },
      "store_code": {
        "type": "string",
        "description": "门店主编码"
      },
      "field": {
        "type": "string",
        "description": "差异字段（name/status/address/room_count/ext_mapping/count）"
      },
      "our_value": {
        "nullable": true,
        "description": "本系统值"
      },
      "downstream_value": {
        "nullable": true,
        "description": "下游上报值"
      },
      "status": {
        "type": "string",
        "enum": [
          "OPEN",
          "CLOSED"
        ],
        "description": "OPEN 未闭环 / CLOSED 已闭环"
      }
    }
  },
  "ReconSummary": {
    "type": "object",
    "description": "对账报表（16.5 data）",
    "properties": {
      "consistency_rate": {
        "type": "number",
        "description": "一致率（仅覆盖已接入对账下游）"
      },
      "diff_total": {
        "type": "integer",
        "description": "差异总数"
      },
      "closed": {
        "type": "integer",
        "description": "已闭环数"
      },
      "unclosed": {
        "type": "integer",
        "description": "未闭环数"
      },
      "closure_rate": {
        "type": "number",
        "description": "闭环率"
      },
      "by_app": {
        "type": "array",
        "description": "分应用统计",
        "items": {
          "type": "object",
          "properties": {
            "app_id": {
              "type": "string"
            },
            "name": {
              "type": "string"
            },
            "consistency_rate": {
              "type": "number"
            },
            "diff_total": {
              "type": "integer"
            },
            "unclosed": {
              "type": "integer"
            }
          }
        }
      },
      "not_integrated": {
        "type": "array",
        "description": "未接入下游登记「未接入」，不纳入一致性承诺",
        "items": {
          "type": "object",
          "properties": {
            "app_id": {
              "type": "string"
            },
            "name": {
              "type": "string"
            }
          }
        }
      }
    }
  },
  "Dispute": {
    "type": "object",
    "description": "差异反馈单（16.7 list 元素）",
    "properties": {
      "id": {
        "type": "string",
        "description": "差异单 ID"
      },
      "diff_id": {
        "type": "string",
        "description": "关联差异 ID"
      },
      "statement": {
        "type": "string",
        "description": "差异陈述"
      },
      "status": {
        "$ref": "#/components/schemas/DisputeStatus"
      },
      "conclusion": {
        "type": "string",
        "nullable": true,
        "enum": [
          "OURS_ERROR",
          "DOWNSTREAM_ERROR"
        ],
        "description": "未核实为 null"
      },
      "change_request_id": {
        "type": "string",
        "nullable": true,
        "description": "关联修正变更单（OURS_ERROR 时）"
      },
      "submitted_by": {
        "type": "object",
        "description": "提交方 {user_id 或 app_id, name}",
        "properties": {
          "user_id": {
            "type": "string",
            "nullable": true
          },
          "app_id": {
            "type": "string",
            "nullable": true
          },
          "name": {
            "type": "string"
          }
        }
      },
      "submitted_at": {
        "type": "string",
        "format": "date-time",
        "description": "提交时间"
      },
      "resolved_by": {
        "type": "object",
        "nullable": true,
        "description": "核实人 {user_id, name}",
        "properties": {
          "user_id": {
            "type": "string"
          },
          "name": {
            "type": "string"
          }
        }
      },
      "resolved_at": {
        "type": "string",
        "format": "date-time",
        "nullable": true,
        "description": "闭环时间"
      },
      "history": {
        "type": "array",
        "description": "处理留痕",
        "items": {
          "type": "object",
          "properties": {
            "action": {
              "type": "string",
              "description": "处理动作"
            },
            "operator": {
              "type": "string",
              "description": "操作人"
            },
            "at": {
              "type": "string",
              "format": "date-time"
            },
            "remark": {
              "type": "string"
            }
          }
        }
      }
    }
  },
  "DisputeDetail": {
    "type": "object",
    "description": "差异单详情（16.8）＝16.7 全字段＋store_code",
    "allOf": [
      {
        "$ref": "#/components/schemas/Dispute"
      },
      {
        "type": "object",
        "properties": {
          "store_code": {
            "type": "string",
            "description": "门店主编码（冗余展示字段 [评审确认]）"
          }
        }
      }
    ]
  },
  "SignOff": {
    "type": "object",
    "description": "迁移批次签批记录（17.3/17.4/17.7；与批次绑定、可审计）",
    "properties": {
      "user": {
        "$ref": "#/components/schemas/Operator"
      },
      "signed_at": {
        "type": "string",
        "format": "date-time",
        "description": "签署时间"
      }
    }
  },
  "MigrationReconcileSummary": {
    "type": "object",
    "description": "批次对账摘要（17.3/17.4 reconcile_summary；未对账为 null）",
    "properties": {
      "key_field_rate": {
        "type": "number",
        "description": "关键字段一致率"
      },
      "code_unique_rate": {
        "type": "number",
        "description": "编码唯一率"
      },
      "one_store_one_file_rate": {
        "type": "number",
        "description": "一店一档率"
      },
      "diff_count": {
        "type": "integer",
        "description": "差异数"
      }
    }
  },
  "MigrationBatch": {
    "type": "object",
    "description": "迁移批次（17.3 list 元素）",
    "properties": {
      "id": {
        "type": "string",
        "description": "批次 ID"
      },
      "batch_no": {
        "type": "string",
        "description": "批次号（MI-yyyy-序列）"
      },
      "source_name": {
        "type": "string",
        "description": "存量来源"
      },
      "total_rows": {
        "type": "integer",
        "description": "批次行数"
      },
      "status": {
        "$ref": "#/components/schemas/BatchStatusEnum"
      },
      "sign_offs": {
        "type": "array",
        "description": "签批记录",
        "items": {
          "$ref": "#/components/schemas/SignOff"
        }
      },
      "suppress_events": {
        "type": "boolean",
        "description": "恒 true（迁移期事件抑制）"
      },
      "reconcile_summary": {
        "$ref": "#/components/schemas/MigrationReconcileSummary"
      },
      "created_by": {
        "$ref": "#/components/schemas/Operator"
      },
      "created_at": {
        "type": "string",
        "format": "date-time",
        "description": "创建时间"
      }
    }
  },
  "MigrationBatchDetail": {
    "type": "object",
    "description": "迁移批次详情（17.4）＝17.3 全字段＋预校验/裁决/回滚留痕",
    "allOf": [
      {
        "$ref": "#/components/schemas/MigrationBatch"
      },
      {
        "type": "object",
        "properties": {
          "success_rows": {
            "type": "integer",
            "description": "预校验通过行数"
          },
          "fail_rows": {
            "type": "integer",
            "description": "失败行数"
          },
          "errors": {
            "type": "array",
            "description": "逐行错误",
            "items": {
              "$ref": "#/components/schemas/RowError"
            }
          },
          "adjudication_count": {
            "type": "integer",
            "description": "待裁决映射冲突数"
          },
          "rolled_back_mark": {
            "type": "string",
            "nullable": true,
            "description": "回滚后留痕标记「随批次回滚作废」（不物理删除；未回滚为 null）"
          }
        }
      }
    ]
  },
  "AdjudicationItem": {
    "type": "object",
    "description": "迁移人工裁决项（17.5 list 元素）",
    "properties": {
      "id": {
        "type": "string",
        "description": "裁决项 ID"
      },
      "type": {
        "type": "string",
        "enum": [
          "ONE_CODE_MULTI_STORE",
          "ONE_STORE_MULTI_CODE"
        ],
        "description": "一码对多店 / 一店对多码"
      },
      "old_codes": {
        "type": "array",
        "description": "冲突旧编码",
        "items": {
          "type": "object",
          "properties": {
            "source_name": {
              "type": "string",
              "description": "存量来源名"
            },
            "old_code": {
              "type": "string",
              "description": "旧编码"
            }
          }
        }
      },
      "candidates": {
        "type": "array",
        "description": "候选门店",
        "items": {
          "type": "object",
          "properties": {
            "store_code": {
              "type": "string"
            },
            "name": {
              "type": "string"
            },
            "address": {
              "type": "string"
            }
          }
        }
      },
      "status": {
        "type": "string",
        "enum": [
          "PENDING",
          "RESOLVED"
        ]
      }
    }
  },
  "MigrationReconcileResult": {
    "type": "object",
    "description": "迁移对账结果（17.9 双方法出参）；key_field_rate 仅由对账计算，无人工修改接口（修正原型 D-08）",
    "properties": {
      "key_field_rate": {
        "type": "number",
        "description": "关键字段一致率"
      },
      "hard_constraints": {
        "type": "object",
        "description": "硬约束（须 100%，不适用容差）",
        "properties": {
          "code_unique_rate": {
            "type": "number",
            "description": "编码唯一性（硬约束，须 100%）"
          },
          "one_store_one_file_rate": {
            "type": "number",
            "description": "一店一档（硬约束，须 100%）"
          }
        }
      },
      "diffs": {
        "type": "array",
        "description": "差异明细",
        "items": {
          "type": "object",
          "properties": {
            "store_code": {
              "type": "string"
            },
            "field": {
              "type": "string"
            },
            "source_value": {
              "nullable": true,
              "description": "源数据值"
            },
            "migrated_value": {
              "nullable": true,
              "description": "迁移后值"
            }
          }
        }
      },
      "parallel_gate": {
        "type": "string",
        "enum": [
          "PASS",
          "FAIL"
        ],
        "description": "进并行期判定：rate≥99.5% 且硬约束 100%→PASS，否则 FAIL"
      },
      "switch_gate": {
        "type": "string",
        "enum": [
          "PASS",
          "FAIL"
        ],
        "description": "切换判定：rate=100% 且差异全闭环 且硬约束 100%→PASS，否则 FAIL"
      }
    }
  }
}

export const mockEndpoints: MockEndpointDef[] = [
  {
    "id": "listAccounts",
    "method": "get",
    "path": "/api/admin/v1/accounts",
    "auth": "internal",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/AccountListItem"
      }
    }
  },
  {
    "id": "assignAccountRoles",
    "method": "patch",
    "path": "/api/admin/v1/accounts/{id}/roles",
    "auth": "internal",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string"
          },
          "role_ids": {
            "type": "array",
            "items": {
              "type": "string"
            }
          }
        }
      }
    }
  },
  {
    "id": "setAccountStatus",
    "method": "patch",
    "path": "/api/admin/v1/accounts/{id}/status",
    "auth": "internal",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string"
          },
          "status": {
            "type": "string",
            "enum": [
              "ACTIVE",
              "FROZEN"
            ]
          }
        }
      }
    }
  },
  {
    "id": "listApiApps",
    "method": "get",
    "path": "/api/admin/v1/api-apps",
    "auth": "internal",
    "tag": "主数据分发-接入管理（OAPI）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/ApiApp"
      }
    }
  },
  {
    "id": "createApiApp",
    "method": "post",
    "path": "/api/admin/v1/api-apps",
    "auth": "internal",
    "tag": "主数据分发-接入管理（OAPI）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "description": "应用 ID"
          },
          "client_id": {
            "type": "string",
            "description": "应用凭证 ID"
          },
          "client_secret": {
            "type": "string",
            "description": "仅创建时返回一次，此后不可查（重置走 15.4）"
          }
        }
      }
    }
  },
  {
    "id": "updateApiApp",
    "method": "patch",
    "path": "/api/admin/v1/api-apps/{id}",
    "auth": "internal",
    "tag": "主数据分发-接入管理（OAPI）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/ApiApp"
      }
    }
  },
  {
    "id": "listApiAppCallLogs",
    "method": "get",
    "path": "/api/admin/v1/api-apps/{id}/call-logs",
    "auth": "internal",
    "tag": "主数据分发-接入管理（OAPI）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/ApiCallLog"
      }
    }
  },
  {
    "id": "listApiAppDeadLetters",
    "method": "get",
    "path": "/api/admin/v1/api-apps/{id}/dead-letters",
    "auth": "internal",
    "tag": "主数据分发-接入管理（OAPI）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/DeadLetter"
      }
    }
  },
  {
    "id": "resetApiAppSecret",
    "method": "post",
    "path": "/api/admin/v1/api-apps/{id}/reset-secret",
    "auth": "internal",
    "tag": "主数据分发-接入管理（OAPI）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "client_secret": {
            "type": "string",
            "description": "新 secret（仅此一次返回）；旧值即时失效"
          }
        }
      }
    }
  },
  {
    "id": "uploadAttachment",
    "method": "post",
    "path": "/api/admin/v1/attachments",
    "auth": "internal",
    "tag": "附件（ATT）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/AttachmentInfo"
      }
    }
  },
  {
    "id": "getAttachmentDownloadUrl",
    "method": "get",
    "path": "/api/admin/v1/attachments/{id}/download-url",
    "auth": "internal",
    "tag": "附件（ATT）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "url": {
            "type": "string",
            "description": "OSS 私有桶短时效签名 URL（默认 5 分钟 [待确认]）"
          },
          "expires_at": {
            "type": "string",
            "format": "date-time",
            "description": "URL 失效时间"
          }
        }
      }
    }
  },
  {
    "id": "listFieldSnapshots",
    "method": "get",
    "path": "/api/admin/v1/audit/field-snapshots",
    "auth": "internal",
    "tag": "审计（AUD）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/FieldSnapshot"
      }
    }
  },
  {
    "id": "listAuditLogs",
    "method": "get",
    "path": "/api/admin/v1/audit/logs",
    "auth": "internal",
    "tag": "审计（AUD）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/AuditLog"
      }
    }
  },
  {
    "id": "feishuAuthorize",
    "method": "get",
    "path": "/api/admin/v1/auth/feishu/authorize",
    "auth": "none",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "empty"
    }
  },
  {
    "id": "feishuCallback",
    "method": "post",
    "path": "/api/admin/v1/auth/feishu/callback",
    "auth": "none",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "access_token": {
            "type": "string",
            "description": "业务访问 token（前端新增 completeFeishuCallback 直接读取此字段，不改既有 res.token 路径）"
          },
          "token_type": {
            "type": "string",
            "description": "固定 Bearer"
          },
          "expires_in": {
            "type": "integer",
            "description": "token 有效秒数"
          },
          "user": {
            "$ref": "#/components/schemas/UserInfo"
          },
          "is_new_account": {
            "type": "boolean",
            "description": "是否首次登录自动建号"
          },
          "redirect_url": {
            "type": "string",
            "description": "登录成功后前端回跳地址（相对路径）"
          }
        }
      }
    }
  },
  {
    "id": "login",
    "method": "post",
    "path": "/api/admin/v1/auth/login",
    "auth": "none",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "login_token": {
            "type": "string",
            "description": "临时凭证，仅用于 MFA 第二步"
          },
          "mfa_required": {
            "type": "boolean",
            "description": "恒 true（本地账号强制 MFA）"
          },
          "user": {
            "$ref": "#/components/schemas/UserInfo"
          },
          "expires_in": {
            "type": "integer",
            "description": "login_token 有效秒数"
          }
        }
      }
    }
  },
  {
    "id": "logout",
    "method": "post",
    "path": "/api/admin/v1/auth/logout",
    "auth": "any",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "description": "空对象"
      }
    }
  },
  {
    "id": "verifyMfa",
    "method": "post",
    "path": "/api/admin/v1/auth/mfa",
    "auth": "none",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "token": {
            "type": "string",
            "description": "业务访问 token"
          },
          "expires_in": {
            "type": "integer",
            "description": "token 有效秒数"
          },
          "user": {
            "$ref": "#/components/schemas/UserInfo"
          }
        }
      }
    }
  },
  {
    "id": "getPermissions",
    "method": "get",
    "path": "/api/admin/v1/auth/permissions",
    "auth": "any",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "routes": {
            "type": "array",
            "description": "可见路由",
            "items": {
              "type": "object",
              "properties": {
                "path": {
                  "type": "string"
                },
                "name": {
                  "type": "string"
                },
                "permission": {
                  "type": "string"
                }
              }
            }
          },
          "buttons": {
            "type": "array",
            "description": "按钮级权限码",
            "items": {
              "type": "string"
            }
          },
          "data_scope": {
            "$ref": "#/components/schemas/DataScope"
          },
          "field_permissions": {
            "type": "object",
            "description": "字段级授权，key 为字段名",
            "additionalProperties": {
              "type": "string",
              "enum": [
                "FULL",
                "MASKED",
                "HIDDEN"
              ]
            }
          },
          "roles": {
            "type": "array",
            "description": "当前角色编码",
            "items": {
              "type": "string"
            }
          }
        }
      }
    }
  },
  {
    "id": "ssoCallback",
    "method": "get",
    "path": "/api/admin/v1/auth/sso/callback",
    "auth": "none",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "token": {
            "type": "string",
            "description": "业务访问 token"
          },
          "expires_in": {
            "type": "integer",
            "description": "有效秒数"
          },
          "user": {
            "$ref": "#/components/schemas/UserInfo"
          },
          "redirect_url": {
            "type": "string",
            "description": "前端回跳地址"
          }
        }
      }
    }
  },
  {
    "id": "ssoLogin",
    "method": "get",
    "path": "/api/admin/v1/auth/sso/login",
    "auth": "none",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "empty"
    }
  },
  {
    "id": "listChangeRequests",
    "method": "get",
    "path": "/api/admin/v1/change-requests",
    "auth": "internal",
    "tag": "变更单与审批（APP）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/ChangeRequestSummary"
      }
    }
  },
  {
    "id": "submitChangeRequest",
    "method": "post",
    "path": "/api/admin/v1/change-requests",
    "auth": "internal",
    "tag": "变更单与审批（APP）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "description": "变更单号"
          },
          "base_version": {
            "type": "integer",
            "description": "提交时门店版本快照（生效时比对，不一致→40905）"
          },
          "approver": {
            "$ref": "#/components/schemas/ApproverRef"
          }
        }
      }
    }
  },
  {
    "id": "getChangeRequestDetail",
    "method": "get",
    "path": "/api/admin/v1/change-requests/{id}",
    "auth": "internal",
    "tag": "变更单与审批（APP）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/ChangeRequestDetail"
      }
    }
  },
  {
    "id": "approveChangeRequest",
    "method": "post",
    "path": "/api/admin/v1/change-requests/{id}/approve",
    "auth": "internal",
    "tag": "变更单与审批（APP）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "store_version": {
            "type": "integer",
            "description": "生效后门店版本"
          },
          "event_id": {
            "type": "string",
            "description": "outbox 事件 ID（下游可经 15.12 拉取）"
          }
        }
      }
    }
  },
  {
    "id": "delegateChangeRequest",
    "method": "post",
    "path": "/api/admin/v1/change-requests/{id}/delegate",
    "auth": "internal",
    "tag": "变更单与审批（APP）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "description": "单号"
          },
          "approver": {
            "$ref": "#/components/schemas/ApproverRef"
          }
        }
      }
    }
  },
  {
    "id": "rejectChangeRequest",
    "method": "post",
    "path": "/api/admin/v1/change-requests/{id}/reject",
    "auth": "internal",
    "tag": "变更单与审批（APP）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "description": "单号"
          },
          "status": {
            "type": "string",
            "enum": [
              "REJECTED"
            ]
          }
        }
      }
    }
  },
  {
    "id": "withdrawChangeRequest",
    "method": "post",
    "path": "/api/admin/v1/change-requests/{id}/withdraw",
    "auth": "internal",
    "tag": "变更单与审批（APP）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "description": "单号"
          },
          "status": {
            "type": "string",
            "enum": [
              "WITHDRAWN"
            ]
          }
        }
      }
    }
  },
  {
    "id": "getColumnConfig",
    "method": "get",
    "path": "/api/admin/v1/column-config",
    "auth": "any",
    "tag": "查询与导出（QRY）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "columns": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/ColumnConfigEntry"
            }
          }
        }
      }
    }
  },
  {
    "id": "saveColumnConfig",
    "method": "put",
    "path": "/api/admin/v1/column-config",
    "auth": "any",
    "tag": "查询与导出（QRY）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "columns": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/ColumnConfigEntry"
            }
          }
        }
      }
    }
  },
  {
    "id": "listContracts",
    "method": "get",
    "path": "/api/admin/v1/contracts",
    "auth": "internal",
    "tag": "合同台账（CON）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/ContractRecord"
      }
    }
  },
  {
    "id": "getContractDetail",
    "method": "get",
    "path": "/api/admin/v1/contracts/{id}",
    "auth": "internal",
    "tag": "合同台账（CON）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/ContractRecord"
      }
    }
  },
  {
    "id": "getRentSchedule",
    "method": "get",
    "path": "/api/admin/v1/contracts/{id}/rent-schedule",
    "auth": "internal",
    "tag": "合同台账（CON）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "schedule": {
            "type": "array",
            "description": "逐年列表",
            "items": {
              "type": "object",
              "properties": {
                "year": {
                  "type": "integer"
                },
                "amount": {
                  "type": "number",
                  "description": "🔒该年金额；未授权角色 \"***\""
                }
              }
            }
          },
          "requested_year": {
            "type": "integer",
            "nullable": true,
            "description": "指定 year 时回显"
          },
          "amount": {
            "type": "number",
            "nullable": true,
            "description": "🔒指定 year 时该年金额；未授权角色 \"***\""
          }
        }
      }
    }
  },
  {
    "id": "listExpiringContracts",
    "method": "get",
    "path": "/api/admin/v1/contracts/expiring",
    "auth": "internal",
    "tag": "合同台账（CON）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/ContractRecord"
      }
    }
  },
  {
    "id": "getDashboardSummary",
    "method": "get",
    "path": "/api/admin/v1/dashboard/summary",
    "auth": "any",
    "tag": "查询与导出（QRY）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/DashboardSummary"
      }
    }
  },
  {
    "id": "listDictItems",
    "method": "get",
    "path": "/api/admin/v1/dicts/{type}/items",
    "auth": "any",
    "tag": "字典管理（DIC）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/DictItem"
        }
      }
    }
  },
  {
    "id": "createDictItem",
    "method": "post",
    "path": "/api/admin/v1/dicts/{type}/items",
    "auth": "internal",
    "tag": "字典管理（DIC）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/DictItem"
      }
    }
  },
  {
    "id": "updateDictItem",
    "method": "patch",
    "path": "/api/admin/v1/dicts/{type}/items/{id}",
    "auth": "internal",
    "tag": "字典管理（DIC）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/DictItem"
      }
    }
  },
  {
    "id": "listDisputes",
    "method": "get",
    "path": "/api/admin/v1/disputes",
    "auth": "internal",
    "tag": "对账与差异反馈（REC）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/Dispute"
      }
    }
  },
  {
    "id": "createDispute",
    "method": "post",
    "path": "/api/admin/v1/disputes",
    "auth": "internal",
    "tag": "对账与差异反馈（REC）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "dispute_id": {
            "type": "string",
            "description": "差异单 ID"
          },
          "status": {
            "type": "string",
            "enum": [
              "PENDING"
            ]
          }
        }
      }
    }
  },
  {
    "id": "getDisputeDetail",
    "method": "get",
    "path": "/api/admin/v1/disputes/{id}",
    "auth": "internal",
    "tag": "对账与差异反馈（REC）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/DisputeDetail"
      }
    }
  },
  {
    "id": "resolveDispute",
    "method": "post",
    "path": "/api/admin/v1/disputes/{id}/resolve",
    "auth": "internal",
    "tag": "对账与差异反馈（REC）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "description": "差异单 ID"
          },
          "status": {
            "type": "string",
            "enum": [
              "CORRECTING",
              "NOTIFIED",
              "CLOSED"
            ]
          }
        }
      }
    }
  },
  {
    "id": "exportStores",
    "method": "post",
    "path": "/api/admin/v1/exports/stores",
    "auth": "internal",
    "tag": "查询与导出（QRY）",
    "data": {
      "kind": "empty"
    }
  },
  {
    "id": "listExtAccounts",
    "method": "get",
    "path": "/api/admin/v1/ext-accounts",
    "auth": "internal",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/ExtAccountListItem"
      }
    }
  },
  {
    "id": "createExtAccount",
    "method": "post",
    "path": "/api/admin/v1/ext-accounts",
    "auth": "internal",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string"
          },
          "account": {
            "type": "string"
          }
        }
      }
    }
  },
  {
    "id": "updateExtAccount",
    "method": "patch",
    "path": "/api/admin/v1/ext-accounts/{id}",
    "auth": "internal",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/ExtAccountListItem"
      }
    }
  },
  {
    "id": "extLogin",
    "method": "post",
    "path": "/api/admin/v1/ext-auth/login",
    "auth": "none",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "token": {
            "type": "string",
            "description": "外部域 token（与内部域隔离）"
          },
          "expires_in": {
            "type": "integer",
            "description": "有效秒数"
          },
          "store_code": {
            "type": "string",
            "description": "绑定门店主编码（仅本店）"
          },
          "account_expire_at": {
            "type": "string",
            "format": "date-time",
            "description": "账号有效期截止"
          }
        }
      }
    }
  },
  {
    "id": "sendSmsCode",
    "method": "post",
    "path": "/api/admin/v1/ext-auth/sms-code",
    "auth": "none",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "expires_in": {
            "type": "integer",
            "description": "验证码有效秒数（建议 300 [待确认]）"
          }
        }
      }
    }
  },
  {
    "id": "deleteExtMapping",
    "method": "delete",
    "path": "/api/admin/v1/ext-mappings/{id}",
    "auth": "internal",
    "tag": "外部编码映射（MAP）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "description": "空对象"
      }
    }
  },
  {
    "id": "updateExtMapping",
    "method": "patch",
    "path": "/api/admin/v1/ext-mappings/{id}",
    "auth": "internal",
    "tag": "外部编码映射（MAP）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/ExtMapping"
      }
    }
  },
  {
    "id": "triggerHrSync",
    "method": "post",
    "path": "/api/admin/v1/hr/sync",
    "auth": "internal",
    "tag": "组织与HR同步（ORG）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "sync_id": {
            "type": "string"
          },
          "status": {
            "type": "string",
            "enum": [
              "RUNNING",
              "DONE",
              "FAILED"
            ]
          }
        }
      }
    }
  },
  {
    "id": "listHrSyncConflicts",
    "method": "get",
    "path": "/api/admin/v1/hr/sync-conflicts",
    "auth": "internal",
    "tag": "组织与HR同步（ORG）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/HrSyncConflictItem"
      }
    }
  },
  {
    "id": "uploadImportBatch",
    "method": "post",
    "path": "/api/admin/v1/import/batches",
    "auth": "internal",
    "tag": "批量导入（IMP）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/ImportBatchResult"
      }
    }
  },
  {
    "id": "getImportBatch",
    "method": "get",
    "path": "/api/admin/v1/import/batches/{id}",
    "auth": "internal",
    "tag": "批量导入（IMP）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/ImportBatchResult"
      }
    }
  },
  {
    "id": "confirmImportBatch",
    "method": "post",
    "path": "/api/admin/v1/import/batches/{id}/confirm",
    "auth": "internal",
    "tag": "批量导入（IMP）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "batch_no": {
            "type": "string",
            "description": "入库批次号"
          },
          "imported_rows": {
            "type": "integer",
            "description": "实际入库行数"
          },
          "skipped_rows": {
            "type": "integer",
            "description": "跳过行数（skip_failed=true 时）"
          }
        }
      }
    }
  },
  {
    "id": "downloadImportErrorReport",
    "method": "get",
    "path": "/api/admin/v1/import/batches/{id}/error-report",
    "auth": "internal",
    "tag": "批量导入（IMP）",
    "data": {
      "kind": "empty"
    }
  },
  {
    "id": "downloadImportTemplate",
    "method": "get",
    "path": "/api/admin/v1/import/template",
    "auth": "internal",
    "tag": "批量导入（IMP）",
    "data": {
      "kind": "empty"
    }
  },
  {
    "id": "listExpiringLicenses",
    "method": "get",
    "path": "/api/admin/v1/licenses/expiring",
    "auth": "internal",
    "tag": "证照台账（LIC）",
    "data": {
      "kind": "list",
      "item": {
        "allOf": [
          {
            "$ref": "#/components/schemas/LicenseRecord"
          },
          {
            "type": "object",
            "properties": {
              "store_name": {
                "type": "string",
                "description": "门店名称（列表展示用）"
              }
            }
          }
        ]
      }
    }
  },
  {
    "id": "listMigrationAdjudications",
    "method": "get",
    "path": "/api/admin/v1/migration/adjudications",
    "auth": "internal",
    "tag": "历史数据迁移（MIG）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/AdjudicationItem"
      }
    }
  },
  {
    "id": "submitAdjudication",
    "method": "post",
    "path": "/api/admin/v1/migration/adjudications/{id}",
    "auth": "internal",
    "tag": "历史数据迁移（MIG）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "description": "裁决项 ID"
          },
          "status": {
            "type": "string",
            "enum": [
              "RESOLVED"
            ]
          }
        }
      }
    }
  },
  {
    "id": "listMigrationBatches",
    "method": "get",
    "path": "/api/admin/v1/migration/batches",
    "auth": "internal",
    "tag": "历史数据迁移（MIG）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/MigrationBatch"
      }
    }
  },
  {
    "id": "createMigrationBatch",
    "method": "post",
    "path": "/api/admin/v1/migration/batches",
    "auth": "internal",
    "tag": "历史数据迁移（MIG）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "batch_id": {
            "type": "string",
            "description": "批次 ID"
          },
          "batch_no": {
            "type": "string",
            "description": "批次号（MI-yyyy-序列）"
          },
          "status": {
            "type": "string",
            "enum": [
              "VALIDATING"
            ]
          }
        }
      }
    }
  },
  {
    "id": "getMigrationBatchDetail",
    "method": "get",
    "path": "/api/admin/v1/migration/batches/{id}",
    "auth": "internal",
    "tag": "历史数据迁移（MIG）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/MigrationBatchDetail"
      }
    }
  },
  {
    "id": "confirmMigrationBatch",
    "method": "post",
    "path": "/api/admin/v1/migration/batches/{id}/confirm",
    "auth": "internal",
    "tag": "历史数据迁移（MIG）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "batch_no": {
            "type": "string",
            "description": "批次号"
          },
          "imported_rows": {
            "type": "integer",
            "description": "生效行数"
          }
        }
      }
    }
  },
  {
    "id": "rollbackMigrationBatch",
    "method": "post",
    "path": "/api/admin/v1/migration/batches/{id}/rollback",
    "auth": "internal",
    "tag": "历史数据迁移（MIG）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "batch_no": {
            "type": "string",
            "description": "批次号"
          },
          "status": {
            "type": "string",
            "enum": [
              "ROLLED_BACK"
            ]
          },
          "rollback_event_id": {
            "type": "string",
            "nullable": true,
            "description": "migration.rollback 事件 ID（快照未发布时为 null）"
          }
        }
      }
    }
  },
  {
    "id": "signOffMigrationBatch",
    "method": "post",
    "path": "/api/admin/v1/migration/batches/{id}/sign-off",
    "auth": "internal",
    "tag": "历史数据迁移（MIG）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string",
            "description": "批次 ID"
          },
          "status": {
            "type": "string",
            "enum": [
              "SIGNED"
            ]
          },
          "sign_offs": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/SignOff"
            }
          }
        }
      }
    }
  },
  {
    "id": "switchMigrationBatch",
    "method": "post",
    "path": "/api/admin/v1/migration/batches/{id}/switch",
    "auth": "internal",
    "tag": "历史数据迁移（MIG）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "batch_no": {
            "type": "string",
            "description": "批次号"
          },
          "status": {
            "type": "string",
            "enum": [
              "SWITCHED"
            ]
          },
          "baseline_version": {
            "type": "string",
            "description": "基线版本号"
          },
          "event_id": {
            "type": "string",
            "description": "migration.baseline 事件 ID"
          }
        }
      }
    }
  },
  {
    "id": "downloadMigrationMappingTemplate",
    "method": "get",
    "path": "/api/admin/v1/migration/mapping-template",
    "auth": "internal",
    "tag": "历史数据迁移（MIG）",
    "data": {
      "kind": "empty"
    }
  },
  {
    "id": "getMigrationReconcileResult",
    "method": "get",
    "path": "/api/admin/v1/migration/reconcile",
    "auth": "internal",
    "tag": "历史数据迁移（MIG）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/MigrationReconcileResult"
      }
    }
  },
  {
    "id": "reconcileMigration",
    "method": "post",
    "path": "/api/admin/v1/migration/reconcile",
    "auth": "internal",
    "tag": "历史数据迁移（MIG）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/MigrationReconcileResult"
      }
    }
  },
  {
    "id": "listNotifications",
    "method": "get",
    "path": "/api/admin/v1/notifications",
    "auth": "any",
    "tag": "通知（NTF）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/Notification"
      },
      "extras": {
        "unread_count": {
          "type": "integer",
          "description": "未读总数"
        }
      }
    }
  },
  {
    "id": "markNotificationRead",
    "method": "post",
    "path": "/api/admin/v1/notifications/{id}/read",
    "auth": "any",
    "tag": "通知（NTF）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "unread_count": {
            "type": "integer",
            "description": "标记后未读总数"
          }
        }
      }
    }
  },
  {
    "id": "listOrgs",
    "method": "get",
    "path": "/api/admin/v1/orgs",
    "auth": "any",
    "tag": "组织与HR同步（ORG）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/OrgNode"
        }
      }
    }
  },
  {
    "id": "createOrg",
    "method": "post",
    "path": "/api/admin/v1/orgs",
    "auth": "internal",
    "tag": "组织与HR同步（ORG）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string"
          },
          "org_path": {
            "type": "string"
          }
        }
      }
    }
  },
  {
    "id": "deleteOrg",
    "method": "delete",
    "path": "/api/admin/v1/orgs/{id}",
    "auth": "internal",
    "tag": "组织与HR同步（ORG）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "description": "空对象"
      }
    }
  },
  {
    "id": "updateOrg",
    "method": "patch",
    "path": "/api/admin/v1/orgs/{id}",
    "auth": "internal",
    "tag": "组织与HR同步（ORG）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string"
          },
          "name": {
            "type": "string"
          }
        }
      }
    }
  },
  {
    "id": "transferStore",
    "method": "post",
    "path": "/api/admin/v1/orgs/transfer-store",
    "auth": "internal",
    "tag": "组织与HR同步（ORG）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "store_code": {
            "type": "string",
            "description": "门店主编码（不变）"
          },
          "org_path": {
            "type": "string",
            "description": "级联更新后的组织路径"
          },
          "version": {
            "type": "integer",
            "description": "门店版本 +1"
          }
        }
      }
    }
  },
  {
    "id": "getQualityReport",
    "method": "get",
    "path": "/api/admin/v1/quality/report",
    "auth": "internal",
    "tag": "查询与导出（QRY）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/QualityReport"
      }
    }
  },
  {
    "id": "listReconDiffs",
    "method": "get",
    "path": "/api/admin/v1/recon/diffs",
    "auth": "internal",
    "tag": "对账与差异反馈（REC）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/ReconDiff"
      }
    }
  },
  {
    "id": "triggerReconJob",
    "method": "post",
    "path": "/api/admin/v1/recon/jobs",
    "auth": "internal",
    "tag": "对账与差异反馈（REC）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "job_id": {
            "type": "string",
            "description": "对账任务 ID"
          }
        }
      }
    }
  },
  {
    "id": "getReconSummary",
    "method": "get",
    "path": "/api/admin/v1/recon/summary",
    "auth": "internal",
    "tag": "对账与差异反馈（REC）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/ReconSummary"
      }
    }
  },
  {
    "id": "listRoles",
    "method": "get",
    "path": "/api/admin/v1/roles",
    "auth": "internal",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/RoleListItem"
      }
    }
  },
  {
    "id": "createRole",
    "method": "post",
    "path": "/api/admin/v1/roles",
    "auth": "internal",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/RoleListItem"
      }
    }
  },
  {
    "id": "updateRole",
    "method": "patch",
    "path": "/api/admin/v1/roles/{id}",
    "auth": "internal",
    "tag": "认证与权限（AUTH）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/RoleListItem"
      }
    }
  },
  {
    "id": "globalSearch",
    "method": "get",
    "path": "/api/admin/v1/search",
    "auth": "any",
    "tag": "查询与导出（QRY）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/SearchResults"
      }
    }
  },
  {
    "id": "listStores",
    "method": "get",
    "path": "/api/admin/v1/stores",
    "auth": "any",
    "tag": "门店档案（STORE）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/StoreListItem"
      },
      "extras": {
        "data_scope": {
          "allOf": [
            {
              "$ref": "#/components/schemas/DataScope"
            },
            {
              "type": "object",
              "properties": {
                "description": {
                  "type": "string",
                  "description": "范围告知文案"
                }
              }
            }
          ]
        }
      }
    }
  },
  {
    "id": "createStore",
    "method": "post",
    "path": "/api/admin/v1/stores",
    "auth": "internal",
    "tag": "门店档案（STORE）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "code": {
            "type": "string",
            "nullable": true,
            "description": "主编码（建议 MD+8 位序列 [待确认 10.1 #2]；draft=true 时为 null）"
          },
          "version": {
            "type": "integer",
            "description": "固定 1"
          },
          "status": {
            "$ref": "#/components/schemas/StoreStatus"
          }
        }
      }
    }
  },
  {
    "id": "getStoreDetail",
    "method": "get",
    "path": "/api/admin/v1/stores/{code}",
    "auth": "any",
    "tag": "门店档案（STORE）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/StoreDetail"
      }
    }
  },
  {
    "id": "updateStore",
    "method": "patch",
    "path": "/api/admin/v1/stores/{code}",
    "auth": "internal",
    "tag": "门店档案（STORE）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "version": {
            "type": "integer",
            "description": "门店版本（+1）"
          }
        }
      }
    }
  },
  {
    "id": "listStoreContracts",
    "method": "get",
    "path": "/api/admin/v1/stores/{code}/contracts",
    "auth": "internal",
    "tag": "合同台账（CON）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/ContractRecord"
      }
    }
  },
  {
    "id": "createContract",
    "method": "post",
    "path": "/api/admin/v1/stores/{code}/contracts",
    "auth": "internal",
    "tag": "合同台账（CON）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/ContractRecord"
      }
    }
  },
  {
    "id": "listStoreExtMappings",
    "method": "get",
    "path": "/api/admin/v1/stores/{code}/ext-mappings",
    "auth": "internal",
    "tag": "外部编码映射（MAP）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/ExtMapping"
        }
      }
    }
  },
  {
    "id": "createStoreExtMapping",
    "method": "post",
    "path": "/api/admin/v1/stores/{code}/ext-mappings",
    "auth": "internal",
    "tag": "外部编码映射（MAP）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/ExtMapping"
      }
    }
  },
  {
    "id": "listStoreLicenses",
    "method": "get",
    "path": "/api/admin/v1/stores/{code}/licenses",
    "auth": "internal",
    "tag": "证照台账（LIC）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/LicenseRecord"
      }
    }
  },
  {
    "id": "createLicense",
    "method": "post",
    "path": "/api/admin/v1/stores/{code}/licenses",
    "auth": "internal",
    "tag": "证照台账（LIC）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/LicenseRecord"
      }
    }
  },
  {
    "id": "updateLicense",
    "method": "patch",
    "path": "/api/admin/v1/stores/{code}/licenses/{id}",
    "auth": "internal",
    "tag": "证照台账（LIC）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/LicenseRecord"
      }
    }
  },
  {
    "id": "initiateLicenseRevoke",
    "method": "post",
    "path": "/api/admin/v1/stores/{code}/licenses/{id}/revoke",
    "auth": "internal",
    "tag": "证照台账（LIC）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "change_request_id": {
            "type": "string",
            "description": "LICENSE_REVOKE 变更单号；审批通过后证照置 REVOKED"
          }
        }
      }
    }
  },
  {
    "id": "initiateLicenseRenewal",
    "method": "post",
    "path": "/api/admin/v1/stores/{code}/licenses/renewal",
    "auth": "internal",
    "tag": "证照台账（LIC）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "change_request_id": {
            "type": "string",
            "description": "换证变更单号（后续走 10.4 approve / 10.5 reject）"
          }
        }
      }
    }
  },
  {
    "id": "listLifecycleEvents",
    "method": "get",
    "path": "/api/admin/v1/stores/{code}/lifecycle-events",
    "auth": "internal",
    "tag": "生命周期与状态机（LIF）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/LifecycleEvent"
      }
    }
  },
  {
    "id": "createLifecycleEvent",
    "method": "post",
    "path": "/api/admin/v1/stores/{code}/lifecycle-events",
    "auth": "internal",
    "tag": "生命周期与状态机（LIF）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/LifecycleEvent"
      }
    }
  },
  {
    "id": "initiateStoreLogicDelete",
    "method": "post",
    "path": "/api/admin/v1/stores/{code}/logic-delete",
    "auth": "internal",
    "tag": "门店档案（STORE）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "change_request_id": {
            "type": "string",
            "description": "LOGIC_DELETE 变更单号；审批通过后列表不可见，审计/历史保留，无物理删除"
          }
        }
      }
    }
  },
  {
    "id": "getStoreStatusOptions",
    "method": "get",
    "path": "/api/admin/v1/stores/{code}/status-options",
    "auth": "internal",
    "tag": "生命周期与状态机（LIF）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "current_status": {
            "$ref": "#/components/schemas/StoreStatus"
          },
          "targets": {
            "type": "array",
            "description": "合法下一状态列表",
            "items": {
              "$ref": "#/components/schemas/StatusOption"
            }
          }
        }
      }
    }
  },
  {
    "id": "createStoreStatusTransition",
    "method": "post",
    "path": "/api/admin/v1/stores/{code}/status-transitions",
    "auth": "internal",
    "tag": "生命周期与状态机（LIF）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "version": {
            "type": "integer",
            "description": "流转后门店版本（+1）"
          },
          "event_id": {
            "type": "string",
            "description": "生命周期事件 ID"
          }
        }
      }
    }
  },
  {
    "id": "getStoreTags",
    "method": "get",
    "path": "/api/admin/v1/stores/{code}/tags",
    "auth": "internal",
    "tag": "生命周期与状态机（LIF）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "tags": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "code": {
                  "type": "string",
                  "enum": [
                    "LICENSE_EXPIRED",
                    "LICENSE_MISSING",
                    "LICENSE_RENEWING",
                    "CONTRACT_EXPIRED_NO_RENEWAL"
                  ],
                  "description": "合规异常标记编码"
                },
                "label": {
                  "type": "string",
                  "description": "中文标签"
                },
                "since": {
                  "type": "string",
                  "format": "date-time",
                  "description": "标记产生时间"
                }
              }
            }
          }
        }
      }
    }
  },
  {
    "id": "getStoreTimeline",
    "method": "get",
    "path": "/api/admin/v1/stores/{code}/timeline",
    "auth": "internal",
    "tag": "审计（AUD）",
    "data": {
      "kind": "list",
      "item": {
        "$ref": "#/components/schemas/LifecycleEvent"
      }
    }
  },
  {
    "id": "checkStoreDuplicate",
    "method": "post",
    "path": "/api/admin/v1/stores/duplicate-check",
    "auth": "internal",
    "tag": "门店档案（STORE）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "hit": {
            "type": "boolean",
            "description": "是否命中相似"
          },
          "similar_stores": {
            "type": "array",
            "description": "命中时提示「检测到 N 条相似门店，请核实是否重复建档」",
            "items": {
              "$ref": "#/components/schemas/SimilarStore"
            }
          }
        }
      }
    }
  },
  {
    "id": "createDisputeViaOpenApi",
    "method": "post",
    "path": "/open-api/v1/disputes",
    "auth": "hmac",
    "tag": "对账与差异反馈（REC）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "dispute_id": {
            "type": "string",
            "description": "差异单 ID"
          },
          "status": {
            "type": "string",
            "enum": [
              "PENDING"
            ]
          }
        }
      }
    }
  },
  {
    "id": "openPullEvents",
    "method": "get",
    "path": "/open-api/v1/events",
    "auth": "hmac",
    "tag": "主数据分发-开放查询（open-api）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "events": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/EventEnvelope"
            }
          }
        }
      }
    }
  },
  {
    "id": "submitReconReport",
    "method": "post",
    "path": "/open-api/v1/recon/reports",
    "auth": "hmac",
    "tag": "对账与差异反馈（REC）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/ReconReportResult"
      }
    }
  },
  {
    "id": "uploadReconSnapshotFile",
    "method": "post",
    "path": "/open-api/v1/recon/snapshot-file",
    "auth": "hmac",
    "tag": "对账与差异反馈（REC）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/ReconReportResult"
      }
    }
  },
  {
    "id": "openListSnapshots",
    "method": "get",
    "path": "/open-api/v1/snapshots",
    "auth": "hmac",
    "tag": "主数据分发-开放查询（open-api）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "list": {
            "type": "array",
            "items": {
              "$ref": "#/components/schemas/OpenStoreProfile"
            }
          },
          "next_cursor": {
            "type": "string",
            "nullable": true,
            "description": "下页游标"
          },
          "snapshot_version": {
            "type": "string",
            "description": "快照基线版本号（全量对账基准）"
          }
        }
      }
    }
  },
  {
    "id": "openFindStoreByExtCode",
    "method": "get",
    "path": "/open-api/v1/stores",
    "auth": "hmac",
    "tag": "主数据分发-开放查询（open-api）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "list": {
            "type": "array",
            "description": "映射命中 0 或 1 条",
            "items": {
              "$ref": "#/components/schemas/OpenStoreProfile"
            }
          }
        }
      }
    }
  },
  {
    "id": "openGetStoreByCode",
    "method": "get",
    "path": "/open-api/v1/stores/{code}",
    "auth": "hmac",
    "tag": "主数据分发-开放查询（open-api）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/OpenStoreProfile"
      }
    }
  },
  {
    "id": "openGetStoreSummary",
    "method": "get",
    "path": "/open-api/v1/stores/{code}/summary",
    "auth": "hmac",
    "tag": "主数据分发-开放查询（open-api）",
    "data": {
      "kind": "plain",
      "schema": {
        "type": "object",
        "properties": {
          "license_summary": {
            "$ref": "#/components/schemas/LicenseSummary"
          },
          "contract_summary": {
            "$ref": "#/components/schemas/ContractSummary"
          }
        }
      }
    }
  },
  {
    "id": "openListStoreChanges",
    "method": "get",
    "path": "/open-api/v1/stores/changes",
    "auth": "hmac",
    "tag": "主数据分发-开放查询（open-api）",
    "data": {
      "kind": "plain",
      "schema": {
        "$ref": "#/components/schemas/StoreChangePage"
      }
    }
  },
  {
    "id": "deliverWebhookEvent",
    "method": "post",
    "path": "/webhooks/event-delivery",
    "auth": "webhook",
    "tag": "主数据分发-Webhook出站",
    "data": {
      "kind": "empty"
    }
  }
]

