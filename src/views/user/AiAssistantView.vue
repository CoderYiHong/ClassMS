<script setup>
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getCurrentUser, listData } from '../../services/db'

const user = ref(getCurrentUser())
const inputText = ref('')
const loading = ref(false)
const messages = ref([
  {
    role: 'assistant',
    content: '你好，我是 AI 学习助手。你可以问我成绩分析、学习建议、课表提醒等问题。'
  }
])

const commonQuestions = ['请分析我的学习情况', '请给我一份本周学习建议', '请根据我的课表给出复习提醒']

const studentProfile = computed(() => {
  const current = user.value
  if (!current?.studentNo) return null
  return listData('students').find((item) => item.studentNo === current.studentNo) || null
})

const quickStats = computed(() => {
  const current = user.value
  const profile = studentProfile.value
  if (!current?.studentNo || !profile?.className) {
    return { gradeCount: 0, scheduleCount: 0, semester: '-' }
  }
  const myGrades = listData('grades').filter((item) => item.studentNo === current.studentNo)
  const classSchedules = listData('schedules').filter((item) => item.className === profile.className)
  return {
    gradeCount: myGrades.length,
    scheduleCount: classSchedules.length,
    semester: classSchedules[0]?.semester || '-'
  }
})

const canSend = computed(() => Boolean(inputText.value.trim()) && !loading.value)

async function sendMessage(text) {
  const current = getCurrentUser()
  user.value = current
  if (current?.role !== 'user') {
    ElMessage.warning('仅普通学生可使用 AI 学习助手')
    return
  }

  const content = String(text || '').trim()
  if (!content) return

  messages.value.push({ role: 'user', content })
  inputText.value = ''
  loading.value = true
  try {
    const response = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: current.id,
        username: current.username,
        studentNo: current.studentNo,
        message: content
      })
    })
    const result = await response.json()
    if (!result?.success) {
      messages.value.push({ role: 'assistant', content: `请求失败：${result?.message || '请稍后重试'}` })
      ElMessage.error(result?.message || 'AI 请求失败')
      return
    }
    messages.value.push({ role: 'assistant', content: result.data || '暂无回复内容' })
  } catch (_error) {
    messages.value.push({ role: 'assistant', content: '请求失败：网络异常，请检查后端服务后重试。' })
    ElMessage.error('网络异常，请稍后重试')
  } finally {
    loading.value = false
  }
}

function useQuestion(question) {
  inputText.value = question
  sendMessage(question)
}
</script>

<template>
  <el-card class="page-card">
    <h2 class="page-title">AI 学习助手</h2>

    <el-descriptions :column="4" border style="margin-bottom: 12px">
      <el-descriptions-item label="学号">{{ user?.studentNo || '-' }}</el-descriptions-item>
      <el-descriptions-item label="姓名">{{ studentProfile?.name || user?.name || '-' }}</el-descriptions-item>
      <el-descriptions-item label="班级">{{ studentProfile?.className || '-' }}</el-descriptions-item>
      <el-descriptions-item label="学期">{{ quickStats.semester }}</el-descriptions-item>
    </el-descriptions>

    <el-alert type="info" :closable="false" style="margin-bottom: 12px">
      <template #title>
        已自动结合你的成绩（{{ quickStats.gradeCount }} 条）和班级课表（{{ quickStats.scheduleCount }} 条）进行学习建议分析。
      </template>
    </el-alert>

    <div class="question-row">
      <span class="question-label">常用问题：</span>
      <el-button
        v-for="item in commonQuestions"
        :key="item"
        size="small"
        plain
        type="primary"
        :disabled="loading"
        @click="useQuestion(item)"
      >
        {{ item }}
      </el-button>
    </div>

    <div class="chat-panel">
      <div v-for="(msg, index) in messages" :key="index" class="msg-row" :class="msg.role === 'user' ? 'is-user' : 'is-ai'">
        <div class="msg-bubble">
          <div class="msg-role">{{ msg.role === 'user' ? '我' : 'AI 助手' }}</div>
          <div class="msg-content">{{ msg.content }}</div>
        </div>
      </div>
      <div v-if="loading" class="msg-row is-ai">
        <div class="msg-bubble">
          <div class="msg-role">AI 助手</div>
          <div class="msg-content">思考中...</div>
        </div>
      </div>
    </div>

    <div class="input-row">
      <el-input
        v-model="inputText"
        type="textarea"
        :rows="3"
        resize="none"
        placeholder="请输入你的学习问题，例如：请分析我的学习情况并给出本周复习计划。"
        @keydown.ctrl.enter.prevent="sendMessage(inputText)"
      />
      <div class="send-action">
        <el-button type="primary" :loading="loading" :disabled="!canSend" @click="sendMessage(inputText)">发送</el-button>
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.question-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.question-label {
  color: #475569;
  font-size: 13px;
}

.chat-panel {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #f8fafc;
  padding: 10px;
  min-height: 340px;
  max-height: 500px;
  overflow-y: auto;
}

.msg-row {
  display: flex;
  margin-bottom: 10px;
}

.is-user {
  justify-content: flex-end;
}

.is-ai {
  justify-content: flex-start;
}

.msg-bubble {
  max-width: 78%;
  border-radius: 10px;
  padding: 10px 12px;
  border: 1px solid #dbeafe;
  background: #eff6ff;
}

.is-user .msg-bubble {
  border-color: #bfdbfe;
  background: #dbeafe;
}

.msg-role {
  font-size: 12px;
  color: #475569;
  margin-bottom: 4px;
}

.msg-content {
  white-space: pre-wrap;
  line-height: 1.6;
  color: #0f172a;
}

.input-row {
  margin-top: 12px;
}

.send-action {
  margin-top: 8px;
  display: flex;
  justify-content: flex-end;
}
</style>
