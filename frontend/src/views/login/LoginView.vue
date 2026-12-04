<script setup lang="ts">
/**
 * 登录页（FE1-02）：三条通道 ——
 * ① 内部本地账号 + 强制 MFA（两步：1.1 login → 40102/40103；1.2 mfa → 40104 停留重输）
 * ② 外部加盟店账号（1.7 sms-code → 1.8 ext-login）
 * ③ SSO 跳转入口（1.3；Mock 演示 50301 故障兜底，仅保留本地+MFA 入口，AUTH-05 无绕过）
 *
 * 错误码消费：40102/40103 全局 toast（http 层）；40104 停留本页提示；50301 展示故障态横幅。
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/api/types'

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

onBeforeUnmount(() => {
  if (smsTimer) clearInterval(smsTimer)
})
</script>

<template>
  <div class="login-page">
    <el-card class="login-card">
      <div class="login-brand">
        <h2>酒店门店台账管理系统</h2>
        <p class="sub">统一门店主数据与全过程记录平台</p>
      </div>

      <el-alert v-if="logoutTip" :title="logoutTip" type="warning" show-icon :closable="false" class="login-alert" />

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
      <el-button class="login-btn" plain @click="goSso">
        <el-icon><Connection /></el-icon>&nbsp;集团 SSO 统一登录
      </el-button>

      <p class="login-hint">Mock 演示：admin/Hq@2026 + 动态码 123456；frozen 账号演示 40103；ext01/888888 演示外部登录</p>
    </el-card>
  </div>
</template>

<style scoped>
.login-page {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #10203a 0%, #1677ff22 60%, #f5f7fa 100%);
}
.login-card {
  width: 400px;
  padding: 8px 12px;
}
.login-brand {
  text-align: center;
  margin-bottom: 8px;
}
.login-brand h2 {
  margin: 8px 0 4px;
  font-size: 18px;
}
.sub {
  color: #909399;
  font-size: 12px;
  margin: 0 0 8px;
}
.login-alert {
  margin-bottom: 8px;
}
.login-btn {
  width: 100%;
  margin-top: 4px;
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
  color: #c0c4cc;
  font-size: 12px;
  text-align: center;
  margin: 10px 0 0;
}
</style>
