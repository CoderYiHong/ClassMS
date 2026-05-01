<script setup>
// 主布局：深色侧栏 + 面包屑顶栏 + 卡片式内容区
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  House,
  UserFilled,
  Reading,
  Collection,
  DataLine,
  Bell,
  User,
  Document,
  Tickets,
  Calendar,
  ChatDotRound
} from '@element-plus/icons-vue'
import { getCurrentUser, getRoleLabel, logout } from '../services/db'

const route = useRoute()
const router = useRouter()

const user = ref(getCurrentUser())
const isAdmin = computed(() => user.value?.role === 'admin')
const isTeacher = computed(() => user.value?.role === 'teacher')
const activeMenu = computed(() => {
  if (route.path.startsWith('/notice/detail/')) return isAdmin.value ? '/notices' : '/notice-read'
  if (route.path.startsWith('/course-browse')) return '/course-browse'
  if (route.path.startsWith('/my-grades')) return '/my-grades'
  if (route.path.startsWith('/grade-entry')) return '/grade-entry'
  if (route.path.startsWith('/my-schedule')) return '/my-schedule'
  if (route.path.startsWith('/ai-assistant')) return '/ai-assistant'
  if (route.path.startsWith('/notice-read')) return '/notice-read'
  if (route.path.startsWith('/403')) return '/dashboard'
  return route.path
})
const breadcrumb = computed(() => {
  const map = {
    '/dashboard': '班级概览',
    '/students': '学生管理',
    '/teachers': '任课教师管理',
    '/courses': '课程管理',
    '/grades': '成绩总览',
    '/grade-entry': '成绩录入',
    '/schedules': '班级课表管理',
    '/notices': '班级公告管理',
    '/operation-logs': '操作日志',
    '/dict-manage': '字典管理',
    '/course-browse': '课程查看',
    '/my-grades': '我的成绩',
    '/my-schedule': '我的课表',
    '/ai-assistant': 'AI 学习助手',
    '/notice-read': '公告查看',
    '/profile': '个人中心'
  }
  if (route.path.startsWith('/notice/detail/')) return '公告详情'
  if (route.path.startsWith('/403')) return '无权限'
  return map[route.path] || '系统页面'
})
const roleText = computed(() => getRoleLabel(user.value?.role))
const userInfoText = computed(() => {
  if (!user.value) return '当前用户：访客'
  const studentNoText = user.value.role === 'user' && user.value.studentNo ? `，学号：${user.value.studentNo}` : ''
  return `当前用户：${user.value.name || '访客'}（${roleText.value}${studentNoText}）`
})

function refreshUser() {
  user.value = getCurrentUser()
}

onMounted(() => {
  window.addEventListener('auth-user-changed', refreshUser)
})

onBeforeUnmount(() => {
  window.removeEventListener('auth-user-changed', refreshUser)
})

function handleLogout() {
  logout()
  router.push('/login')
}
</script>

<template>
  <el-container style="height: 100%; background: #f2f5fb">
    <el-aside
      width="230px"
      style="
        background: linear-gradient(180deg, #112a4d 0%, #0a1f3a 45%, #091629 100%);
        box-shadow: 2px 0 12px rgba(12, 30, 56, 0.35);
      "
    >
      <div style="color: #fff; text-align: center; padding: 16px 12px; border-bottom: 1px solid #1f3b5d">
        <div style="font-size: 18px; font-weight: 700; letter-spacing: 1px">ClassMS</div>
        <div style="font-size: 12px; color: #b4c5df; margin-top: 4px">班级信息管理系统</div>
      </div>
      <el-menu
        :default-active="activeMenu"
        router
        background-color="transparent"
        text-color="#c6d7f1"
        active-text-color="#8fd2ff"
        style="border-right: none"
      >
        <el-menu-item index="/dashboard"><el-icon><House /></el-icon>班级概览</el-menu-item>

        <template v-if="isAdmin">
          <el-menu-item index="/students"><el-icon><UserFilled /></el-icon>学生管理</el-menu-item>
          <el-menu-item index="/teachers"><el-icon><Reading /></el-icon>任课教师管理</el-menu-item>
          <el-menu-item index="/courses"><el-icon><Collection /></el-icon>课程管理</el-menu-item>
          <el-menu-item index="/grades"><el-icon><DataLine /></el-icon>成绩总览</el-menu-item>
          <el-menu-item index="/schedules"><el-icon><Calendar /></el-icon>班级课表管理</el-menu-item>
          <el-menu-item index="/notices"><el-icon><Bell /></el-icon>班级公告管理</el-menu-item>
          <el-menu-item index="/operation-logs"><el-icon><Document /></el-icon>操作日志</el-menu-item>
          <el-menu-item index="/dict-manage"><el-icon><Collection /></el-icon>字典管理</el-menu-item>
        </template>
        <template v-else-if="isTeacher">
          <el-menu-item index="/grade-entry"><el-icon><DataLine /></el-icon>成绩录入</el-menu-item>
          <el-menu-item index="/notice-read"><el-icon><Bell /></el-icon>公告查看</el-menu-item>
        </template>
        <template v-else>
          <el-menu-item index="/course-browse"><el-icon><Document /></el-icon>课程查看</el-menu-item>
          <el-menu-item index="/my-schedule"><el-icon><Calendar /></el-icon>我的课表</el-menu-item>
          <el-menu-item index="/ai-assistant"><el-icon><ChatDotRound /></el-icon>AI 学习助手</el-menu-item>
          <el-menu-item index="/my-grades"><el-icon><Tickets /></el-icon>我的成绩</el-menu-item>
          <el-menu-item index="/notice-read"><el-icon><Bell /></el-icon>公告查看</el-menu-item>
        </template>
        <el-menu-item index="/profile"><el-icon><User /></el-icon>个人中心</el-menu-item>
      </el-menu>
    </el-aside>

    <el-container style="min-width: 0">
      <el-header
        style="
          background: #ffffff;
          border-bottom: 1px solid #e8edf5;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 20px;
        "
      >
        <div>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item>班级首页</el-breadcrumb-item>
            <el-breadcrumb-item>{{ breadcrumb }}</el-breadcrumb-item>
          </el-breadcrumb>
          <div style="font-size: 17px; margin-top: 6px; font-weight: 600; color: #1f2d3d">
            {{ route.meta.title }}
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 12px">
          <el-avatar size="small" :src="user?.avatar || ''">{{ (user?.name || '访').slice(0, 1) }}</el-avatar>
          <span style="color: #334155">{{ userInfoText }}</span>
          <el-button type="danger" plain size="small" @click="handleLogout">退出登录</el-button>
        </div>
      </el-header>

      <el-main style="padding: 18px 20px; overflow: auto">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>
