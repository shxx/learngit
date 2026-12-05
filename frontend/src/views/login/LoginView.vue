<script setup lang="ts">
/**
 * 登录页（FE1-02 + HOTE-9 设计稿集成）：
 * 视觉：HOTE-6 已验收设计稿（React 版 57e132e，retest 23/23）按 token 迁移为 Vue 组件；
 *       设计 tokens 以 --h6-* 作用域限定在登录页，不影响 HOTE-4 全局主题色板。
 * 功能：三条通道 ——
 * ① 内部本地账号 + 强制 MFA（两步：1.1 login → 40102/40103；1.2 mfa → 40104 停留重输）
 * ② 外部加盟店账号（1.7 sms-code → 1.8 ext-login）
 * ③ SSO 跳转入口（1.3；Mock 演示 50301 故障兜底，仅保留本地+MFA 入口，AUTH-05 无绕过）
 * 错误码消费：40102/40103 全局 toast（http 层）；40104 停留本页提示；50301 展示故障态横幅。
 * MFA 演示口径：固定 DEMO_MFA_CODE=123456（mock/data.ts 契约不变，保证 40104 负向可演示）。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, type InputInstance } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/api/types'

const BRAND_POINTS = [
  { title: '交接班台账', desc: '班次事务逐项交接，责任到人' },
  { title: '钥匙与物资借还', desc: '全程留痕，去向随时可查' },
  { title: '现金与事件记录', desc: '异常即时上报，处理全程闭环' },
]

const REMEMBER_KEY = 'hsl.login.remembered-account'

function readRememberedAccount(): string {
  try {
    return localStorage.getItem(REMEMBER_KEY) ?? ''
  } catch {
    return ''
  }
}

/** 「记住账号」只存账号，永不存密码；localStorage 不可用（隐私模式）静默降级 */
function saveRememberedAccount(account: string | null): void {
  try {
    if (account) localStorage.setItem(REMEMBER_KEY, account)
    else localStorage.removeItem(REMEMBER_KEY)
  } catch {
    /* ignore */
  }
}

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const activeTab = ref<'internal' | 'external'>('internal')

// ---- 内部账号两步 ----
const account = ref(readRememberedAccount())
const password = ref('')
const mfaCode = ref('')
const step = ref<'credentials' | 'mfa'>('credentials')
const internalSubmitting = ref(false)
const mfaError = ref('')
const remember = ref(true)
const errors = ref<{ account?: string; password?: string }>({})

const accountInput = ref<InputInstance>()
const passwordInput = ref<InputInstance>()
const mfaInput = ref<InputInstance>()

// ---- 外部账号 ----
const extAccount = ref('')
const extSmsCode = ref('')
const extSubmitting = ref(false)
const smsCountdown = ref(0)
let smsTimer: ReturnType<typeof setInterval> | null = null

const mfaUserLabel = computed(() => auth.loginTokenUser?.name ?? '')
const logoutTip = computed(() => {
  switch (auth.logoutReason) {
    case 'expired':
      return '登录已失效，请重新登录'
    case 'frozen':
      return '账号已停用，请联系管理员'
    case 'sso-down':
      return '统一登录暂不可用，请使用本地账号 + MFA 登录'
    default:
      return ''
  }
})

// ---- 设计稿校验口径：失焦校验单字段、输入即清错、提交聚焦第一个错误字段 ----
const validateAccount = (v: string) => (v.trim() ? undefined : '请输入账号')
const validatePassword = (v: string) => (v ? undefined : '请输入密码')

function clearFieldError(field: 'account' | 'password') {
  if (errors.value[field]) errors.value = { ...errors.value, [field]: undefined }
}

function handleForgot() {
  ElMessage.info('请联系系统管理员重置密码，或提交运维工单处理')
}

async function focusFirstError() {
  await nextTick()
  ;(errors.value.account ? accountInput : passwordInput).value?.focus()
}

async function submitInternal() {
  if (internalSubmitting.value) return
  errors.value = {
    account: validateAccount(account.value),
    password: validatePassword(password.value),
  }
  if (errors.value.account || errors.value.password) {
    void focusFirstError()
    return
  }
  internalSubmitting.value = true
  mfaError.value = ''
  try {
    await auth.login(account.value.trim(), password.value)
    saveRememberedAccount(remember.value ? account.value.trim() : null)
    step.value = 'mfa'
    await nextTick()
    mfaInput.value?.focus()
  } catch (e) {
    // 40102/40103 已由 http 层 toast；这里不重复提示
    if (!(e instanceof ApiError)) console.warn(e)
  } finally {
    internalSubmitting.value = false
  }
}

async function submitMfa() {
  if (!/^\d{6}$/.test(mfaCode.value)) {
    mfaError.value = '请输入 6 位数字动态码'
    return
  }
  internalSubmitting.value = true
  mfaError.value = ''
  try {
    await auth.verifyMfa(mfaCode.value.trim())
    await afterLogin()
  } catch (e) {
    // 40104：停留 MFA 页提示重新输入（规范 §3.3）
    if (e instanceof ApiError && e.code === 40104) mfaError.value = e.message
    else if (!(e instanceof ApiError)) console.warn(e)
  } finally {
    internalSubmitting.value = false
  }
}

function backToCredentials() {
  step.value = 'credentials'
  mfaCode.value = ''
  mfaError.value = ''
  auth.loginToken = ''
  auth.loginTokenUser = null
  void nextTick(() => accountInput.value?.focus())
}

function startSmsCountdown() {
  smsCountdown.value = 60
  smsTimer = setInterval(() => {
    smsCountdown.value -= 1
    if (smsCountdown.value <= 0 && smsTimer) {
      clearInterval(smsTimer)
      smsTimer = null
    }
  }, 1000)
}

async function sendSms() {
  if (!extAccount.value.trim()) {
    ElMessage.warning('请输入外部账号')
    return
  }
  try {
    const res = await auth.sendSmsCode(extAccount.value.trim())
    ElMessage.success(`验证码已发送（${res.expires_in ?? 300}s 内有效，Mock 固定 888888）`)
    startSmsCountdown()
  } catch (e) {
    // 42901 退避重试已由 http 层处理；仍失败则不重复提示
    if (!(e instanceof ApiError)) console.warn(e)
  }
}

async function submitExternal() {
  if (!extAccount.value.trim() || !extSmsCode.value.trim()) {
    ElMessage.warning('请输入账号与短信验证码')
    return
  }
  extSubmitting.value = true
  try {
    await auth.extLogin(extAccount.value.trim(), extSmsCode.value.trim())
    await afterLogin()
  } catch (e) {
    // 40102/40103 已由 http 层 toast（防枚举不提示差异）
    if (!(e instanceof ApiError)) console.warn(e)
  } finally {
    extSubmitting.value = false
  }
}

async function afterLogin() {
  auth.logoutReason = ''
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
  await router.replace(redirect)
}

/** SSO 主路径：整页跳转 IdP（1.3）。Mock 环境该请求返回 50301，由 http 层置故障态并回到本页 */
function goSso() {
  window.location.href = auth.ssoEntryUrl()
}

onMounted(async () => {
  await nextTick()
  accountInput.value?.focus()
})

onBeforeUnmount(() => {
  if (smsTimer) clearInterval(smsTimer)
})
</script>

<template>
  <div class="login-page">
    <!-- 品牌区（左 55%，≤1100px 隐藏） -->
    <aside class="brand-pane">
      <div class="brand-top">
        <span class="brand-logo">台</span>
        <div>
          <div class="brand-name">酒店门店台账管理系统</div>
          <div class="brand-name-en">HOTEL STORE LEDGER PLATFORM</div>
        </div>
      </div>
      <div class="brand-main">
        <div class="brand-eyebrow">LEDGER · 门店数字化运营</div>
        <h1 class="brand-slogan">
          让每一家门店<br />
          账清<span class="dot">·</span>事明<span class="dot">·</span>责<span class="accent">清</span>
        </h1>
        <p class="brand-desc">
          覆盖交接班、钥匙、现金、事件与物资的全过程记录，为门店运营留下可追溯的每一笔。
        </p>
        <ul class="brand-points">
          <li v-for="p in BRAND_POINTS" :key="p.title" class="brand-point">
            <el-icon class="brand-point-icon"><CircleCheck /></el-icon>
            <div>
              <div class="brand-point-title">{{ p.title }}</div>
              <div class="brand-point-desc">{{ p.desc }}</div>
            </div>
          </li>
        </ul>
      </div>
      <div class="brand-footer">集团统一门店主数据 · 全过程记录平台</div>
    </aside>

    <!-- 表单区（右 45%，最小 460px） -->
    <main class="form-pane">
      <!-- ≤480px 顶部 88px 渐变品牌横幅，替代左侧品牌区 -->
      <div class="mobile-banner">
        <span class="brand-logo">台</span>
        <div>
          <div class="brand-name">酒店门店台账管理系统</div>
          <div class="brand-name-en">HOTEL STORE LEDGER PLATFORM</div>
        </div>
      </div>

      <div class="mini-brand">
        <span class="mini-brand-logo">台</span>
        <span class="mini-brand-name">门店台账管理系统</span>
      </div>

      <div class="login-body">
        <div class="login-content">
          <div v-if="logoutTip" class="login-tip" role="alert">
            <el-icon class="login-tip-icon"><Warning /></el-icon>
            <span>{{ logoutTip }}</span>
          </div>

          <!-- 通道① + ②：凭证步 -->
          <el-tabs v-if="step === 'credentials'" v-model="activeTab" stretch class="channel-tabs">
            <!-- 通道①：内部账号（设计稿表单） -->
            <el-tab-pane label="内部账号" name="internal">
              <form class="login-form" novalidate @submit.prevent="submitInternal">
                <h2 class="login-title">欢迎回来</h2>
                <p class="login-subtitle">请使用门店账号登录，开始今日的台账工作</p>

                <div class="login-field login-field-first" :class="{ 'has-error': !!errors.account }">
                  <label class="login-label" for="login-account">账号</label>
                  <el-input
                    id="login-account"
                    ref="accountInput"
                    v-model="account"
                    class="login-input"
                    placeholder="请输入工号 / 手机号（Mock：admin）"
                    :disabled="internalSubmitting"
                    autocomplete="username"
                    :aria-invalid="!!errors.account"
                    :aria-describedby="errors.account ? 'login-account-error' : undefined"
                    @input="clearFieldError('account')"
                    @blur="errors.account = validateAccount(account)"
                  >
                    <template #prefix>
                      <el-icon class="login-prefix"><User /></el-icon>
                    </template>
                  </el-input>
                  <!-- 常驻错误占位，防止出错时布局跳动 -->
                  <div id="login-account-error" class="login-error" aria-live="polite">
                    <template v-if="errors.account">
                      <el-icon aria-hidden="true"><Warning /></el-icon>
                      <span>{{ errors.account }}</span>
                    </template>
                  </div>
                </div>

                <div class="login-field" :class="{ 'has-error': !!errors.password }">
                  <label class="login-label" for="login-password">密码</label>
                  <el-input
                    id="login-password"
                    ref="passwordInput"
                    v-model="password"
                    type="password"
                    show-password
                    class="login-input"
                    placeholder="请输入登录密码"
                    :disabled="internalSubmitting"
                    autocomplete="current-password"
                    :aria-invalid="!!errors.password"
                    :aria-describedby="errors.password ? 'login-password-error' : undefined"
                    @input="clearFieldError('password')"
                    @blur="errors.password = validatePassword(password)"
                  >
                    <template #prefix>
                      <el-icon class="login-prefix"><Lock /></el-icon>
                    </template>
                  </el-input>
                  <div id="login-password-error" class="login-error" aria-live="polite">
                    <template v-if="errors.password">
                      <el-icon aria-hidden="true"><Warning /></el-icon>
                      <span>{{ errors.password }}</span>
                    </template>
                  </div>
                </div>

                <div class="options-row">
                  <el-checkbox v-model="remember" class="login-checkbox" :disabled="internalSubmitting">记住账号</el-checkbox>
                  <button type="button" class="forgot-link" @click="handleForgot">忘记密码？</button>
                </div>

                <el-button
                  type="primary"
                  native-type="submit"
                  class="login-submit"
                  :class="{ 'login-submit-loading': internalSubmitting }"
                  :disabled="internalSubmitting || !account.trim() || !password"
                  :aria-busy="internalSubmitting"
                >
                  <span v-if="internalSubmitting" class="login-spinner" aria-hidden="true" />
                  {{ internalSubmitting ? '登录中…' : '登 录' }}
                </el-button>

                <p class="agreement">
                  登录即代表您已阅读并同意<u>《账号使用规范》</u>与<u>《数据保密协议》</u>。
                </p>
              </form>
            </el-tab-pane>

            <!-- 通道②：外部加盟账号 -->
            <el-tab-pane label="外部加盟账号" name="external">
              <form class="login-form ext-form" novalidate @submit.prevent="submitExternal">
                <h2 class="login-title">外部加盟登录</h2>
                <p class="login-subtitle">加盟店账号请使用短信验证码登录</p>

                <div class="login-field login-field-first">
                  <label class="login-label" for="login-ext-account">加盟店账号</label>
                  <el-input
                    id="login-ext-account"
                    v-model="extAccount"
                    class="login-input"
                    placeholder="请输入加盟店账号（Mock：ext01）"
                    :disabled="extSubmitting"
                    autocomplete="username"
                  >
                    <template #prefix>
                      <el-icon class="login-prefix"><User /></el-icon>
                    </template>
                  </el-input>
                </div>

                <div class="login-field">
                  <label class="login-label" for="login-ext-sms">短信验证码</label>
                  <el-input
                    id="login-ext-sms"
                    v-model="extSmsCode"
                    class="login-input"
                    placeholder="6 位短信验证码"
                    :disabled="extSubmitting"
                    maxlength="6"
                    @keyup.enter="submitExternal"
                  >
                    <template #append>
                      <el-button class="sms-send" :disabled="extSubmitting || smsCountdown > 0" @click="sendSms">
                        {{ smsCountdown > 0 ? `${smsCountdown}s 后重发` : '发送验证码' }}
                      </el-button>
                    </template>
                  </el-input>
                </div>

                <el-button
                  type="primary"
                  native-type="submit"
                  class="login-submit ext-submit"
                  :class="{ 'login-submit-loading': extSubmitting }"
                  :disabled="extSubmitting || !extAccount.trim() || !extSmsCode.trim()"
                  :aria-busy="extSubmitting"
                >
                  <span v-if="extSubmitting" class="login-spinner" aria-hidden="true" />
                  {{ extSubmitting ? '登录中…' : '登 录' }}
                </el-button>
              </form>
            </el-tab-pane>
          </el-tabs>

          <!-- 通道①第二步：MFA -->
          <form v-else class="login-form mfa-form" novalidate @submit.prevent="submitMfa">
            <h2 class="login-title">二次验证</h2>
            <p class="login-subtitle">
              身份校验通过<span v-if="mfaUserLabel">：{{ mfaUserLabel }}</span>，请输入 6 位动态码完成登录
            </p>

            <div class="login-field login-field-first" :class="{ 'has-error': !!mfaError }">
              <label class="login-label" for="login-mfa">动态码</label>
              <el-input
                id="login-mfa"
                ref="mfaInput"
                v-model="mfaCode"
                class="login-input mfa-input"
                placeholder="请输入 6 位数字动态码"
                maxlength="6"
                :disabled="internalSubmitting"
                inputmode="numeric"
                autocomplete="one-time-code"
                :aria-invalid="!!mfaError"
                :aria-describedby="mfaError ? 'login-mfa-error' : undefined"
                @input="mfaError = ''"
                @keyup.enter="submitMfa"
              >
                <template #prefix>
                  <el-icon class="login-prefix"><Lock /></el-icon>
                </template>
              </el-input>
              <div id="login-mfa-error" class="login-error" aria-live="polite">
                <template v-if="mfaError">
                  <el-icon aria-hidden="true"><Warning /></el-icon>
                  <span>{{ mfaError }}</span>
                </template>
              </div>
            </div>

            <el-button
              type="primary"
              native-type="submit"
              class="login-submit"
              :class="{ 'login-submit-loading': internalSubmitting }"
              :disabled="internalSubmitting || !mfaCode"
              :aria-busy="internalSubmitting"
            >
              <span v-if="internalSubmitting" class="login-spinner" aria-hidden="true" />
              {{ internalSubmitting ? '验证中…' : '验 证' }}
            </el-button>
            <el-button class="back-btn" :disabled="internalSubmitting" @click="backToCredentials">返回重新登录</el-button>
          </form>

          <!-- 通道③：SSO（Mock 演示 50301 故障兜底；MFA 步不提供第二通道，AUTH-05 无绕过） -->
          <template v-if="step === 'credentials'">
            <div class="divider-row"><span>或</span></div>
            <el-button class="sso-btn" :disabled="internalSubmitting || extSubmitting" @click="goSso">
              <el-icon><Connection /></el-icon>&nbsp;集团 SSO 统一登录
            </el-button>
          </template>

          <p class="login-hint">Mock 演示：admin / Hq@2026 + 动态码 123456；frozen 演示 40103 停用；ext01 / 888888 演示外部登录</p>
        </div>
      </div>

      <div class="login-footer">© 2026 酒店门店台账管理系统 · v1.0.0</div>
    </main>
  </div>
</template>

<style scoped>
/* ==========================================================
   HOTE-6 设计稿 tokens（作用域限定登录页，与主应用 HOTE-4 主题隔离）
   来源：React 设计稿实现 src/styles/global.css @57e132e（HOTE-6 retest 23/23）
   ========================================================== */
.login-page {
  --h6-primary: #2563eb;
  --h6-primary-hover: #1d4ed8;
  --h6-primary-active: #1e40af;
  --h6-primary-disabled-bg: #a9c0f5;
  --h6-primary-ring: rgba(37, 99, 235, 0.14);
  --h6-navy-900: #0a1f44;
  --h6-navy-600: #10316b;
  --h6-navy-400: #1c4fa8;
  --h6-navy-banner-end: #143b80;
  --h6-gold: #e7b865;
  --h6-text-title: #0f172a;
  --h6-text-body: #475569;
  --h6-text-muted: #94a3b8;
  --h6-text-label: #334155;
  --h6-border: #cbd5e1;
  --h6-bg-page: #f8fafc;
  --h6-bg-canvas-mobile: #e2e8f0;
  --h6-error: #dc2626;
  --h6-error-ring: rgba(220, 38, 38, 0.12);
  --h6-warning: #d97706;
  --h6-radius: 10px;
  --h6-control-h: 44px;
  --h6-form-w: 400px;
  --h6-brand-split: 55%;
  --h6-transition-fast: 150ms ease;

  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  background: var(--h6-bg-page);
}

/* 移动端横幅默认隐藏（≤480px 时启用），规则须位于媒体查询之前 */
.mobile-banner {
  display: none;
}

/* ---------- 品牌区 ---------- */
.brand-pane {
  width: var(--h6-brand-split);
  min-width: 0;
  display: flex;
  flex-direction: column;
  color: #fff;
  overflow: hidden;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    radial-gradient(800px 480px at 6% 100%, rgba(255, 255, 255, 0.1), transparent 60%),
    radial-gradient(900px 500px at 100% 0%, rgba(255, 255, 255, 0.08), transparent 55%),
    linear-gradient(155deg, var(--h6-navy-900) 0%, var(--h6-navy-600) 55%, var(--h6-navy-400) 100%);
  background-size: 176px 176px, 176px 176px, auto, auto, auto;
}

.brand-top {
  padding: 56px 64px 0;
  display: flex;
  align-items: center;
  gap: 16px;
  flex-shrink: 0;
}

.brand-logo {
  width: 42px;
  height: 42px;
  border-radius: var(--h6-radius);
  display: grid;
  place-items: center;
  font-size: 20px;
  font-weight: 600;
  color: var(--h6-gold);
  background: rgba(231, 184, 101, 0.12);
  border: 1px solid rgba(231, 184, 101, 0.45);
  flex-shrink: 0;
}

.brand-name {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.02em;
  line-height: 1.4;
}

.brand-name-en {
  margin-top: 4px;
  font-size: 11px;
  letter-spacing: 0.22em;
  color: rgba(255, 255, 255, 0.55);
}

.brand-main {
  margin-top: auto;
  padding: 0 80px 0 64px;
}

.brand-eyebrow {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--h6-gold);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.08em;
}

.brand-eyebrow::before {
  content: '';
  width: 24px;
  height: 2px;
  border-radius: 1px;
  background: var(--h6-gold);
}

.brand-slogan {
  margin: 18px 0 0;
  font-size: 38px;
  line-height: 1.25;
  font-weight: 700;
  letter-spacing: 0.01em;
}

.brand-slogan .dot {
  margin: 0 10px;
}

.brand-slogan .accent {
  color: var(--h6-gold);
}

.brand-desc {
  margin: 20px 0 0;
  max-width: 560px;
  font-size: 15px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.78);
}

.brand-points {
  margin: 40px 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.brand-point {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.brand-point-icon {
  font-size: 20px;
  margin-top: 1px;
  color: var(--h6-gold);
}

.brand-point-title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
}

.brand-point-desc {
  margin-top: 4px;
  font-size: 13px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.6);
}

.brand-footer {
  padding: 52px 64px 48px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.45);
  flex-shrink: 0;
}

/* ---------- 表单区 ---------- */
.form-pane {
  flex: 1;
  min-width: 460px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--h6-bg-page);
}

.mini-brand {
  position: absolute;
  top: 32px;
  left: 40px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.mini-brand-logo {
  width: 36px;
  height: 36px;
  border-radius: var(--h6-radius);
  background: var(--h6-primary);
  color: #fff;
  display: grid;
  place-items: center;
  font-size: 17px;
  font-weight: 600;
}

.mini-brand-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--h6-text-label);
}

.login-body {
  padding: 96px 40px;
  width: 100%;
}

.login-content {
  width: var(--h6-form-w);
  max-width: 100%;
  margin: 0 auto;
}

/* 会话失效提示（40101/40103/50301 回跳），设计稿外功能态，用设计警告色 */
.login-tip {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 14px;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(217, 119, 6, 0.08);
  border: 1px solid rgba(217, 119, 6, 0.3);
  color: #92400e;
  font-size: 13px;
  line-height: 1.5;
}

.login-tip-icon {
  font-size: 15px;
  margin-top: 2px;
  color: var(--h6-warning);
  flex-shrink: 0;
}

/* ---------- 通道 Tabs（功能扩展，按设计 tokens 弱化处理） ---------- */
.channel-tabs :deep(.el-tabs__header) {
  margin: 0 0 24px;
}

.channel-tabs :deep(.el-tabs__nav-wrap::after) {
  height: 1px;
  background: var(--h6-border);
}

.channel-tabs :deep(.el-tabs__item) {
  color: var(--h6-text-body);
  font-size: 14px;
}

.channel-tabs :deep(.el-tabs__item:hover),
.channel-tabs :deep(.el-tabs__item.is-active) {
  color: var(--h6-primary);
}

.channel-tabs :deep(.el-tabs__active-bar) {
  background: var(--h6-primary);
}

/* ---------- 表单排版 ---------- */
.login-form {
  width: 100%;
}

.login-title {
  margin: 0;
  font-size: 26px;
  line-height: 1.3;
  font-weight: 700;
  color: var(--h6-text-title);
}

.login-subtitle {
  margin: 10px 0 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--h6-text-body);
}

.login-field-first {
  margin-top: 33px;
}

.login-label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--h6-text-label);
}

/* 错误占位（4px 间距 + 16px 行高 ≈ 字段间 20px），错误文案在其中显示，防布局跳动 */
.login-error {
  margin-top: 4px;
  min-height: 16px;
  font-size: 12px;
  line-height: 16px;
  color: var(--h6-error);
  display: flex;
  align-items: center;
  gap: 4px;
}

/* ---------- 输入框（高 44 / 圆角 10 / 左图标 18px） ---------- */
.login-input :deep(.el-input__wrapper) {
  height: var(--h6-control-h);
  padding: 0 14px;
  border-radius: var(--h6-radius);
  background: #fff;
  box-shadow: 0 0 0 1px var(--h6-border) inset;
  transition: box-shadow var(--h6-transition-fast);
}

.login-input :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px var(--h6-primary) inset;
}

.login-input :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px var(--h6-primary) inset, 0 0 0 3px var(--h6-primary-ring);
}

.login-input :deep(.el-input__inner) {
  height: 100%;
  color: var(--h6-text-title);
}

.login-input :deep(.el-input__inner::placeholder) {
  color: var(--h6-text-muted);
}

.login-input :deep(.el-input__prefix .el-icon),
.login-input :deep(.el-input__suffix .el-icon) {
  font-size: 18px;
  color: var(--h6-text-muted);
}

.login-prefix {
  transition: color var(--h6-transition-fast);
}

/* 输入中：左图标变蓝（focus 光环同步） */
.login-field:focus-within :deep(.login-prefix) {
  color: var(--h6-primary);
}

/* 校验错误：边框/图标变红，焦点光环转红 */
.login-field.has-error :deep(.el-input__wrapper),
.login-field.has-error :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px var(--h6-error) inset;
}

.login-field.has-error :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px var(--h6-error) inset, 0 0 0 3px var(--h6-error-ring);
}

.login-field.has-error :deep(.login-prefix) {
  color: var(--h6-error);
}

/* 禁用态 */
.login-input :deep(.el-input.is-disabled .el-input__wrapper) {
  background: var(--h6-bg-page);
  box-shadow: 0 0 0 1px var(--h6-border) inset;
  cursor: not-allowed;
}

.login-input :deep(.el-input.is-disabled .el-input__inner) {
  color: var(--h6-text-muted);
  -webkit-text-fill-color: var(--h6-text-muted);
}

/* MFA 动态码：6 位居中宽字距 */
.mfa-input :deep(.el-input__inner) {
  letter-spacing: 8px;
  text-align: center;
  font-size: 18px;
}

/* 外部通道短信验证码追加按钮 */
.ext-form :deep(.el-input-group__append) {
  background: #fff;
  box-shadow: 0 0 0 1px var(--h6-border) inset;
  border-radius: 0 var(--h6-radius) var(--h6-radius) 0;
  padding: 0;
}

.sms-send {
  height: 42px;
  border: none;
  border-radius: 0 var(--h6-radius) var(--h6-radius) 0;
  --el-button-text-color: var(--h6-primary);
  --el-button-hover-text-color: var(--h6-primary-hover);
  --el-button-hover-bg-color: transparent;
  --el-button-hover-border-color: transparent;
}

/* ---------- 记住账号 / 忘记密码 ---------- */
.options-row {
  margin-top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.login-checkbox {
  height: auto;
  --el-checkbox-checked-bg-color: var(--h6-primary);
  --el-checkbox-checked-input-border-color: var(--h6-primary);
  --el-checkbox-input-border-color-hover: var(--h6-primary);
}

.login-checkbox :deep(.el-checkbox__label) {
  font-size: 14px;
  color: var(--h6-text-label);
}

.forgot-link {
  padding: 0;
  border: none;
  background: none;
  font-size: 14px;
  line-height: 22px;
  color: var(--h6-primary);
  cursor: pointer;
  transition: color var(--h6-transition-fast);
}

.forgot-link:hover {
  color: var(--h6-primary-hover);
}

.forgot-link:active {
  color: var(--h6-primary-active);
}

/* ---------- 主按钮（宽 100% / 高 44 / 圆角 10） ---------- */
.login-submit {
  margin: 18px 0 0;
  margin-left: 0;
  width: 100%;
  height: var(--h6-control-h);
  border-radius: var(--h6-radius);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.06em;
  transition: background var(--h6-transition-fast), box-shadow var(--h6-transition-fast),
    transform var(--h6-transition-fast);
}

.login-submit.el-button--primary {
  --el-button-bg-color: var(--h6-primary);
  --el-button-border-color: var(--h6-primary);
  --el-button-hover-bg-color: var(--h6-primary-hover);
  --el-button-hover-border-color: var(--h6-primary-hover);
  --el-button-active-bg-color: var(--h6-primary-active);
  --el-button-active-border-color: var(--h6-primary-active);
  --el-button-disabled-bg-color: var(--h6-primary-disabled-bg);
  --el-button-disabled-border-color: var(--h6-primary-disabled-bg);
}

/* Hover：#1D4ED8 + 投影 */
.login-submit.el-button--primary:not(.is-disabled):hover {
  box-shadow: 0 2px 8px rgba(29, 78, 216, 0.28);
}

/* Active：#1E40AF + scale .99 */
.login-submit.el-button--primary:not(.is-disabled):active {
  transform: scale(0.99);
}

/* 提交加载中：#1D4ED8 85% 不透明 + 白色 spinner（16px/2px） */
.login-submit.el-button--primary.login-submit-loading {
  background: rgba(29, 78, 216, 0.85);
  border-color: rgba(29, 78, 216, 0.85);
}

.login-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
  border-radius: 50%;
  display: inline-block;
  margin-right: 8px;
  vertical-align: -3px;
  animation: h6-spin 0.8s linear infinite;
}

@keyframes h6-spin {
  to {
    transform: rotate(360deg);
  }
}

/* MFA 返回按钮 */
.back-btn {
  margin: 10px 0 0;
  margin-left: 0;
  width: 100%;
  height: var(--h6-control-h);
  border-radius: var(--h6-radius);
  --el-button-text-color: var(--h6-text-label);
  --el-button-border-color: var(--h6-border);
  --el-button-hover-text-color: var(--h6-primary);
  --el-button-hover-border-color: var(--h6-primary);
  --el-button-hover-bg-color: #fff;
}

/* ---------- 协议提示 / 分隔 / SSO / 演示提示 / 页脚 ---------- */
.agreement {
  margin: 12px 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--h6-text-muted);
  text-align: center;
}

.agreement u {
  text-underline-offset: 2px;
}

.ext-submit {
  margin-top: 24px;
}

.divider-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 20px 0 12px;
  color: var(--h6-text-muted);
  font-size: 12px;
}

.divider-row::before,
.divider-row::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--h6-border);
}

.sso-btn {
  width: 100%;
  height: var(--h6-control-h);
  border-radius: var(--h6-radius);
  margin-left: 0;
  --el-button-text-color: var(--h6-text-label);
  --el-button-border-color: var(--h6-border);
  --el-button-hover-text-color: var(--h6-primary);
  --el-button-hover-border-color: var(--h6-primary);
  --el-button-hover-bg-color: #fff;
  --el-button-active-text-color: var(--h6-primary-active);
  --el-button-active-border-color: var(--h6-primary-active);
}

.login-hint {
  margin: 14px 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--h6-text-muted);
  text-align: center;
}

.login-footer {
  position: absolute;
  bottom: 28px;
  left: 0;
  right: 0;
  text-align: center;
  font-size: 12px;
  color: var(--h6-text-muted);
}

/* ---------- 断点：≤1100px 单栏（仅表单区） ---------- */
@media (max-width: 1100px) {
  .brand-pane {
    display: none;
  }

  .form-pane {
    min-width: 0;
    width: 100%;
  }
}

/* ---------- 断点：≤480px 88px 渐变品牌横幅 + 圆角卡片 ---------- */
@media (max-width: 480px) {
  .login-page {
    padding: 24px;
    background: var(--h6-bg-canvas-mobile);
  }

  .form-pane {
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
    min-height: calc(100vh - 48px);
    min-height: calc(100dvh - 48px);
    border-radius: 16px;
    overflow: hidden;
    background: var(--h6-bg-page);
    box-shadow: 0 12px 32px rgba(15, 23, 42, 0.1);
  }

  .mobile-banner {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 88px;
    padding: 0 24px;
    flex-shrink: 0;
    color: #fff;
    background-image: linear-gradient(96deg, var(--h6-navy-900) 0%, var(--h6-navy-banner-end) 100%);
  }

  .mobile-banner .brand-logo {
    width: 36px;
    height: 36px;
    font-size: 17px;
  }

  .mobile-banner .brand-name {
    font-size: 14px;
  }

  .mobile-banner .brand-name-en {
    margin-top: 2px;
    font-size: 10px;
    letter-spacing: 0.18em;
  }

  .mini-brand {
    display: none;
  }

  .login-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: 24px;
  }

  .login-content {
    width: 100%;
  }

  .login-footer {
    position: static;
    margin-top: auto;
    padding-top: 24px;
  }

  /* DEF-01：防 iOS 聚焦自动缩放，输入字号 16px；placeholder 维持 14px */
  .login-input :deep(input) {
    font-size: 16px;
  }

  .login-input :deep(input::placeholder) {
    font-size: 14px;
  }
}
</style>
