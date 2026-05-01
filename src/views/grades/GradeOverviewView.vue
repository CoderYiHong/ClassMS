<script setup>
// 管理员成绩总览：仅支持查询、查看、统计、导出，不允许新增/编辑/删除/导入
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { addOperationLog, getDictionaryItems, listData } from '../../services/db'
import { exportToExcel } from '../../utils/excel'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, PieChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { init } from 'echarts/core'

use([CanvasRenderer, BarChart, PieChart, GridComponent, LegendComponent, TooltipComponent])

const tableData = ref([])
const classOptions = ref([])
const detailVisible = ref(false)
const detail = ref({})
const page = reactive({ current: 1, size: 8 })
const examTypeItems = getDictionaryItems('exam_type')
const scoreLevelItems = getDictionaryItems('score_level')

const query = reactive({
  studentNo: '',
  studentName: '',
  courseName: '',
  teacherName: '',
  className: '',
  examType: '',
  scoreLevel: ''
})

function toDictValue(raw, dictItems) {
  const text = String(raw ?? '').trim()
  if (!text) return text
  const matched = dictItems.find((item) => item.value === text || item.label === text)
  return matched ? matched.value : text
}

function toDictLabel(raw, dictItems) {
  const text = String(raw ?? '').trim()
  if (!text) return ''
  const matched = dictItems.find((item) => item.value === text || item.label === text)
  return matched ? matched.label : text
}

function normalizeRows(rows = []) {
  return rows.map((item) => {
    const examDate = String(item.examDate || item.examTime || '').trim()
    return {
      ...item,
      teacherName: String(item.teacherName || '').trim(),
      examType: toDictValue(item.examType || 'final', examTypeItems),
      scoreLevel: toDictValue(item.scoreLevel || item.gradeStatus || 'pass', scoreLevelItems),
      examDate,
      examTime: examDate
    }
  })
}

function loadData() {
  const students = listData('students')
  const studentClassMap = new Map(
    students.map((student) => [String(student.studentNo || '').trim(), String(student.className || '').trim()])
  )
  classOptions.value = Array.from(new Set(students.map((student) => String(student.className || '').trim()).filter(Boolean)))
  const allRows = listData('grades')
  tableData.value = normalizeRows(allRows).map((item) => {
    const studentNo = String(item.studentNo || '').trim()
    return {
      ...item,
      className: String(item.className || '').trim() || studentClassMap.get(studentNo) || '-'
    }
  })
}

const filteredData = computed(() =>
  tableData.value.filter(
    (item) =>
      item.studentNo.includes(query.studentNo) &&
      item.studentName.includes(query.studentName) &&
      item.courseName.includes(query.courseName) &&
      item.teacherName.includes(query.teacherName) &&
      (!query.className || item.className === query.className) &&
      (!query.examType || item.examType === query.examType) &&
      (!query.scoreLevel || item.scoreLevel === query.scoreLevel)
  )
)

const pagedData = computed(() => {
  const start = (page.current - 1) * page.size
  return filteredData.value.slice(start, start + page.size)
})

const analysisStats = computed(() => {
  const rows = filteredData.value
  if (!rows.length) {
    return { avg: 0, max: 0, min: 0, passRate: 0 }
  }
  const scores = rows.map((item) => Number(item.score) || 0)
  const total = scores.reduce((sum, cur) => sum + cur, 0)
  const passCount = scores.filter((item) => item >= 60).length
  return {
    avg: Number((total / scores.length).toFixed(2)),
    max: Math.max(...scores),
    min: Math.min(...scores),
    passRate: Number(((passCount / scores.length) * 100).toFixed(2))
  }
})

const selectedClassTitle = computed(() => (query.className ? `${query.className}成绩总览` : '全部班级成绩总览'))
const selectedClassText = computed(() => query.className || '全部班级')
const statsAvgTitle = computed(() => (query.className ? '班级平均分' : '全部班级平均分'))
const statsMaxTitle = computed(() => (query.className ? '班级最高分' : '最高单科成绩'))
const statsMinTitle = computed(() => (query.className ? '班级最低分' : '最低单科成绩'))
const statsPassRateTitle = computed(() => (query.className ? '班级及格率(%)' : '全部班级及格率(%)'))
const statusChartTitle = computed(() => `${selectedClassText.value}成绩等级分布`)

const avgChartRef = ref(null)
const statusChartRef = ref(null)
const classAvgChartRef = ref(null)
let avgChart = null
let statusChart = null
let classAvgChart = null

function renderCharts() {
  if (!avgChartRef.value || !statusChartRef.value || !classAvgChartRef.value) return
  if (!avgChart) avgChart = init(avgChartRef.value)
  if (!statusChart) statusChart = init(statusChartRef.value)
  if (!classAvgChart) classAvgChart = init(classAvgChartRef.value)

  const courseMap = {}
  filteredData.value.forEach((item) => {
    const key = item.courseName || '未命名课程'
    if (!courseMap[key]) courseMap[key] = []
    courseMap[key].push(Number(item.score) || 0)
  })
  const courseNames = Object.keys(courseMap)
  const courseAvg = courseNames.map((name) => {
    const scores = courseMap[name]
    const total = scores.reduce((sum, cur) => sum + cur, 0)
    return Number((total / scores.length).toFixed(2))
  })

  const statusMap = {}
  scoreLevelItems.forEach((item) => {
    statusMap[item.label] = 0
  })
  filteredData.value.forEach((item) => {
    const key = toDictLabel(item.scoreLevel, scoreLevelItems) || '未知'
    statusMap[key] = (statusMap[key] || 0) + 1
  })

  const classMap = {}
  filteredData.value.forEach((item) => {
    const key = item.className || '-'
    if (!classMap[key]) classMap[key] = []
    classMap[key].push(Number(item.score) || 0)
  })
  const classNames = Object.keys(classMap)
  const classAvg = classNames.map((name) => {
    const scores = classMap[name]
    const total = scores.reduce((sum, cur) => sum + cur, 0)
    return Number((total / scores.length).toFixed(2))
  })

  avgChart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 30, right: 18, top: 30, bottom: 24, containLabel: true },
    xAxis: { type: 'category', data: courseNames },
    yAxis: { type: 'value', name: '平均分', min: 0, max: 100 },
    series: [{ type: 'bar', data: courseAvg, itemStyle: { color: '#409eff', borderRadius: [6, 6, 0, 0] } }]
  })

  statusChart.setOption({
    tooltip: { trigger: 'item' },
    legend: { bottom: 0 },
    series: [
      {
        name: '成绩等级',
        type: 'pie',
        radius: ['35%', '62%'],
        data: Object.keys(statusMap).map((key) => ({ name: key, value: statusMap[key] }))
      }
    ]
  })

  classAvgChart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 30, right: 18, top: 30, bottom: 24, containLabel: true },
    xAxis: { type: 'category', data: classNames },
    yAxis: { type: 'value', name: '平均分', min: 0, max: 100 },
    series: [{ type: 'bar', data: classAvg, itemStyle: { color: '#67c23a', borderRadius: [6, 6, 0, 0] } }]
  })
}

function onResize() {
  if (avgChart) avgChart.resize()
  if (statusChart) statusChart.resize()
  if (classAvgChart) classAvgChart.resize()
}

function handleSearch() {
  page.current = 1
}

function handleReset() {
  query.studentNo = ''
  query.studentName = ''
  query.courseName = ''
  query.teacherName = ''
  query.className = ''
  query.examType = ''
  query.scoreLevel = ''
  handleSearch()
}

function openDetail(row) {
  detail.value = row
  detailVisible.value = true
}

function handleExport() {
  const exportRows = filteredData.value.map((item) => ({
    ...item,
    examType: toDictLabel(item.examType, examTypeItems),
    scoreLevel: toDictLabel(item.scoreLevel, scoreLevelItems)
  }))
  exportToExcel(
    exportRows,
    [
      { header: '学号', field: 'studentNo' },
      { header: '学生姓名', field: 'studentName' },
      { header: '班级', field: 'className' },
      { header: '课程名称', field: 'courseName' },
      { header: '任课教师', field: 'teacherName' },
      { header: '考试类型', field: 'examType' },
      { header: '成绩', field: 'score' },
      { header: '考试时间', field: 'examDate' },
      { header: '成绩等级', field: 'scoreLevel' }
    ],
    '成绩总览.xlsx'
  )
  addOperationLog({
    module: '成绩总览',
    type: '导出',
    content: `导出成绩总览，共 ${exportRows.length} 条`
  })
  ElMessage.success('导出成功')
}

loadData()

watch(
  () => filteredData.value,
  async () => {
    await nextTick()
    renderCharts()
  },
  { deep: true }
)

onMounted(async () => {
  await nextTick()
  renderCharts()
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  if (avgChart) {
    avgChart.dispose()
    avgChart = null
  }
  if (statusChart) {
    statusChart.dispose()
    statusChart = null
  }
  if (classAvgChart) {
    classAvgChart.dispose()
    classAvgChart = null
  }
})
</script>

<template>
  <el-card class="page-card">
    <h2 class="page-title">{{ selectedClassTitle }}</h2>
    <el-alert type="info" :closable="false" style="margin-bottom: 12px">
      <template #title>
        当前统计范围：{{ selectedClassText }}。图表、统计卡片与成绩明细会随班级、课程、考试类型、成绩等级筛选实时联动。
      </template>
    </el-alert>
    <el-form :model="query" inline class="query-form">
      <el-form-item label="学号">
        <el-input v-model="query.studentNo" placeholder="请输入学号" clearable style="width: 150px" />
      </el-form-item>
      <el-form-item label="学生姓名">
        <el-input v-model="query.studentName" placeholder="请输入姓名" clearable style="width: 150px" />
      </el-form-item>
      <el-form-item label="课程名称">
        <el-input v-model="query.courseName" placeholder="请输入课程" clearable style="width: 150px" />
      </el-form-item>
      <el-form-item label="任课教师">
        <el-input v-model="query.teacherName" placeholder="请输入教师姓名" clearable style="width: 150px" />
      </el-form-item>
      <el-form-item label="班级">
        <el-select v-model="query.className" clearable style="width: 150px" placeholder="全部班级">
          <el-option label="全部班级" value="" />
          <el-option v-for="item in classOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="考试类型">
        <el-select v-model="query.examType" clearable style="width: 130px" placeholder="请选择">
          <el-option v-for="item in examTypeItems" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="成绩等级">
        <el-select v-model="query.scoreLevel" clearable style="width: 130px" placeholder="请选择">
          <el-option v-for="item in scoreLevelItems" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button type="primary" plain @click="handleExport">导出 Excel</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="12" style="margin-bottom: 10px">
      <el-col :span="6"><el-statistic :title="statsAvgTitle" :value="analysisStats.avg" /></el-col>
      <el-col :span="6"><el-statistic :title="statsMaxTitle" :value="analysisStats.max" /></el-col>
      <el-col :span="6"><el-statistic :title="statsMinTitle" :value="analysisStats.min" /></el-col>
      <el-col :span="6"><el-statistic :title="statsPassRateTitle" :value="analysisStats.passRate" /></el-col>
    </el-row>
    <el-alert type="info" :closable="false" style="margin-bottom: 12px">
      <template #title>
        统计说明：当前展示的是{{ selectedClassText }}在筛选范围内的成绩数据。平均分、最高分、最低分和及格率均基于当前筛选结果实时计算。
      </template>
    </el-alert>
    <el-row :gutter="12" style="margin-bottom: 14px">
      <el-col :span="14">
        <el-card shadow="never">
          <template #header><span>各课程平均分对比</span></template>
          <div style="margin: -4px 0 10px; color: #64748b; font-size: 13px">
            统计{{ selectedClassText }}在当前筛选范围内各课程的平均成绩。
          </div>
          <div ref="avgChartRef" style="height: 260px" />
        </el-card>
      </el-col>
      <el-col :span="10">
        <el-card shadow="never">
          <template #header><span>{{ statusChartTitle }}</span></template>
          <div style="margin: -4px 0 10px; color: #64748b; font-size: 13px">
            按优秀、良好、及格、不及格统计{{ selectedClassText }}当前成绩记录数量。
          </div>
          <div ref="statusChartRef" style="height: 260px" />
        </el-card>
      </el-col>
    </el-row>
    <el-card shadow="never" style="margin-bottom: 14px">
      <template #header><span>各班级平均分对比</span></template>
      <div style="margin: -4px 0 10px; color: #64748b; font-size: 13px">
        统计当前筛选范围内各班级整体平均分，便于管理员横向对比班级成绩表现。
      </div>
      <div ref="classAvgChartRef" style="height: 240px" />
    </el-card>

    <div style="margin-bottom: 8px">
      <div style="font-size: 16px; font-weight: 600; color: #1e293b">成绩明细列表</div>
      <div style="margin-top: 4px; color: #64748b; font-size: 13px">展示当前筛选条件下的学生成绩记录。</div>
    </div>
    <div class="table-wrapper">
      <el-table :data="pagedData" stripe>
        <el-table-column type="index" label="序号" width="70" />
        <el-table-column prop="studentNo" label="学号" width="110" />
        <el-table-column prop="studentName" label="学生姓名" width="100" />
        <el-table-column prop="className" label="班级" min-width="130" show-overflow-tooltip />
        <el-table-column prop="courseName" label="课程名称" min-width="140" />
        <el-table-column prop="teacherName" label="任课教师" width="100" />
        <el-table-column label="考试类型" width="100">
          <template #default="{ row }">{{ toDictLabel(row.examType, examTypeItems) }}</template>
        </el-table-column>
        <el-table-column prop="score" label="成绩" width="70" />
        <el-table-column prop="examDate" label="考试时间" width="120" />
        <el-table-column label="成绩等级" width="90">
          <template #default="{ row }">{{ toDictLabel(row.scoreLevel, scoreLevelItems) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button type="info" link @click="openDetail(row)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div style="margin-top: 14px; display: flex; justify-content: flex-end">
      <el-pagination
        v-model:current-page="page.current"
        v-model:page-size="page.size"
        background
        layout="total, prev, pager, next"
        :total="filteredData.length"
      />
    </div>
  </el-card>

  <el-dialog v-model="detailVisible" title="成绩详情" width="560px">
    <el-descriptions :column="2" border>
      <el-descriptions-item label="学号">{{ detail.studentNo }}</el-descriptions-item>
      <el-descriptions-item label="学生姓名">{{ detail.studentName }}</el-descriptions-item>
      <el-descriptions-item label="班级">{{ detail.className || '-' }}</el-descriptions-item>
      <el-descriptions-item label="课程名称">{{ detail.courseName }}</el-descriptions-item>
      <el-descriptions-item label="任课教师">{{ detail.teacherName || '-' }}</el-descriptions-item>
      <el-descriptions-item label="考试类型">{{ toDictLabel(detail.examType, examTypeItems) }}</el-descriptions-item>
      <el-descriptions-item label="成绩">{{ detail.score }}</el-descriptions-item>
      <el-descriptions-item label="考试时间">{{ detail.examDate || detail.examTime }}</el-descriptions-item>
      <el-descriptions-item label="成绩等级">{{ toDictLabel(detail.scoreLevel, scoreLevelItems) }}</el-descriptions-item>
    </el-descriptions>
  </el-dialog>
</template>
