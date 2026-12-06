<script setup lang="ts">
/**
 * 登录页（FE1-02 + HOTE-14）：四条通道 ——
 * ① 内部本地账号 + 强制 MFA（两步：1.1 login → 40102/40103；1.2 mfa → 40104 停留重输）
 * ② 外部加盟店账号（1.7 sms-code → 1.8 ext-login）
 * ③ SSO 跳转入口（1.3；Mock 演示 50301 故障兜底，仅保留本地+MFA 入口，AUTH-05 无绕过）
 * ④ 飞书三方登录（HOTE-14 7.1/7.2；整页跳转授权 → 回调页换登录态；与集团 SSO 同一「或」分割线之下）
 *
 * 错误码消费：40102/40103 全局 toast（http 层）；40104 停留本页提示；50301 展示故障态横幅；
 * 飞书回调结果由回调页经 query.feishu_error 带回，按 feishu-feedback.ts 映射就地展示 el-alert（与 logoutTip 互斥）。
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/api/types'
import feishuLogoUrl from '@/assets/feishu-logo.svg'
import { feedbackFromQuery, type FeishuFeedbackType } from './feishu-feedback'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const activeTab = ref<'internal' | 'external'>('internal')

// ---- 内部账号两步 ----
const account = ref('')
const password = ref('')
const mfaCode = ref('')
const step = ref<'credentials' | 'mfa'>('credentials')
const internalSubmitting = ref(false)
const mfaError = ref('')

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

/**
 * HOTE-14 飞书回调结果提示条：读 query.feishu_error（回调页传入），与设计稿 4 类文案一致。
 * 与 logoutTip 互斥、同一位置；优先级「飞书回调结果 > logoutTip」（设计稿 §交互逻辑 6）。
 */
const activeAlert = computed<{ type: FeishuFeedbackType; text: string } | null>(() => {
  const feishu = feedbackFromQuery(route.query.feishu_error)
  if (feishu) return feishu
  const tip = logoutTip.value
  return tip ? { type: 'warning', text: tip } : null
})

/** 飞书入口点击后至整页跳转前的 loading，防重复点击（设计稿 §核心组件 1 四态） */
const feishuRedirecting = ref(false)

async function submitInternal() {
  if (!account.value || !password.value) {
    ElMessage.warning('请输入账号与密码')
    return
  }
  internalSubmitting.value = true
  mfaError.value = ''
  try {
    await auth.login(account.value.trim(), password.value)
    step.value = 'mfa'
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

/**
 * HOTE-14 飞书登录入口（7.1）：整页跳转后端 /v1/auth/feishu/authorize → 302 飞书授权页。
 * 不做 XHR、不在前端生成/校验 state（门禁裁决 1：服务端生成 + 原子一次性消费）。
 * redirect_url 取当前登录页回跳目标，仅传本站相对路径（契约 D5 防开放跳转，非法由后端 40001 拒绝）。
 * 真实联调由后端 302 到 accounts.feishu.cn；Mock 由契约 Mock 302 直接回跳本站回调页，二者 URL 一致。
 */
function goFeishu() {
  if (feishuRedirecting.value) return
  const raw = route.query.redirect
  const redirect = typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//') ? raw : undefined
  feishuRedirecting.value = true
  window.location.href = auth.feishuEntryUrl(redirect)
}

onBeforeUnmount(() => {
  if (smsTimer) clearInterval(smsTimer)
})
</script>

<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-brand">
        <div class="logo">锦</div>
        <div class="brand-text">
          <h2>门店台账管理系统</h2>
          <p class="sub">STORE LEDGER · 统一门店主数据与全过程记录平台</p>
        </div>
      </div>

      <!-- 飞书回调结果 / 登录失效提示：同一位置、互斥展示（飞书回调优先），不自动关闭、不阻断表单 -->
      <el-alert
        v-if="activeAlert"
        :title="activeAlert.text"
        :type="activeAlert.type"
        show-icon
        :closable="false"
        class="login-alert"
        role="alert"
      />

      <el-tabs v-model="activeTab" stretch>
        <el-tab-pane label="内部账号" name="internal">
          <template v-if="step === 'credentials'">
            <el-form label-position="top" @submit.prevent="submitInternal">
              <el-form-item label="账号">
                <el-input v-model="account" placeholder="受控账号（Mock：admin / frozen）" autocomplete="username" />
              </el-form-item>
              <el-form-item label="密码">
                <el-input v-model="password" type="password" show-password placeholder="Mock：Hq@2026" autocomplete="current-password" @keyup.enter="submitInternal" />
              </el-form-item>
              <el-button type="primary" class="login-btn" :loading="internalSubmitting" @click="submitInternal">登 录</el-button>
            </el-form>
          </template>

          <template v-else>
            <el-result icon="success" :title="`身份校验通过：${mfaUserLabel}`" sub-title="请输入动态码完成二次验证" class="mfa-result" />
            <el-form label-position="top" @submit.prevent="submitMfa">
              <el-form-item label="动态码（6 位）" :error="mfaError || undefined">
                <el-input v-model="mfaCode" maxlength="6" placeholder="Mock：123456" class="mfa-input" @keyup.enter="submitMfa" />
              </el-form-item>
              <el-button type="primary" class="login-btn" :loading="internalSubmitting" @click="submitMfa">验 证</el-button>
              <el-button class="login-btn" @click="backToCredentials">返回重新登录</el-button>
            </el-form>
          </template>
        </el-tab-pane>

        <el-tab-pane label="外部加盟账号" name="external">
          <el-form label-position="top" @submit.prevent="submitExternal">
            <el-form-item label="加盟店账号">
              <el-input v-model="extAccount" placeholder="Mock：ext01" autocomplete="username" />
            </el-form-item>
            <el-form-item label="短信验证码">
              <div class="sms-row">
                <el-input v-model="extSmsCode" placeholder="Mock：888888" @keyup.enter="submitExternal" />
                <el-button :disabled="smsCountdown > 0" @click="sendSms">
                  {{ smsCountdown > 0 ? `${smsCountdown}s 后重发` : '发送验证码' }}
                </el-button>
              </div>
            </el-form-item>
            <el-button type="primary" class="login-btn" :loading="extSubmitting" @click="submitExternal">登 录</el-button>
          </el-form>
        </el-tab-pane>
      </el-tabs>

      <el-divider class="divider">或</el-divider>
      <!-- HOTE-14 飞书登录入口：与集团 SSO 同一「或」分割线之下、同级并列，不新增第二条分割线 -->
      <el-button
        class="login-btn feishu-login-btn"
        plain
        :loading="feishuRedirecting"
        @click="goFeishu"
      >
        <img :src="feishuLogoUrl" alt="飞书" class="feishu-logo" />
        <span>飞书登录</span>
      </el-button>
      <el-button class="login-btn" plain @click="goSso">
        <el-icon><Connection /></el-icon>&nbsp;集团 SSO 统一登录
      </el-button>

      <p class="login-hint">Mock 演示：admin/Hq@2026 + 动态码 123456；frozen 账号演示 40103；ext01/888888 演示外部登录</p>
    </div>

    <p class="login-foot">集团主数据 · 可信台账</p>
  </div>
</template>

<style scoped>
/* 海军蓝主视觉 + 黄铜金描线（HOTE-4 令牌） */
.login-page {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  padding: 32px 16px;
  background:
    radial-gradient(1200px 500px at 20% -10%, rgba(22, 104, 220, 0.25), transparent 60%),
    linear-gradient(160deg, var(--navy-1) 0%, var(--navy-2) 78%, #0f2a4b 100%);
  position: relative;
}
.login-page::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent 6%, var(--brass) 30%, var(--brass) 70%, transparent 94%);
  opacity: 0.85;
}
.login-card {
  width: 400px;
  max-width: 100%;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--r-xl);
  box-shadow: var(--sh-3);
  padding: 26px 26px 20px;
}
.login-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}
.login-brand .logo {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: linear-gradient(135deg, #1e5fa8, #0c3c74);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 700;
  font-size: 17px;
  box-shadow: inset 0 0 0 1px rgba(201, 164, 92, 0.55), 0 2px 6px rgba(0, 0, 0, 0.3);
  flex: none;
}
.login-brand h2 {
  margin: 0;
  font-size: 17px;
  color: var(--text-1);
  letter-spacing: -0.01em;
}
.sub {
  color: var(--text-3);
  font-size: 11px;
  margin: 3px 0 0;
  letter-spacing: 0.04em;
}
.login-alert {
  margin-bottom: 8px;
}
.login-btn {
  width: 100%;
  margin-top: 4px;
  margin-left: 0;
}
.login-btn + .login-btn {
  margin-left: 0;
  margin-top: 10px;
}
/* ---- HOTE-14 飞书登录入口（设计稿 §核心组件 1：44px / 圆角 10 / 100% 宽 / logo 18 / 间距 8 / 12） ----
   全部尺寸与颜色引用现有基线令牌，不引入新风格；飞书品牌原色仅存在于官方 SVG 资源内。 */
.feishu-login-btn.login-btn {
  height: 44px;
  border-radius: var(--r-md);
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.02em;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: background-color var(--d1) var(--ease), border-color var(--d1) var(--ease),
    color var(--d1) var(--ease), transform var(--d1) var(--ease);
}
.feishu-login-btn .feishu-logo {
  width: 18px;
  height: 18px;
  flex: none;
  display: block;
}
/* 与「集团 SSO」按钮间距 12px（设计稿 §4.1 按钮组间距） */
.feishu-login-btn.login-btn + .login-btn {
  margin-top: 12px;
}
/* hover：主色淡底 + 主色边/字（不引入飞书色到系统界面） */
.feishu-login-btn:hover:not(.is-loading),
.feishu-login-btn:focus-visible:not(.is-loading) {
  background: var(--primary-bg);
  border-color: var(--primary);
  color: var(--primary);
}
/* focus 无障碍：外层焦点环 */
.feishu-login-btn:focus-visible {
  outline: none;
  box-shadow: var(--ring);
}
/* active：轻微缩放 */
.feishu-login-btn:active:not(.is-loading) {
  transform: scale(0.99);
}
@media (prefers-reduced-motion: reduce) {
  .feishu-login-btn.login-btn {
    transition: none;
  }
  .feishu-login-btn:active:not(.is-loading) {
    transform: none;
  }
}
@media (max-width: 480px) {
  /* 移动端：沿用 100% 宽 / 44 高 / 圆角 10，文案 14px 不换行，提示条 100% 宽自动换行 */
  .feishu-login-btn.login-btn {
    font-size: 14px;
  }
}
.mfa-input :deep(input) {
  letter-spacing: 8px;
  text-align: center;
  font-size: 18px;
}
.mfa-result :deep(.el-result__title) {
  font-size: 16px;
}
.sms-row {
  display: flex;
  gap: 8px;
  width: 100%;
}
.divider {
  margin: 12px 0;
}
.login-hint {
  color: var(--text-3);
  font-size: 12px;
  text-align: center;
  margin: 10px 0 0;
  line-height: 1.6;
}
.login-foot {
  color: #6e86a3;
  font-size: 11px;
  letter-spacing: 0.18em;
  margin: 0;
}
</style>
