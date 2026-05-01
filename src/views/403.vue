<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

function goHome() {
  router.push('/dashboard')
}
</script>

<template>
  <el-card class="page-card" style="max-width: 760px; margin: 20px auto; text-align: center">
    <el-result
      icon="warning"
      title="暂无权限访问"
      sub-title="当前账号没有该页面访问权限，请联系管理员或返回首页。"
    >
      <template #extra>
        <el-button type="primary" @click="goHome">返回首页</el-button>
      </template>
    </el-result>
  </el-card>
</template>
