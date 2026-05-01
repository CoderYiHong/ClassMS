<script setup>
// 公告详情页：展示公告完整内容，支持不存在提示与返回操作
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getCurrentUser, listData } from '../../services/db'

const route = useRoute()
const router = useRouter()

const noticeId = computed(() => Number(route.params.id))
const notice = computed(() => listData('notices').find((item) => item.id === noticeId.value))
const contentParagraphs = computed(() => {
  const content = String(notice.value?.content || '')
  const rows = content
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
  return rows.length ? rows : ['暂无公告正文内容']
})

function getTypeTag(type) {
  const map = {
    教学通知: 'primary',
    校务通知: 'success',
    活动通知: 'warning',
    安全通知: 'danger',
    运维通知: 'info',
    后勤通知: 'info',
    学生通知: 'success'
  }
  return map[type] || 'info'
}

function getStatusTag(status) {
  const map = {
    已发布: 'success',
    草稿: 'info',
    已下线: 'warning'
  }
  return map[status] || 'info'
}

function handleBack() {
  const role = getCurrentUser()?.role
  router.push(role === 'admin' ? '/notices' : '/notice-read')
}
</script>

<template>
  <div class="notice-detail-page">
    <div class="page-title">公告详情</div>
    <el-card class="page-card detail-card">
    <template v-if="notice">
      <div class="title-block">
        <h2 class="notice-title">{{ notice.title }}</h2>
      </div>

      <div class="meta-panel">
        <div class="meta-item">
          <span class="meta-label">公告类型</span>
          <el-tag :type="getTypeTag(notice.type)" effect="light">{{ notice.type || '未分类' }}</el-tag>
        </div>
        <div class="meta-item">
          <span class="meta-label">发布人</span>
          <span class="meta-value">{{ notice.publisher || '管理员' }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">发布时间</span>
          <span class="meta-value">{{ notice.publishTime || '-' }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">状态</span>
          <el-tag :type="getStatusTag(notice.status)" effect="light">{{ notice.status || '未知' }}</el-tag>
        </div>
      </div>

      <div class="article-panel">
        <p v-for="(paragraph, idx) in contentParagraphs" :key="idx" class="article-paragraph">
          {{ paragraph }}
        </p>
      </div>

      <div class="actions">
        <el-button type="primary" @click="handleBack">返回公告列表</el-button>
      </div>
    </template>

    <template v-else>
      <el-empty description="公告不存在" />
      <div class="actions">
        <el-button type="primary" @click="handleBack">返回公告列表</el-button>
      </div>
    </template>
    </el-card>
  </div>
</template>

<style scoped>
.notice-detail-page {
  max-width: 980px;
  margin: 0 auto;
}

.page-title {
  margin-bottom: 14px;
  font-size: 20px;
  font-weight: 700;
  color: #1e293b;
}

.detail-card {
  border-radius: 14px;
}

.title-block {
  padding: 8px 4px 14px;
  border-bottom: 1px solid #eef2f9;
}

.notice-title {
  margin: 0;
  text-align: center;
  font-size: clamp(24px, 2.4vw, 30px);
  font-weight: 700;
  color: #0f172a;
  letter-spacing: 0.5px;
}

.meta-panel {
  margin-top: 16px;
  padding: 14px 16px;
  border-radius: 12px;
  background: #f8fbff;
  border: 1px solid #e8effa;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 18px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.meta-label {
  color: #64748b;
  font-size: 14px;
  min-width: 70px;
}

.meta-value {
  color: #1e293b;
  font-size: 14px;
  font-weight: 500;
}

.article-panel {
  margin-top: 16px;
  min-height: 260px;
  padding: 22px 24px;
  border: 1px solid #e6eef9;
  background: linear-gradient(180deg, #fcfdff 0%, #f9fbff 100%);
  border-radius: 12px;
}

.article-paragraph {
  margin: 0 0 14px;
  color: #1f2937;
  line-height: 1.95;
  font-size: 15px;
  text-indent: 2em;
  word-break: break-word;
}

.article-paragraph:last-child {
  margin-bottom: 0;
}

.actions {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px dashed #e4ebf7;
  text-align: center;
}

@media (max-width: 768px) {
  .meta-panel {
    grid-template-columns: 1fr;
  }
}
</style>
