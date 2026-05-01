<script setup>
// 个人中心：展示当前账号信息，并支持资料/头像/密码修改
import { computed, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  addOperationLog,
  getCurrentUser,
  getRoleLabel,
  updateCurrentUserAvatar,
  updateCurrentUserPassword,
  updateCurrentUserProfile
} from '../services/db'

const user = ref(getCurrentUser())
const form = reactive({
  name: user.value?.name || '',
  phone: user.value?.phone || ''
})
const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})
const avatarInputRef = ref(null)
const pendingAvatar = ref('')
const avatarText = computed(() => (user.value?.name || user.value?.username || '访').slice(0, 1))
const avatarSrc = computed(() => pendingAvatar.value || user.value?.avatar || '')
const studentNoText = computed(() => {
  if (user.value?.role === 'admin') return '管理员账号'
  return user.value?.studentNo || '-'
})

function handleSave() {
  const result = updateCurrentUserProfile({
    name: form.name,
    phone: form.phone
  })
  if (!result.success) {
    ElMessage.error(result.message)
    return
  }
  user.value = result.data
  addOperationLog({
    module: '个人中心',
    type: '编辑',
    content: '修改个人资料'
  })
  ElMessage.success('个人资料已更新')
}

function triggerAvatarSelect() {
  avatarInputRef.value?.click()
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('头像读取失败，请重试'))
    reader.readAsDataURL(file)
  })
}

async function handleAvatarFileChange(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return

  const isValidType = /image\/(jpeg|jpg|png)/.test(file.type) || /\.(jpg|jpeg|png)$/i.test(file.name)
  if (!isValidType) {
    ElMessage.warning('请上传 jpg、png 格式图片')
    return
  }
  if (file.size > 2 * 1024 * 1024) {
    ElMessage.warning('图片大小不能超过 2MB')
    return
  }
  try {
    pendingAvatar.value = await readFileAsBase64(file)
  } catch (error) {
    ElMessage.error(error.message || '头像读取失败')
  }
}

function handleSaveAvatar() {
  if (!pendingAvatar.value) {
    ElMessage.warning('请先选择头像图片')
    return
  }
  const result = updateCurrentUserAvatar(pendingAvatar.value)
  if (!result.success) {
    ElMessage.error(result.message)
    return
  }
  user.value = result.data
  pendingAvatar.value = ''
  addOperationLog({
    module: '个人中心',
    type: '编辑',
    content: '修改用户头像'
  })
  ElMessage.success('头像修改成功')
}

function handleChangePassword() {
  if (!passwordForm.oldPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
    ElMessage.warning('请完整填写密码信息')
    return
  }
  if (passwordForm.newPassword.length < 6) {
    ElMessage.warning('新密码长度不能小于 6 位')
    return
  }
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    ElMessage.warning('两次输入的新密码不一致')
    return
  }
  const result = updateCurrentUserPassword(passwordForm.oldPassword, passwordForm.newPassword)
  if (!result.success) {
    ElMessage.error(result.message)
    return
  }
  passwordForm.oldPassword = ''
  passwordForm.newPassword = ''
  passwordForm.confirmPassword = ''
  addOperationLog({
    module: '个人中心',
    type: '编辑',
    content: '修改登录密码'
  })
  ElMessage.success('密码修改成功')
}
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 16px">
    <el-card class="page-card">
      <div style="display: flex; align-items: center; gap: 14px">
        <el-avatar :size="72" :src="avatarSrc">{{ avatarText }}</el-avatar>
        <div>
          <div style="font-size: 18px; font-weight: 700; color: #1f2937">{{ user?.name || '-' }}</div>
          <div style="font-size: 13px; color: #64748b; margin-top: 4px">
            用户名：{{ user?.username }} | 角色：{{ getRoleLabel(user?.role) }}
          </div>
          <div style="font-size: 13px; color: #64748b; margin-top: 2px">学号：{{ studentNoText }}</div>
          <div style="font-size: 13px; color: #64748b; margin-top: 2px">手机号：{{ user?.phone || '-' }}</div>
          <div style="margin-top: 10px; display: flex; gap: 8px">
            <el-button size="small" @click="triggerAvatarSelect">更换头像</el-button>
            <el-button size="small" type="primary" :disabled="!pendingAvatar" @click="handleSaveAvatar">保存头像</el-button>
            <input
              ref="avatarInputRef"
              type="file"
              accept=".jpg,.jpeg,.png"
              style="display: none"
              @change="handleAvatarFileChange"
            />
          </div>
        </div>
      </div>
    </el-card>

    <el-card class="page-card">
      <template #header>
        <div style="font-weight: 600">基本资料</div>
      </template>
      <el-form :model="form" label-width="90px" style="max-width: 560px">
        <el-form-item label="用户名">
          <el-input :model-value="user?.username || ''" disabled />
        </el-form-item>
        <el-form-item label="昵称">
          <el-input v-model="form.name" placeholder="请输入昵称" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="角色">
          <el-input :model-value="getRoleLabel(user?.role)" disabled />
        </el-form-item>
        <el-form-item label="学号">
          <el-input :model-value="studentNoText" disabled />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSave">保存资料</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="page-card">
      <template #header>
        <div style="font-weight: 600">修改密码</div>
      </template>
      <el-form :model="passwordForm" label-width="90px" style="max-width: 560px">
        <el-form-item label="原密码">
          <el-input v-model="passwordForm.oldPassword" show-password placeholder="请输入原密码" />
        </el-form-item>
        <el-form-item label="新密码">
          <el-input v-model="passwordForm.newPassword" show-password placeholder="请输入新密码（至少6位）" />
        </el-form-item>
        <el-form-item label="确认密码">
          <el-input v-model="passwordForm.confirmPassword" show-password placeholder="请再次输入新密码" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleChangePassword">修改密码</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>
