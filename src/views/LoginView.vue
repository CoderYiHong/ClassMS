<script setup>
// 登录注册页：管理员可全权限登录，注册用户默认普通角色
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Iphone, Key, User } from '@element-plus/icons-vue'
import { login, registerUser, resetPasswordByPhone } from '../services/db'

const router = useRouter()
const loading = ref(false)
const registerLoading = ref(false)
const activeTab = ref('login')
const resetVisible = ref(false)

const loginForm = reactive({
  username: 'admin',
  password: '123456'
})
const registerForm = reactive({
  username: '',
  studentNo: '',
  name: '',
  phone: '',
  password: '',
  confirmPassword: ''
})
const resetForm = reactive({
  username: '',
  phone: '',
  password: '',
  confirmPassword: ''
})

function handleLogin() {
  loading.value = true
  const result = login(loginForm.username, loginForm.password)
  loading.value = false

  if (!result.success) {
    ElMessage.error(result.message)
    return
  }

  ElMessage.success('登录成功，欢迎进入系统')
  Promise.resolve(router.push('/dashboard')).finally(() => {
    playLoginWelcomeVoice(result.data)
  })
}

// 登录成功语音播报：仅在登录动作成功后触发，不放在首页生命周期，避免刷新重复播报
function playLoginWelcomeVoice(loginUser) {
  try {
    // 浏览器不支持语音合成时直接跳过，不影响登录流程
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance === 'undefined') {
      return
    }
    const role = loginUser?.role
    const userName = loginUser?.name || loginUser?.username || '同学'
    let text = ''
    if (role === 'admin') {
      text = '欢迎系统管理员登录班级信息管理系统。'
    } else if (role === 'teacher') {
      text = '欢迎老师登录班级信息管理系统。'
    } else {
      text = `欢迎你，${userName}，登录班级信息管理系统。`
    }
    if (!text) return

    // 播报前先取消队列中的语音，避免重复播放
    window.speechSynthesis.cancel()
    const utterance = new window.SpeechSynthesisUtterance(text)
    utterance.lang = 'zh-CN'
    utterance.rate = 1
    utterance.pitch = 1
    utterance.volume = 1
    window.speechSynthesis.speak(utterance)
  } catch (_error) {
    // 语音播报失败不阻断登录
  }
}

function handleRegister() {
  if (
    !registerForm.username ||
    !registerForm.studentNo ||
    !registerForm.name ||
    !registerForm.phone ||
    !registerForm.password ||
    !registerForm.confirmPassword
  ) {
    ElMessage.warning('请填写完整注册信息')
    return
  }
  if (registerForm.password !== registerForm.confirmPassword) {
    ElMessage.warning('两次密码输入不一致')
    return
  }

  registerLoading.value = true
  const result = registerUser({
    username: registerForm.username,
    studentNo: registerForm.studentNo.trim(),
    name: registerForm.name,
    phone: registerForm.phone.trim(),
    password: registerForm.password
  })
  registerLoading.value = false

  if (!result.success) {
    ElMessage.error(result.message)
    return
  }

  ElMessage.success('注册成功，请使用新账号登录（默认普通用户）')
  activeTab.value = 'login'
  loginForm.username = registerForm.username
  loginForm.password = ''
  registerForm.studentNo = ''
  registerForm.name = ''
  registerForm.phone = ''
  registerForm.password = ''
  registerForm.confirmPassword = ''
}

function openResetDialog() {
  resetVisible.value = true
}

function handleResetCancel() {
  resetVisible.value = false
  resetForm.username = ''
  resetForm.phone = ''
  resetForm.password = ''
  resetForm.confirmPassword = ''
}

function handleResetPassword() {
  if (!resetForm.username) {
    ElMessage.warning('用户名不能为空')
    return
  }
  if (!resetForm.phone) {
    ElMessage.warning('手机号不能为空')
    return
  }
  if (!/^1\d{10}$/.test(resetForm.phone)) {
    ElMessage.warning('请输入正确的11位手机号')
    return
  }
  if (!resetForm.password) {
    ElMessage.warning('新密码不能为空')
    return
  }
  if (resetForm.password.length < 6) {
    ElMessage.warning('新密码长度不少于6位')
    return
  }
  if (resetForm.password !== resetForm.confirmPassword) {
    ElMessage.warning('确认新密码必须和新密码一致')
    return
  }
  const result = resetPasswordByPhone(resetForm.username, resetForm.phone, resetForm.password)
  if (!result.success) {
    ElMessage.error(result.message)
    return
  }
  ElMessage.success('密码重置成功，请使用新密码登录')
  activeTab.value = 'login'
  loginForm.username = resetForm.username
  loginForm.password = ''
  handleResetCancel()
}
</script>

<template>
  <div class="login-page">
    <div class="bg-orb orb-1"></div>
    <div class="bg-orb orb-2"></div>
    <div class="bg-grid"></div>
    <div class="login-shell">
      <div class="brand-panel">
        <div class="brand-badge">ClassMS</div>
        <h1 class="brand-title">班级信息管理系统</h1>
        <p class="brand-subtitle">面向班级日常教学管理场景</p>
        <div class="brand-features">
          <div class="feature-item">统一账号登录与角色权限管控</div>
          <div class="feature-item">学生、任课教师、课程、成绩一体化管理</div>
          <div class="feature-item">支持班级教学数据统计分析与可视化展示</div>
        </div>
      </div>

      <el-card class="login-card">
        <template #header>
          <div class="card-header">
            <el-avatar :size="42" class="header-avatar">
              <el-icon><User /></el-icon>
            </el-avatar>
            <div>
              <div class="header-title">班级信息管理系统</div>
              <div class="header-subtitle">基于 Vue 的班级信息管理系统前端设计与实现</div>
            </div>
          </div>
        </template>

        <el-tabs v-model="activeTab" stretch class="login-tabs">
          <el-tab-pane label="登录" name="login">
            <el-form :model="loginForm" label-width="72px">
              <el-form-item label="用户名">
                <el-input v-model="loginForm.username" placeholder="请输入用户名" class="form-input">
                  <template #prefix>
                    <el-icon><User /></el-icon>
                  </template>
                </el-input>
              </el-form-item>
              <el-form-item label="密码">
                <el-input v-model="loginForm.password" show-password placeholder="请输入密码" class="form-input">
                  <template #prefix>
                    <el-icon><Key /></el-icon>
                  </template>
                </el-input>
              </el-form-item>
              <div class="forget-row">
                <el-link type="primary" :underline="false" @click="openResetDialog">忘记密码？</el-link>
              </div>
              <el-form-item style="margin-top: 8px">
                <el-button class="main-btn" :loading="loading" @click="handleLogin">登录</el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>

          <el-tab-pane label="用户注册" name="register">
            <el-form :model="registerForm" label-width="82px">
              <el-form-item label="用户名">
                <el-input v-model="registerForm.username" placeholder="请输入用户名" class="form-input">
                  <template #prefix>
                    <el-icon><User /></el-icon>
                  </template>
                </el-input>
              </el-form-item>
              <el-form-item label="学号">
                <el-input v-model="registerForm.studentNo" placeholder="请输入学号（必填）" class="form-input"></el-input>
              </el-form-item>
              <el-form-item label="昵称">
                <el-input v-model="registerForm.name" placeholder="请输入昵称" class="form-input"></el-input>
              </el-form-item>
              <el-form-item label="手机号">
                <el-input v-model="registerForm.phone" placeholder="请输入手机号" class="form-input">
                  <template #prefix>
                    <el-icon><Iphone /></el-icon>
                  </template>
                </el-input>
              </el-form-item>
              <el-form-item label="密码">
                <el-input v-model="registerForm.password" show-password placeholder="请输入密码" class="form-input">
                  <template #prefix>
                    <el-icon><Key /></el-icon>
                  </template>
                </el-input>
              </el-form-item>
              <el-form-item label="确认密码">
                <el-input
                  v-model="registerForm.confirmPassword"
                  show-password
                  placeholder="请再次输入密码"
                  class="form-input"
                >
                  <template #prefix>
                    <el-icon><Key /></el-icon>
                  </template>
                </el-input>
              </el-form-item>
              <el-form-item>
                <el-button
                  type="success"
                  class="main-btn success-btn"
                  :loading="registerLoading"
                  @click="handleRegister"
                >
                  注册普通用户
                </el-button>
              </el-form-item>
            </el-form>
          </el-tab-pane>
        </el-tabs>
      </el-card>
    </div>
  </div>

  <el-dialog
    v-model="resetVisible"
    title="重置密码"
    width="480px"
    align-center
    class="reset-dialog"
    @close="handleResetCancel"
  >
    <div class="reset-tip">请输入账号及绑定手机号，验证通过后可重新设置密码。</div>
    <el-form :model="resetForm" label-width="90px">
      <el-form-item label="用户名">
        <el-input v-model="resetForm.username" placeholder="请输入用户名" class="form-input">
          <template #prefix>
            <el-icon><User /></el-icon>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item label="手机号">
        <el-input v-model="resetForm.phone" placeholder="请输入11位手机号" class="form-input">
          <template #prefix>
            <el-icon><Iphone /></el-icon>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item label="新密码">
        <el-input v-model="resetForm.password" show-password placeholder="请输入新密码（至少6位）" class="form-input">
          <template #prefix>
            <el-icon><Key /></el-icon>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item label="确认新密码">
        <el-input v-model="resetForm.confirmPassword" show-password placeholder="请再次输入新密码" class="form-input">
          <template #prefix>
            <el-icon><Key /></el-icon>
          </template>
        </el-input>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="handleResetCancel">取消</el-button>
      <el-button type="primary" class="dialog-main-btn" @click="handleResetPassword">确认重置</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.login-page {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  background: linear-gradient(140deg, #0f2853 0%, #184d8c 45%, #4f8dd1 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 30px 18px;
}

.bg-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(0.5px);
  pointer-events: none;
}

.orb-1 {
  width: 420px;
  height: 420px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0));
  top: -120px;
  left: -80px;
}

.orb-2 {
  width: 360px;
  height: 360px;
  background: radial-gradient(circle, rgba(123, 227, 255, 0.28), rgba(123, 227, 255, 0));
  right: -80px;
  bottom: -100px;
}

.bg-grid {
  position: absolute;
  inset: 0;
  background-image: linear-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.06) 1px, transparent 1px);
  background-size: 42px 42px;
  opacity: 0.22;
  pointer-events: none;
}

.login-shell {
  position: relative;
  z-index: 1;
  width: min(1180px, 100%);
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 26px;
  align-items: center;
}

.brand-panel {
  color: #eaf2ff;
  padding: 24px;
}

.brand-badge {
  display: inline-block;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.25);
  font-size: 13px;
  letter-spacing: 0.5px;
}

.brand-title {
  margin: 16px 0 8px;
  font-size: clamp(30px, 4vw, 48px);
  line-height: 1.2;
  font-weight: 700;
}

.brand-subtitle {
  margin: 0;
  font-size: clamp(15px, 1.5vw, 20px);
  color: rgba(234, 242, 255, 0.88);
}

.brand-features {
  margin-top: 28px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.feature-item {
  padding: 11px 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.16);
  font-size: 14px;
}

.login-card {
  border-radius: 22px;
  border: none;
  box-shadow: 0 18px 60px rgba(7, 23, 52, 0.28);
  backdrop-filter: blur(2px);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-avatar {
  background: linear-gradient(135deg, #4f8dd1, #2563eb);
  color: #fff;
}

.header-title {
  font-size: 24px;
  font-weight: 700;
  color: #1e293b;
}

.header-subtitle {
  margin-top: 4px;
  font-size: 13px;
  color: #64748b;
}

:deep(.login-card .el-card__header) {
  padding: 24px 26px 16px;
  border-bottom: 1px solid #edf2fb;
}

:deep(.login-card .el-card__body) {
  padding: 18px 26px 24px;
}

:deep(.login-tabs .el-tabs__nav-wrap:after) {
  height: 1px;
  background-color: #e6ecf6;
}

:deep(.login-tabs .el-tabs__item) {
  font-size: 15px;
  font-weight: 500;
}

:deep(.login-tabs .el-tabs__item.is-active) {
  color: #2b66d9;
  font-weight: 700;
}

.form-input {
  --el-input-height: 42px;
}

:deep(.form-input .el-input__wrapper) {
  border-radius: 10px;
  box-shadow: 0 0 0 1px #e5ebf6 inset;
}

.forget-row {
  display: flex;
  justify-content: flex-end;
  margin-top: -4px;
  margin-bottom: 2px;
}

.main-btn {
  width: 100%;
  height: 42px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(90deg, #2563eb, #4f8dd1);
  color: #fff;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.main-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 18px rgba(37, 99, 235, 0.3);
}

.success-btn {
  background: linear-gradient(90deg, #16a34a, #34d399);
}

.dialog-main-btn {
  background: linear-gradient(90deg, #2563eb, #4f8dd1);
  border: none;
}

.reset-tip {
  margin: -4px 0 14px;
  font-size: 13px;
  color: #64748b;
}

@media (max-width: 980px) {
  .login-shell {
    grid-template-columns: 1fr;
    max-width: 560px;
  }

  .brand-panel {
    padding: 4px 10px 0;
  }

  .brand-features {
    display: none;
  }

  .brand-title {
    font-size: 32px;
  }
}
</style>
