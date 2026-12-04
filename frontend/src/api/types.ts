/** 契约响应信封（Envelope schema） */
export interface ApiEnvelope<T = unknown> {
  code: number
  message: string
  data?: T | null
  trace_id?: string
}

/** 40001 data.field_errors 元素 */
export interface FieldError {
  field: string
  reason: string
}

/** 40917 data.similar_stores 元素 */
export interface SimilarStore {
  code: string
  name: string
  address: string
  brand_code: string
  room_count: number
  similarity: number
}

/** 40906 data.allowed_targets 元素 */
export interface MissingItem {
  item: string
  reason: string
}

/** 40913 data.failed_conditions 元素 */
export interface GateCondition {
  condition: string
  actual: string
  required: string
}

/**
 * 统一业务异常：所有 code≠0 响应与网络异常都以此抛出。
 * 消费方通过 data 访问契约定义的附加结构（规范 §6）。
 */
export class ApiError extends Error {
  code: number
  /** 契约 data 附加结构（40001.field_errors / 40917.similar_stores 等） */
  data: unknown
  traceId?: string
  httpStatus?: number
  /** 非 2xx 响应体携带的契约错误码（拦截器透传，供处置层区分 40101/40103 等） */
  envelopeCode?: number
  /** 网络层错误（无响应/超时）时为 true */
  networkError: boolean

  constructor(args: {
    code: number
    message: string
    data?: unknown
    traceId?: string
    httpStatus?: number
    envelopeCode?: number
    networkError?: boolean
  }) {
    super(args.message)
    this.name = 'ApiError'
    this.code = args.code
    this.message = args.message
    this.data = args.data ?? {}
    this.traceId = args.traceId
    this.httpStatus = args.httpStatus
    this.envelopeCode = args.envelopeCode
    this.networkError = args.networkError ?? false
  }

  /** 40001：逐字段错误（供表单组件标红定位） */
  get fieldErrors(): FieldError[] {
    const d = this.data as { field_errors?: FieldError[] } | null
    return d?.field_errors ?? []
  }

  get similarStores(): SimilarStore[] {
    const d = this.data as { similar_stores?: SimilarStore[] } | null
    return d?.similar_stores ?? []
  }

  get allowedTargets(): string[] {
    const d = this.data as { allowed_targets?: string[] } | null
    return d?.allowed_targets ?? []
  }

  get missingItems(): MissingItem[] {
    const d = this.data as { missing_items?: MissingItem[] } | null
    return d?.missing_items ?? []
  }

  get occupiedStoreCode(): string | null {
    const d = this.data as { occupied_store_code?: string } | null
    return d?.occupied_store_code ?? null
  }

  get failedConditions(): GateCondition[] {
    const d = this.data as { failed_conditions?: GateCondition[] } | null
    return d?.failed_conditions ?? []
  }

  get pendingRequestId(): string | null {
    const d = this.data as { pending_request_id?: string } | null
    return d?.pending_request_id ?? null
  }
}
