<script setup lang="ts">
/**
 * 登录页（React src/pages/login/LoginPage.tsx 用 Vue3 重写 + 原 Vue 三通道 + HOTE-14 飞书登录）：
 * ① 主入口「账号密码登录」：React 版 UI 与交互——品牌区/表单区双栏、字段失焦校验、
 *    记住账号回填、加载中 spinner、忘记密码提示，mock 登录 SH0136/123456（services/auth.ts）。
 * ② 原 Vue 能力保留：内部账号 + 强制 MFA（1.1→1.2）、外部加盟账号短信登录（1.7→1.8）、SSO 入口。
 * ③ 飞书三方登录（HOTE-14 7.1/7.2；整页跳转授权 → 回调页换登录态；与集团 SSO 同一「或」分割线之下）。
 *
 * 错误码消费：40102/40103 全局 toast（http 层）；40104 停留本页提示；50301 展示故障态横幅；
 * 飞书回调结果由回调页经 query.feishu_error 带回，按 feishu-feedback.ts 映射就地展示 el-alert（与 logoutTip 互斥）。
 * 设计令牌：--lb-* 兼容层（styles/legacy-brand.css）全部别名到 main.scss 的 HOTE-10 公开令牌（唯一来源）。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/api/types'
import feishuLogoUrl from '@/assets/feishu-logo.svg'
import { feedbackFromQuery, type FeishuFeedbackType } from './feishu-feedback'
import { getRememberedAccount, mockLogin, saveRememberedAccount } from '@/services/auth'
import '@/styles/legacy-brand.css'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const BRAND_POINTS = [
  { title: '交接班台账', desc: '班次事务逐项交接，责任到人' },
  { title: '钥匙与物资借还', desc: '全程留痕，去向随时可查' },
  { title: '现金与事件记录', desc: '异常即时上报，处理全程闭环' },
]

// ---- ① React 版：账号密码登录（主入口） ----
const account = ref(getRememberedAccount())
const password = ref('')
const remember = ref(true)
const errors = ref<{ account?: string; password?: string }>({})
const loading = ref(false)
// el-input 组件实例（暴露 focus()），对应 React 版 InputRef
type InputInstance = { focus: () => void }
const accountRef = ref<InputInstance | null>(null)
const passwordRef = ref<InputInstance | null>(null)

const validateAccount = (v: string) => (v.trim() ? '' : '请输入账号')
const validatePassword = (v: string) => (v ? '' : '请输入密码')

function onAccountInput() {
  if (errors.value.account) errors.value.account = undefined
}
function onPasswordInput() {
  if (errors.value.password) errors.value.password = undefined
}
function onAccountBlur() {
  errors.value.account = validateAccount(account.value)
}
function onPasswordBlur() {
  errors.value.password = validatePassword(password.value)
}
function onForgot() {
  ElMessage.info('请联系系统管理员重置密码，或提交运维工单处理')
}

const canSubmit = computed(() => !!account.value.trim() && !!password.value && !loading.value)

async function submitPasswordLogin() {
  if (loading.value) return // 防重复提交
  const next = { account: validateAccount(account.value), password: validatePassword(password.value) }
  errors.value = next
  if (next.account || next.password) {
    await nextTick()
    ;(next.account ? accountRef : passwordRef).value?.focus()
    return
  }
  loading.value = true
  try {
    const result = await mockLogin(account.value.trim(), password.value)
    saveRememberedAccount(remember.value ? account.value.trim() : null)
    await afterLogin({ name: result.name, storeName: result.storeName })
  } catch (err) {
    // 失败 toast，保留输入内容不清空
    ElMessage.error(err instanceof Error ? err.message : '登录失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

// ---- ② 原 Vue 三通道能力（保留） ----
const activeTab = ref<'mfa' | 'external'>('mfa')
const mfaAccount = ref('')
const mfaPassword = ref('')
const mfaCode = ref('')
const step = ref<'credentials' | 'mfa'>('credentials')
const mfaSubmitting = ref(false)
const mfaError = ref('')
const extAccount = ref('')
const extSmsCode = ref('')
const extSubmitting = ref(false)
const smsCountdown = ref(0)
let smsTimer: ReturnType<typeof setInterval> | null = null

const mfaUserLabel = computed(() => auth.loginTokenUser?.name ?? '')
const logoutTip = computed(() => {
  switch (auth.logoutReason) {
    case 'expired': return '登录已失效，请重新登录'
    case 'frozen': return '账号已停用，请联系管理员'
    case 'sso-down': return '统一登录暂不可用，请使用本地账号 + MFA 登录'
    default: return ''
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
  if (!mfaAccount.value || !mfaPassword.value) {
    ElMessage.warning('请输入账号与密码')
    return
  }
  mfaSubmitting.value = true
  mfaError.value = ''
  try {
    await auth.login(mfaAccount.value.trim(), mfaPassword.value)
    step.value = 'mfa'
  } catch (e) {
    if (!(e instanceof ApiError)) console.warn(e)
  } finally {
    mfaSubmitting.value = false
  }
}

async function submitMfa() {
  if (!/^\d{6}$/.test(mfaCode.value)) {
    mfaError.value = '请输入 6 位数字动态码'
    return
  }
  mfaSubmitting.value = true
  mfaError.value = ''
  try {
    await auth.verifyMfa(mfaCode.value.trim())
    await afterLogin()
  } catch (e) {
    if (e instanceof ApiError && e.code === 40104) mfaError.value = e.message
    else if (!(e instanceof ApiError)) console.warn(e)
  } finally {
    mfaSubmitting.value = false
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
    if (!(e instanceof ApiError)) console.warn(e)
  } finally {
    extSubmitting.value = false
  }
}

/** 登录成功回跳：默认工作台（对齐 React /workbench），支持 ?redirect= 指定 */
async function afterLogin(loginState?: { name: string; storeName: string }) {
  auth.logoutReason = ''
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/workbench'
  await router.replace({ path: redirect, state: loginState })
}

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

onMounted(() => {
  accountRef.value?.focus() // 进入页面默认聚焦账号框
})
onBeforeUnmount(() => {
  if (smsTimer) clearInterval(smsTimer)
})
</script>

<template>
  <div class="login-page">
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
          让每一家门店
          <br />
          账清<span class="dot">·</span>事明<span class="dot">·</span>责<span class="accent">清</span>
        </h1>
        <p class="brand-desc">
          覆盖交接班、钥匙、现金、事件与物资的全过程记录，为门店运营留下可追溯的每一笔。
        </p>
        <ul class="brand-points">
          <li v-for="p in BRAND_POINTS" :key="p.title" class="brand-point">
            <el-icon class="brand-point-icon"><CircleCheckFilled /></el-icon>
            <div>
              <div class="brand-point-title">{{ p.title }}</div>
              <div class="brand-point-desc">{{ p.desc }}</div>
            </div>
          </li>
        </ul>
      </div>
      <div class="brand-footer">集团统一门店主数据 · 全过程记录平台</div>
    </aside>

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

      <div class="login-body">
        <form class="login-form" novalidate @submit.prevent="submitPasswordLogin">
          <h2 class="login-title">欢迎回来</h2>
          <p class="login-subtitle">请使用门店账号登录，开始今日的台账工作</p>

          <div class="login-field login-field-first">
            <label class="login-label" for="login-account">账号</label>
            <el-input
              id="login-account"
              ref="accountRef"
              v-model="account"
              class="login-input"
              :class="{ 'is-error': !!errors.account }"
              placeholder="请输入工号 / 手机号"
              :disabled="loading"
              autocomplete="username"
              :aria-invalid="!!errors.account"
              @input="onAccountInput"
              @blur="onAccountBlur"
              @keyup.enter="submitPasswordLogin"
            >
              <template #prefix><el-icon class="login-prefix"><User /></el-icon></template>
            </el-input>
            <div id="login-account-error" class="login-error">
              <template v-if="errors.account">
                <el-icon aria-hidden="true"><WarningFilled /></el-icon>
                <span>{{ errors.account }}</span>
              </template>
            </div>
          </div>

          <div class="login-field">
            <label class="login-label" for="login-password">密码</label>
            <el-input
              id="login-password"
              ref="passwordRef"
              v-model="password"
              class="login-input"
              :class="{ 'is-error': !!errors.password }"
              type="password"
              show-password
              placeholder="请输入登录密码"
              :disabled="loading"
              autocomplete="current-password"
              :aria-invalid="!!errors.password"
              @input="onPasswordInput"
              @blur="onPasswordBlur"
              @keyup.enter="submitPasswordLogin"
            >
              <template #prefix><el-icon class="login-prefix"><Lock /></el-icon></template>
            </el-input>
            <div id="login-password-error" class="login-error">
              <template v-if="errors.password">
                <el-icon aria-hidden="true"><WarningFilled /></el-icon>
                <span>{{ errors.password }}</span>
              </template>
            </div>
          </div>

          <div class="options-row">
            <el-checkbox v-model="remember" class="login-checkbox" :disabled="loading">记住账号</el-checkbox>
            <button type="button" class="forgot-link" @click="onForgot">忘记密码？</button>
          </div>

          <button
            type="submit"
            class="login-submit"
            :class="{ 'login-submit-loading': loading }"
            :disabled="!canSubmit"
            :aria-busy="loading"
          >
            <template v-if="loading"><span class="login-spinner" aria-hidden="true" />登录中…</template>
            <template v-else>登 录</template>
          </button>

          <p class="agreement">登录即代表您已阅读并同意<u>《账号使用规范》</u>与<u>《数据保密协议》</u>。</p>
        </form>

        <!-- 三方登录入口：常驻可见，与「更多登录方式」折叠区平级 -->
        <el-divider class="divider">或</el-divider>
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

        <!-- 原 Vue 三通道能力（保留，折叠在下方，避免干扰主入口） -->
        <el-collapse class="advanced-login">
          <el-collapse-item title="更多登录方式（内部 MFA / 外部加盟 / SSO）" name="advanced">
            <el-alert v-if="logoutTip" :title="logoutTip" type="warning" show-icon :closable="false" class="login-alert" />
            <el-tabs v-model="activeTab" stretch>
              <el-tab-pane label="内部账号 + MFA" name="mfa">
                <template v-if="step === 'credentials'">
                  <el-form label-position="top" @submit.prevent="submitInternal">
                    <el-form-item label="账号">
                      <el-input v-model="mfaAccount" placeholder="受控账号（Mock：admin / frozen）" autocomplete="username" />
                    </el-form-item>
                    <el-form-item label="密码">
                      <el-input v-model="mfaPassword" type="password" show-password placeholder="Mock：Hq@2026" autocomplete="current-password" @keyup.enter="submitInternal" />
                    </el-form-item>
                    <el-button type="primary" class="advanced-btn" :loading="mfaSubmitting" @click="submitInternal">下一步</el-button>
                  </el-form>
                </template>
                <template v-else>
                  <el-result icon="success" :title="`身份校验通过：${mfaUserLabel}`" sub-title="请输入动态码完成二次验证" class="mfa-result" />
                  <el-form label-position="top" @submit.prevent="submitMfa">
                    <el-form-item label="动态码（6 位）" :error="mfaError || undefined">
                      <el-input v-model="mfaCode" maxlength="6" placeholder="Mock：123456" class="mfa-input" @keyup.enter="submitMfa" />
                    </el-form-item>
                    <el-button type="primary" class="advanced-btn" :loading="mfaSubmitting" @click="submitMfa">验 证</el-button>
                    <el-button class="advanced-btn" @click="backToCredentials">返回重新登录</el-button>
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
                  <el-button type="primary" class="advanced-btn" :loading="extSubmitting" @click="submitExternal">登 录</el-button>
                </el-form>
              </el-tab-pane>
            </el-tabs>
          </el-collapse-item>
        </el-collapse>
      </div>

      <div class="login-footer">© 2026 酒店门店台账管理系统 · v1.0.0</div>
    </main>
  </div>
</template>

<style scoped>
/* React 版登录页样式（login.css）迁移；消费 --lb-* 兼容层（别名到 HOTE-10 基线） */
.login-page {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  background: var(--lb-bg-page);
}
.mobile-banner { display: none; }

.brand-pane {
  width: var(--lb-brand-split);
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
    var(--gradient-brand-pane);
  background-size: 176px 176px, 176px 176px, auto, auto, auto;
}
.brand-top { padding: 56px 64px 0; display: flex; align-items: center; gap: 16px; flex-shrink: 0; }
.brand-logo {
  width: 42px; height: 42px; border-radius: var(--lb-radius-control);
  display: grid; place-items: center; font-size: 20px; font-weight: 600;
  color: var(--lb-gold); background: var(--lb-gold-bg);
  border: 1px solid var(--lb-gold-border); flex-shrink: 0;
}
.brand-name { font-size: 16px; font-weight: 600; letter-spacing: 0.02em; line-height: 1.4; }
.brand-name-en { margin-top: 4px; font-size: 11px; letter-spacing: 0.22em; color: var(--lb-text-on-navy-muted); }
.brand-main { margin-top: auto; padding: 0 80px 0 64px; }
.brand-eyebrow {
  display: flex; align-items: center; gap: 10px; color: var(--lb-gold);
  font-size: 13px; font-weight: 500; letter-spacing: 0.08em;
}
.brand-eyebrow::before { content: ''; width: 24px; height: 2px; border-radius: 1px; background: var(--lb-gold); }
.brand-slogan { margin: 18px 0 0; font-size: 38px; line-height: 1.25; font-weight: 700; letter-spacing: 0.01em; }
.brand-slogan .dot { margin: 0 10px; }
.brand-slogan .accent { color: var(--lb-gold); }
.brand-desc { margin: 20px 0 0; max-width: 560px; font-size: 15px; line-height: 1.5; color: var(--lb-text-on-navy-secondary); }
.brand-points { margin: 40px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 16px; }
.brand-point { display: flex; align-items: flex-start; gap: 12px; }
.brand-point-icon { font-size: 20px; line-height: 1; margin-top: 1px; color: var(--lb-gold); }
.brand-point-title { font-size: 15px; font-weight: 600; line-height: 1.4; }
.brand-point-desc { margin-top: 4px; font-size: 13px; line-height: 1.5; color: var(--lb-text-on-navy-secondary); }
.brand-footer { padding: 52px 64px 48px; font-size: 12px; color: var(--lb-text-on-navy-footer); flex-shrink: 0; }

.form-pane {
  flex: 1; min-width: 460px; position: relative; display: flex;
  align-items: center; justify-content: center; background: var(--lb-bg-page);
}
.mini-brand { position: absolute; top: 32px; left: 40px; display: flex; align-items: center; gap: 12px; }
.mini-brand-logo {
  width: 36px; height: 36px; border-radius: var(--lb-radius-control);
  background: var(--lb-primary); color: #fff; display: grid; place-items: center;
  font-size: 17px; font-weight: 600;
}
.mini-brand-name { font-size: 14px; font-weight: 500; color: var(--lb-text-label); }
.login-body { padding: 96px 40px; width: 100%; }
.login-form { width: var(--lb-form-w); max-width: 100%; }
.login-title { margin: 0; font-size: 26px; line-height: 1.3; font-weight: 700; color: var(--lb-text-title); }
.login-subtitle { margin: 10px 0 0; font-size: 14px; line-height: 1.6; color: var(--lb-text-body); }
.login-field { margin-top: 0; }
.login-field-first { margin-top: 33px; }
.login-label { display: block; margin-bottom: 8px; font-size: 14px; font-weight: 500; line-height: 20px; color: var(--lb-text-label); }
.login-alert { margin-bottom: 12px; }

/* 24px 常驻错误占位，防止出错时布局跳动 */
.login-error {
  margin-top: 4px; min-height: 16px; font-size: 12px; line-height: 16px;
  color: var(--lb-error); display: flex; align-items: center; gap: 4px;
}
/* ---- HOTE-14 飞书登录入口（设计稿 §核心组件 1：44px / 圆角 10 / 100% 宽 / logo 18 / 间距 8 / 12） ----
   全部尺寸与颜色引用现有基线令牌，不引入新风格；飞书品牌原色仅存在于官方 SVG 资源内。 */
.feishu-login-btn.login-btn {
  height: 44px;
  border-radius: var(--lb-radius-control);
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.02em;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: background-color var(--lb-transition-fast), border-color var(--lb-transition-fast),
    color var(--lb-transition-fast), transform var(--lb-transition-fast);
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
  background: var(--lb-primary-tint);
  border-color: var(--lb-primary);
  color: var(--lb-primary);
}
/* focus 无障碍：外层焦点环 */
.feishu-login-btn:focus-visible {
  outline: none;
  box-shadow: var(--lb-primary-ring);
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

/* 输入框：高 44 / 圆角 10 / 左图标 18px；聚焦与错误态由下列类切换 */
.login-prefix { font-size: 18px; color: var(--lb-text-muted); transition: color var(--lb-transition-fast); }
.login-input:focus-within .login-prefix { color: var(--lb-primary); }
.login-input.is-error .login-prefix { color: var(--lb-error); }

.options-row { margin-top: 0; display: flex; align-items: center; justify-content: space-between; }
.login-checkbox { font-size: 14px; color: var(--lb-text-label); }
.forgot-link {
  padding: 0; border: none; background: none; font-size: 14px; line-height: 22px;
  color: var(--lb-primary); cursor: pointer; transition: color var(--lb-transition-fast);
}
.forgot-link:hover { color: var(--lb-primary-hover); }
.forgot-link:active { color: var(--lb-primary-active); }

.login-submit {
  margin-top: 18px; width: 100%; height: var(--lb-control-h);
  border: none; border-radius: var(--lb-radius-control);
  background: var(--lb-primary); color: #fff; font-size: 15px; font-weight: 500;
  letter-spacing: 0.06em; cursor: pointer;
  transition: background var(--lb-transition-fast), box-shadow var(--lb-transition-fast), transform var(--lb-transition-fast);
}
.login-submit:not(:disabled):hover { background: var(--lb-primary-hover); box-shadow: var(--lb-shadow-primary); }
.login-submit:not(:disabled):active { background: var(--lb-primary-active); transform: scale(0.99); }
.login-submit:disabled { background: var(--lb-primary-disabled-bg); color: #fff; cursor: not-allowed; }
.login-submit:disabled.login-submit-loading { background: var(--lb-primary-hover); opacity: 0.85; }
.login-spinner {
  width: 16px; height: 16px; border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff; border-radius: 50%; display: inline-block;
  margin-right: 8px; animation: login-spin 0.8s linear infinite; vertical-align: -3px;
}
@keyframes login-spin { to { transform: rotate(360deg); } }

.agreement { margin: 12px 0 0; font-size: 12px; line-height: 1.6; color: var(--lb-text-muted); text-align: center; }
.agreement u { text-underline-offset: 2px; }
.login-footer {
  position: absolute; bottom: 28px; left: 0; right: 0; text-align: center;
  font-size: 12px; color: var(--lb-text-muted);
}

/* 三方登录按钮基础样式（飞书 / SSO 常驻入口） */
.login-btn { width: 100%; margin-left: 0; }
.login-btn + .login-btn { margin-left: 0; margin-top: 12px; }

/* 原 Vue 高级登录入口 */
.advanced-login { width: var(--lb-form-w); max-width: 100%; margin-top: 20px; }
.advanced-btn { width: 100%; margin-left: 0; }
.advanced-btn + .advanced-btn { margin-left: 0; margin-top: 10px; }
.sms-row { display: flex; gap: 8px; width: 100%; }
.divider { margin: 12px 0; }
.mfa-input :deep(input) { letter-spacing: 8px; text-align: center; font-size: 18px; }
.mfa-result :deep(.el-result__title) { font-size: 16px; }

/* 断点：≤1100px 单栏（仅表单区） */
@media (max-width: 1100px) {
  .brand-pane { display: none; }
  .form-pane { min-width: 0; width: 100%; }
}
/* 断点：≤480px 88px 渐变品牌横幅 + 圆角卡片 */
@media (max-width: 480px) {
  .login-page { padding: 24px; background: var(--lb-bg-canvas-mobile); }
  .form-pane {
    flex-direction: column; align-items: stretch; justify-content: flex-start;
    min-height: calc(100vh - 48px); min-height: calc(100dvh - 48px);
    border-radius: 16px; overflow: hidden; background: var(--lb-bg-page);
    box-shadow: 0 12px 32px rgba(15, 23, 42, 0.1);
  }
  .mobile-banner {
    display: flex; align-items: center; gap: 12px; height: 88px; padding: 0 24px;
    flex-shrink: 0; color: #fff;
    background-image: linear-gradient(96deg, var(--lb-navy-900) 0%, var(--lb-navy-banner-end) 100%);
  }
  .mobile-banner .brand-logo { width: 36px; height: 36px; font-size: 17px; }
  .mobile-banner .brand-name { font-size: 14px; }
  .mobile-banner .brand-name-en { margin-top: 2px; font-size: 10px; letter-spacing: 0.18em; }
  .mini-brand { display: none; }
  .login-body { flex: 1; display: flex; flex-direction: column; padding: 24px; }
  .login-form { width: 100%; }
  /* 防 iOS 聚焦自动缩放：输入框字号升 16px */
  .login-input :deep(input) { font-size: 16px; }
  .login-input :deep(input)::placeholder { font-size: 14px; }
  .login-footer { position: static; margin-top: auto; padding-top: 24px; }
}
</style>
