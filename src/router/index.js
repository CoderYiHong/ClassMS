import { createRouter, createWebHistory } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getUserRole, isLoggedIn } from '../services/db'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { title: '登录', public: true }
  },
  {
    path: '/403',
    name: 'no-permission',
    component: () => import('../views/403.vue'),
        meta: { title: '无权限', requiresAuth: true, roles: ['admin', 'teacher', 'user'] }
  },
  {
    path: '/',
    component: () => import('../layouts/MainLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: '/dashboard',
        name: 'dashboard',
        component: () => import('../views/DashboardView.vue'),
        meta: { title: '班级概览', requiresAuth: true, roles: ['admin', 'teacher', 'user'] }
      },
      {
        path: '/students',
        name: 'students',
        component: () => import('../views/students/StudentView.vue'),
        meta: { title: '学生管理', requiresAuth: true, roles: ['admin'] }
      },
      {
        path: '/teachers',
        name: 'teachers',
        component: () => import('../views/teachers/TeacherView.vue'),
        meta: { title: '任课教师管理', requiresAuth: true, roles: ['admin'] }
      },
      {
        path: '/courses',
        name: 'courses',
        component: () => import('../views/courses/CourseView.vue'),
        meta: { title: '课程管理', requiresAuth: true, roles: ['admin'] }
      },
      {
        path: '/grades',
        name: 'grade-overview',
        component: () => import('../views/grades/GradeOverviewView.vue'),
        meta: { title: '成绩总览', requiresAuth: true, roles: ['admin'] }
      },
      {
        path: '/grade-entry',
        name: 'grade-entry',
        component: () => import('../views/grades/GradeEntryView.vue'),
        meta: { title: '成绩录入', requiresAuth: true, roles: ['teacher'] }
      },
      {
        path: '/schedules',
        name: 'schedules',
        component: () => import('../views/schedules/ScheduleManageView.vue'),
        meta: { title: '班级课表管理', requiresAuth: true, roles: ['admin'] }
      },
      {
        path: '/notices',
        name: 'notices',
        component: () => import('../views/notices/NoticeView.vue'),
        meta: { title: '班级公告管理', requiresAuth: true, roles: ['admin'] }
      },
      {
        path: '/operation-logs',
        name: 'operation-logs',
        component: () => import('../views/logs/OperationLogView.vue'),
        meta: { title: '操作日志', requiresAuth: true, roles: ['admin'] }
      },
      {
        path: '/dict-manage',
        name: 'dict-manage',
        component: () => import('../views/dicts/DictManageView.vue'),
        meta: { title: '字典管理', requiresAuth: true, roles: ['admin'] }
      },
      {
        path: '/notice/detail/:id',
        name: 'notice-detail',
        component: () => import('../views/notices/NoticeDetailView.vue'),
        meta: { title: '公告详情', requiresAuth: true, roles: ['admin', 'teacher', 'user'] }
      },
      {
        path: '/course-browse',
        name: 'course-browse',
        component: () => import('../views/user/CourseBrowseView.vue'),
        meta: { title: '课程查看', requiresAuth: true, roles: ['user'] }
      },
      {
        path: '/my-grades',
        name: 'my-grades',
        component: () => import('../views/user/MyGradeView.vue'),
        meta: { title: '我的成绩', requiresAuth: true, roles: ['user'] }
      },
      {
        path: '/my-schedule',
        name: 'my-schedule',
        component: () => import('../views/user/MyScheduleView.vue'),
        meta: { title: '我的课表', requiresAuth: true, roles: ['user'] }
      },
      {
        path: '/ai-assistant',
        name: 'ai-assistant',
        component: () => import('../views/user/AiAssistantView.vue'),
        meta: { title: 'AI 学习助手', requiresAuth: true, roles: ['user'] }
      },
      {
        path: '/notice-read',
        name: 'notice-read',
        component: () => import('../views/user/NoticeReadView.vue'),
        meta: { title: '公告查看', requiresAuth: true, roles: ['teacher', 'user'] }
      },
      {
        path: '/profile',
        name: 'profile',
        component: () => import('../views/ProfileView.vue'),
        meta: { title: '个人中心', requiresAuth: true, roles: ['admin', 'teacher', 'user'] }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to) => {
  document.title = `${to.meta.title || '班级信息管理系统'} - Class Management`

  if (!to.meta.public && to.meta.requiresAuth && !isLoggedIn()) {
    return '/login'
  }

  if (to.path === '/login' && isLoggedIn()) {
    return '/dashboard'
  }

  const role = getUserRole()
  const allowRoles = to.meta.roles
  if (to.meta.requiresAuth && Array.isArray(allowRoles) && !allowRoles.includes(role)) {
    ElMessage.warning('暂无权限访问')
    return '/403'
  }

  return true
})

export default router
