<script setup>
// 班级概览：管理员展示班级管理概览，普通用户展示个人学习概览
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getCurrentUser, getDashboardStats, getDictionaryItems, listData } from '../services/db'
import { Bell, Collection, DataLine, Reading, UserFilled } from '@element-plus/icons-vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, PieChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { init } from 'echarts/core'

use([CanvasRenderer, BarChart, PieChart, GridComponent, LegendComponent, TooltipComponent])

const router = useRouter()
const user = computed(() => getCurrentUser())
const isAdmin = computed(() => user.value?.role === 'admin')
const isTeacher = computed(() => user.value?.role === 'teacher')
const stats = computed(() => getDashboardStats())
const scoreLevelItems = getDictionaryItems('score_level')
const studentStatusItems = getDictionaryItems('student_status')
const latestNotices = computed(() =>
  listData('notices')
    .sort((a, b) => (a.publishTime > b.publishTime ? -1 : 1))
    .slice(0, 6)
)
const latestGrades = computed(() =>
  listData('grades')
    .sort((a, b) => ((a.examDate || a.examTime || '') > (b.examDate || b.examTime || '') ? -1 : 1))
    .slice(0, 6)
)
const teacherGrades = computed(() => {
  if (!isTeacher.value) return []
  const name = String(user.value?.name || '').trim()
  return listData('grades').filter((item) => String(item.teacherName || '').trim() === name)
})
const latestTeacherGrades = computed(() =>
  [...teacherGrades.value]
    .sort((a, b) => ((a.examDate || a.examTime || '') > (b.examDate || b.examTime || '') ? -1 : 1))
    .slice(0, 6)
)
const myGrades = computed(() => {
  if (!user.value?.studentNo) return []
  return listData('grades').filter((item) => item.studentNo === user.value.studentNo)
})
const latestMyGrades = computed(() =>
  [...myGrades.value]
    .sort((a, b) => (a.examTime > b.examTime ? -1 : 1))
    .slice(0, 6)
)
const classStudentStats = computed(() => {
  const classMap = {}
  listData('students').forEach((item) => {
    const className = String(item.className || '未分班').trim()
    classMap[className] = (classMap[className] || 0) + 1
  })
  return Object.keys(classMap).map((className) => ({ className, studentCount: classMap[className] }))
})
const classGradeStats = computed(() => {
  const scoreLevelMapByClass = {}
  const scoreMapByClass = {}
  listData('grades').forEach((item) => {
    const className = String(item.className || '未分班').trim()
    if (!scoreLevelMapByClass[className]) scoreLevelMapByClass[className] = { 优秀: 0, 良好: 0, 及格: 0, 不及格: 0 }
    const level = toDictLabel(item.scoreLevel || item.gradeStatus, scoreLevelItems)
    scoreLevelMapByClass[className][level] = (scoreLevelMapByClass[className][level] || 0) + 1
    if (!scoreMapByClass[className]) scoreMapByClass[className] = []
    scoreMapByClass[className].push(Number(item.score) || 0)
  })
  return Object.keys(scoreLevelMapByClass).map((className) => {
    const scoreRows = scoreMapByClass[className] || []
    const total = scoreRows.reduce((sum, value) => sum + value, 0)
    return {
      className,
      excellentCount: scoreLevelMapByClass[className].优秀 || 0,
      goodCount: scoreLevelMapByClass[className].良好 || 0,
      passCount: scoreLevelMapByClass[className].及格 || 0,
      failCount: scoreLevelMapByClass[className].不及格 || 0,
      avgScore: scoreRows.length ? Number((total / scoreRows.length).toFixed(2)) : 0
    }
  })
})
const mySchedules = computed(() => {
  if (!user.value?.studentNo) return []
  return listData('schedules').filter((item) => item.studentNo === user.value.studentNo)
})
const weekCourseCount = computed(() => mySchedules.value.length)
const gradedCourseCount = computed(() => myGrades.value.length)
const noticeCount = computed(() => listData('notices').length)
const averageScore = computed(() => {
  if (!myGrades.value.length) return 0
  const total = myGrades.value.reduce((sum, item) => sum + (Number(item.score) || 0), 0)
  return Number((total / myGrades.value.length).toFixed(2))
})
const todayWeekday = computed(() => {
  const map = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return map[new Date().getDay()]
})
const todayCourses = computed(() =>
  mySchedules.value
    .filter((item) => item.weekday === todayWeekday.value)
    .sort((a, b) => String(a.section || '').localeCompare(String(b.section || ''), 'zh-CN'))
)
const teacherCourseCount = computed(() => {
  if (!isTeacher.value) return 0
  const courseSet = new Set(teacherGrades.value.map((item) => item.courseName))
  return courseSet.size
})
const teacherAverageScore = computed(() => {
  if (!teacherGrades.value.length) return 0
  const total = teacherGrades.value.reduce((sum, item) => sum + (Number(item.score) || 0), 0)
  return Number((total / teacherGrades.value.length).toFixed(2))
})
const systemFeatureRows = [
  {
    module: '学生管理',
    description: '支持班级学生信息的新增、查询、查看、编辑与删除，适用于班级日常教学管理场景。'
  },
  {
    module: '课程管理',
    description: '支持班级课程信息的新增、查询、查看、编辑与删除，数据通过 Node.js 后端接口进行读写。'
  },
  {
    module: '成绩模块',
    description: '支持班级成绩录入、查询、统计与导出，并可根据学号关联学生信息。'
  }
]

const studentStatusChartRef = ref(null)
const gradeLevelChartRef = ref(null)
let studentStatusChart = null
let gradeLevelChart = null

function toDictLabel(raw, dictItems) {
  const text = String(raw ?? '').trim()
  if (!text) return ''
  const matched = dictItems.find((item) => item.value === text || item.label === text)
  return matched ? matched.label : text
}

function initCharts() {
  const studentStatus = { 在读: 0, 休学: 0, 毕业: 0 }
  const gradeDist = { 优秀: 0, 良好: 0, 及格: 0, 不及格: 0 }

  listData('students').forEach((item) => {
    const statusLabel = toDictLabel(item.status, studentStatusItems)
    studentStatus[statusLabel] = (studentStatus[statusLabel] || 0) + 1
  })
  listData('grades').forEach((g) => {
    const level = toDictLabel(g.scoreLevel || g.gradeStatus, scoreLevelItems)
    gradeDist[level] = (gradeDist[level] || 0) + 1
  })

  if (!studentStatusChartRef.value || !gradeLevelChartRef.value) return
  if (!studentStatusChart) studentStatusChart = init(studentStatusChartRef.value)
  if (!gradeLevelChart) gradeLevelChart = init(gradeLevelChartRef.value)

  studentStatusChart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 32, right: 18, top: 28, bottom: 24, containLabel: true },
    xAxis: { type: 'category', data: ['在读', '休学', '毕业'], axisTick: { alignWithLabel: true } },
    yAxis: { type: 'value', name: '人数' },
    series: [
      {
        name: '学生状态',
        type: 'bar',
        barWidth: 28,
        itemStyle: { borderRadius: [6, 6, 0, 0], color: '#409eff' },
        data: [studentStatus['在读'], studentStatus['休学'], studentStatus['毕业']]
      }
    ]
  })

  gradeLevelChart.setOption({
    tooltip: { trigger: 'item' },
    legend: { bottom: 0 },
    series: [
      {
        name: '成绩等级',
        type: 'pie',
        radius: ['35%', '62%'],
        data: [
          { name: '优秀', value: gradeDist['优秀'] },
          { name: '良好', value: gradeDist['良好'] },
          { name: '及格', value: gradeDist['及格'] },
          { name: '不及格', value: gradeDist['不及格'] }
        ]
      }
    ]
  })
}

function onResize() {
  if (studentStatusChart) studentStatusChart.resize()
  if (gradeLevelChart) gradeLevelChart.resize()
}

onMounted(async () => {
  if (!isAdmin.value) return
  await nextTick()
  initCharts()
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  if (studentStatusChart) studentStatusChart.dispose()
  if (gradeLevelChart) gradeLevelChart.dispose()
  studentStatusChart = null
  gradeLevelChart = null
})

function getNoticeTagType(type) {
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

function goNoticeDetail(row) {
  router.push(`/notice/detail/${row.id}`)
}

function goMoreNotice() {
  router.push(user.value?.role === 'admin' ? '/notices' : '/notice-read')
}

function goMySchedule() {
  router.push('/my-schedule')
}
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 16px">
    <h2 class="page-title">班级数据概览</h2>

    <template v-if="isAdmin">
      <div class="dashboard-grid">
        <el-card class="dashboard-card">
          <el-statistic title="班级学生数" :value="stats.students" />
          <div class="stat-desc"><el-icon><UserFilled /></el-icon> 当前班级学生总人数</div>
        </el-card>
        <el-card class="dashboard-card">
          <el-statistic title="任课教师数" :value="stats.teachers" />
          <div class="stat-desc"><el-icon><Reading /></el-icon> 当前参与授课教师人数</div>
        </el-card>
        <el-card class="dashboard-card">
          <el-statistic title="班级课程数" :value="stats.courses" />
          <div class="stat-desc"><el-icon><Collection /></el-icon> 当前班级开设课程数量</div>
        </el-card>
        <el-card class="dashboard-card">
          <el-statistic title="成绩记录数" :value="stats.grades" />
          <div class="stat-desc"><el-icon><DataLine /></el-icon> 当前已录入成绩记录条数</div>
        </el-card>
        <el-card class="dashboard-card">
          <el-statistic title="班级公告数" :value="stats.notices" />
          <div class="stat-desc"><el-icon><Bell /></el-icon> 当前班级公告总条数</div>
        </el-card>
      </div>

      <el-row :gutter="16">
        <el-col :span="12">
          <el-card class="page-card">
            <template #header>
              <div style="font-weight: 600">班级学生状态分布</div>
            </template>
            <div class="chart-desc">统计当前班级在读、休学、毕业学生人数。</div>
            <div ref="studentStatusChartRef" style="height: 300px; width: 100%" />
          </el-card>
        </el-col>
        <el-col :span="12">
          <el-card class="page-card">
            <template #header>
              <div style="font-weight: 600">班级成绩等级分布</div>
            </template>
            <div class="chart-desc">按优秀、良好、及格、不及格统计成绩记录数量。</div>
            <div ref="gradeLevelChartRef" style="height: 300px; width: 100%" />
          </el-card>
        </el-col>
      </el-row>
      <el-row :gutter="16" style="margin-top: 16px">
        <el-col :span="12">
          <el-card class="page-card">
            <template #header>
              <div style="font-weight: 600">各班学生人数统计</div>
            </template>
            <el-table :data="classStudentStats" stripe>
              <el-table-column type="index" label="#" width="56" />
              <el-table-column prop="className" label="班级" min-width="150" />
              <el-table-column prop="studentCount" label="学生人数" width="100" />
            </el-table>
          </el-card>
        </el-col>
        <el-col :span="12">
          <el-card class="page-card">
            <template #header>
              <div style="font-weight: 600">各班成绩分布统计</div>
            </template>
            <el-table :data="classGradeStats" stripe>
              <el-table-column prop="className" label="班级" min-width="130" />
              <el-table-column prop="excellentCount" label="优秀" width="72" />
              <el-table-column prop="goodCount" label="良好" width="72" />
              <el-table-column prop="passCount" label="及格" width="72" />
              <el-table-column prop="failCount" label="不及格" width="80" />
              <el-table-column prop="avgScore" label="平均分" width="80" />
            </el-table>
          </el-card>
        </el-col>
      </el-row>
    </template>
    <template v-else-if="isTeacher">
      <div class="dashboard-grid">
        <el-card class="dashboard-card">
          <el-statistic title="授课课程数" :value="teacherCourseCount" />
        </el-card>
        <el-card class="dashboard-card">
          <el-statistic title="成绩记录数" :value="teacherGrades.length" />
        </el-card>
        <el-card class="dashboard-card">
          <el-statistic title="平均成绩" :value="teacherAverageScore" />
        </el-card>
        <el-card class="dashboard-card">
          <el-statistic title="班级公告数" :value="noticeCount" />
        </el-card>
      </div>
    </template>
    <template v-else>
      <div class="dashboard-grid">
        <el-card class="dashboard-card">
          <el-statistic title="本周课程数" :value="weekCourseCount" />
        </el-card>
        <el-card class="dashboard-card">
          <el-statistic title="已出成绩门数" :value="gradedCourseCount" />
        </el-card>
        <el-card class="dashboard-card">
          <el-statistic title="班级公告数" :value="noticeCount" />
        </el-card>
        <el-card class="dashboard-card">
          <el-statistic title="平均成绩" :value="averageScore" />
        </el-card>
      </div>
    </template>

    <el-row :gutter="16">
      <el-col :span="12">
        <el-card class="page-card">
          <template #header>
            <div style="display: flex; justify-content: space-between; align-items: center">
              <span style="font-weight: 600">班级公告</span>
              <el-button type="primary" link @click="goMoreNotice">更多公告</el-button>
            </div>
          </template>
          <el-table :data="latestNotices" stripe>
            <el-table-column type="index" label="#" width="56" />
            <el-table-column label="公告标题" min-width="170">
              <template #default="{ row }">
                <span class="notice-link" @click="goNoticeDetail(row)">{{ row.title }}</span>
              </template>
            </el-table-column>
            <el-table-column label="类型" width="100">
              <template #default="{ row }">
                <el-tag :type="getNoticeTagType(row.type)" size="small">{{ row.type }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="publisher" label="发布人" width="110" />
            <el-table-column prop="publishTime" label="发布时间" width="120" />
          </el-table>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card class="page-card">
          <template #header>
            <div style="display: flex; justify-content: space-between; align-items: center">
              <span style="font-weight: 600">{{ isAdmin ? '班级最近成绩记录' : isTeacher ? '我录入的最近成绩' : '我的最近成绩' }}</span>
              <el-button v-if="!isAdmin && !isTeacher" type="primary" link @click="goMySchedule">我的课表</el-button>
            </div>
            <div v-if="isAdmin" class="table-tip">展示最近录入的班级成绩数据。</div>
          </template>
          <el-table :data="isAdmin ? latestGrades : isTeacher ? latestTeacherGrades : latestMyGrades" stripe>
            <el-table-column type="index" label="#" width="56" />
            <el-table-column prop="courseName" label="课程" min-width="140" />
            <el-table-column prop="score" label="成绩" width="70" />
            <el-table-column label="等级" width="90">
              <template #default="{ row }">
                {{ toDictLabel(row.scoreLevel || row.gradeStatus, scoreLevelItems) }}
              </template>
            </el-table-column>
            <el-table-column label="考试时间" width="120">
              <template #default="{ row }">{{ row.examDate || row.examTime }}</template>
            </el-table-column>
            <el-table-column v-if="isAdmin || isTeacher" prop="studentName" label="学生" width="90" />
            <template v-if="!isAdmin" #empty>
              <el-empty description="暂无成绩数据" />
            </template>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <el-card v-if="!isAdmin && !isTeacher" class="page-card">
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center">
          <span style="font-weight: 600">今日课程（{{ todayWeekday }}）</span>
          <el-button type="primary" link @click="goMySchedule">查看完整课表</el-button>
        </div>
      </template>
      <el-table :data="todayCourses" stripe>
        <el-table-column prop="section" label="节次" width="100" />
        <el-table-column prop="courseName" label="课程名称" min-width="160" />
        <el-table-column prop="timeRange" label="上课时间" width="130" />
        <el-table-column prop="classroom" label="教室" width="100" />
        <el-table-column prop="teacher" label="任课教师" width="110" />
        <template #empty>
          <el-empty description="今日暂无课程安排" />
        </template>
      </el-table>
    </el-card>

    <el-card v-if="isAdmin" class="page-card">
      <template #header>
        <div style="font-weight: 600">系统功能说明</div>
      </template>
      <el-table :data="systemFeatureRows" stripe>
        <el-table-column type="index" label="#" width="60" />
        <el-table-column prop="module" label="模块" width="120" />
        <el-table-column prop="description" label="功能描述" />
      </el-table>
    </el-card>
  </div>
</template>

<style scoped>
.stat-desc {
  margin-top: 8px;
  color: #64748b;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.chart-desc {
  margin: -4px 0 10px;
  color: #64748b;
  font-size: 13px;
}

.table-tip {
  margin-top: 6px;
  color: #64748b;
  font-size: 13px;
}

.notice-link {
  color: #2f6df6;
  cursor: pointer;
  transition: all 0.2s ease;
}

.notice-link:hover {
  color: #1d4ed8;
  text-decoration: underline;
}
</style>
