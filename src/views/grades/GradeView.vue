<script setup>
// 成绩管理：查询、新增、查看、编辑、删除、分页 + 成绩分析
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  addData,
  addOperationLog,
  deleteData,
  getDictionaryItems,
  getUserRole,
  listData,
  replaceData,
  updateData
} from '../../services/db'
import { downloadTemplate, exportToExcel, mapRowsByHeader, readExcelRows, validateImportRows } from '../../utils/excel'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, PieChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { init } from 'echarts/core'

use([CanvasRenderer, BarChart, PieChart, GridComponent, LegendComponent, TooltipComponent])

const tableData = ref([])
const studentTableData = ref([])
const dialogVisible = ref(false)
const detailVisible = ref(false)
const isEdit = ref(false)
const detail = ref({})
const page = reactive({ current: 1, size: 6 })
const importInputRef = ref(null)
const isAdmin = computed(() => getUserRole() === 'admin')
const examTypeItems = getDictionaryItems('exam_type')
const scoreLevelItems = getDictionaryItems('score_level')
const defaultExamTypeValue = examTypeItems[0]?.value || ''
const defaultScoreLevelValue = scoreLevelItems[0]?.value || ''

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
const avgChartRef = ref(null)
const statusChartRef = ref(null)
let avgChart = null
let statusChart = null

const excelColumns = [
  { header: '学号', field: 'studentNo' },
  { header: '学生姓名', field: 'studentName' },
  { header: '课程名称', field: 'courseName' },
  { header: '考试类型', field: 'examType' },
  { header: '成绩', field: 'score' },
  { header: '考试时间', field: 'examTime' },
  { header: '成绩等级', field: 'scoreLevel' }
]
const excelHeaderMap = {
  学号: 'studentNo',
  学生姓名: 'studentName',
  课程名称: 'courseName',
  考试类型: 'examType',
  成绩: 'score',
  考试时间: 'examTime',
  成绩等级: 'scoreLevel'
}
const templateExample = {
  studentNo: '2023999',
  studentName: '示例学生',
  courseName: '示例课程',
  examType: defaultExamTypeValue || 'final',
  score: 88,
  examTime: '2026-06-10',
  scoreLevel: defaultScoreLevelValue || 'good'
}

const query = reactive({
  studentNo: '',
  studentName: '',
  courseName: '',
  examType: '',
  scoreLevel: ''
})

const form = reactive({
  id: null,
  studentNo: '',
  studentName: '',
  courseName: '',
  examType: defaultExamTypeValue,
  score: 80,
  examTime: '',
  scoreLevel: defaultScoreLevelValue
})

function loadData() {
  tableData.value = listData('grades').map((item) => ({
    ...item,
    examType: toDictValue(item.examType || '期末考试', examTypeItems),
    scoreLevel: toDictValue(item.scoreLevel || item.gradeStatus || '及格', scoreLevelItems)
  }))
  studentTableData.value = listData('students')
}

const filteredData = computed(() =>
  tableData.value.filter(
    (item) =>
      item.studentNo.includes(query.studentNo) &&
      item.studentName.includes(query.studentName) &&
      item.courseName.includes(query.courseName) &&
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
const studentOptions = computed(() =>
  studentTableData.value.map((item) => ({
    value: item.studentNo,
    label: `${item.studentNo} - ${item.name}`,
    name: item.name
  }))
)

function renderCharts() {
  if (!avgChartRef.value || !statusChartRef.value) return
  if (!avgChart) avgChart = init(avgChartRef.value)
  if (!statusChart) statusChart = init(statusChartRef.value)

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
        name: '成绩状态',
        type: 'pie',
        radius: ['35%', '62%'],
        data: Object.keys(statusMap).map((key) => ({ name: key, value: statusMap[key] }))
      }
    ]
  })
}

function onResize() {
  if (avgChart) avgChart.resize()
  if (statusChart) statusChart.resize()
}

function resetForm() {
  form.id = null
  form.studentNo = ''
  form.studentName = ''
  form.courseName = ''
  form.examType = defaultExamTypeValue
  form.score = 80
  form.examTime = ''
  form.scoreLevel = defaultScoreLevelValue
}

function openAddDialog() {
  isEdit.value = false
  resetForm()
  dialogVisible.value = true
}

function openEditDialog(row) {
  isEdit.value = true
  Object.assign(form, { ...row, studentNo: String(row.studentNo || '') })
  dialogVisible.value = true
}

function openDetail(row) {
  detail.value = row
  detailVisible.value = true
}

function submitForm() {
  form.studentNo = String(form.studentNo || '').trim()
  form.studentName = String(form.studentName || '').trim()
  form.courseName = String(form.courseName || '').trim()
  if (!form.studentNo || !form.studentName || !form.courseName || !form.examType || !form.examTime || !form.scoreLevel) {
    ElMessage.warning('请填写完整信息')
    return
  }
  const payload = {
    ...form,
    examType: toDictValue(form.examType, examTypeItems),
    scoreLevel: toDictValue(form.scoreLevel, scoreLevelItems)
  }
  if (isEdit.value) {
    updateData('grades', form.id, payload, {
      module: '成绩管理',
      type: '编辑',
      content: `编辑成绩：${form.studentName}-${form.courseName}`
    })
    ElMessage.success('成绩信息更新成功')
  } else {
    addData('grades', payload, {
      module: '成绩管理',
      type: '新增',
      content: `新增成绩：${form.studentName}-${form.courseName}`
    })
    ElMessage.success('新增成绩成功')
  }
  dialogVisible.value = false
  loadData()
}

function handleSearch() {
  page.current = 1
}

function handleReset() {
  query.studentNo = ''
  query.studentName = ''
  query.courseName = ''
  query.examType = ''
  query.scoreLevel = ''
  handleSearch()
}

function handleDelete(row) {
  ElMessageBox.confirm(`确定删除 ${row.studentName} 的成绩记录吗？`, '提示', { type: 'warning' }).then(() => {
    deleteData('grades', row.id, {
      module: '成绩管理',
      type: '删除',
      content: `删除成绩：${row.studentName}-${row.courseName}`
    })
    ElMessage.success('删除成功')
    loadData()
  })
}

function triggerImport() {
  if (!isAdmin.value) return
  importInputRef.value?.click()
}

async function handleImportFileChange(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return

  try {
    const rawRows = await readExcelRows(file)
    const mappedRows = mapRowsByHeader(rawRows, excelHeaderMap)
    const importRows = mappedRows.map((item, index) => ({
      id: Date.now() + index,
      studentNo: String(item.studentNo || '').trim(),
      studentName: String(item.studentName || '').trim(),
      courseName: String(item.courseName || '').trim(),
      examType: toDictValue(String(item.examType || defaultExamTypeValue).trim() || defaultExamTypeValue, examTypeItems),
      score: Number(item.score) || 0,
      examTime: String(item.examTime || '').trim(),
      scoreLevel: toDictValue(String(item.scoreLevel || defaultScoreLevelValue).trim() || defaultScoreLevelValue, scoreLevelItems)
    }))
    validateImportRows(importRows, {
      required: ['studentNo', 'studentName', 'courseName', 'score', 'examTime'],
      validators: {
        score: (v) => {
          const score = Number(v)
          return score >= 0 && score <= 100 ? true : '成绩必须在 0-100 之间'
        },
        examTime: (v) =>
          (/^\d{4}-\d{2}-\d{2}$/.test(String(v).trim()) ? true : '考试时间格式应为 YYYY-MM-DD')
      }
    })
    replaceData('grades', importRows, {
      module: '成绩管理',
      type: '导入',
      content: `导入成绩数据，共 ${importRows.length} 条`
    })
    loadData()
    ElMessage.success('导入成功')
  } catch (error) {
    ElMessage.error(error.message || '导入失败')
  }
}

function handleExport() {
  exportToExcel(tableData.value, excelColumns, '成绩信息.xlsx')
  addOperationLog({
    module: '成绩管理',
    type: '导出',
    content: `导出成绩数据，共 ${tableData.value.length} 条`
  })
  ElMessage.success('导出成功')
}

function handleDownloadTemplate() {
  downloadTemplate(excelColumns, templateExample, '成绩导入模板.xlsx')
}

function handleStudentNoChange(studentNo) {
  const target = studentTableData.value.find((item) => item.studentNo === studentNo)
  if (target) {
    form.studentName = target.name
  }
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
})
</script>

<template>
  <el-card class="page-card">
    <h2 class="page-title">成绩管理</h2>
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
      <el-form-item label="考试类型">
        <el-select v-model="query.examType" clearable style="width: 120px">
          <el-option v-for="item in examTypeItems" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="成绩等级">
        <el-select v-model="query.scoreLevel" clearable style="width: 120px">
          <el-option v-for="item in scoreLevelItems" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button v-if="isAdmin" type="success" @click="openAddDialog">新增</el-button>
        <el-button v-if="isAdmin" type="warning" @click="triggerImport">导入 Excel</el-button>
        <el-button v-if="isAdmin" type="primary" plain @click="handleExport">导出 Excel</el-button>
        <el-button v-if="isAdmin" type="info" plain @click="handleDownloadTemplate">下载模板</el-button>
        <input
          ref="importInputRef"
          type="file"
          accept=".xlsx,.xls"
          style="display: none"
          @change="handleImportFileChange"
        />
      </el-form-item>
    </el-form>

    <el-row :gutter="12" style="margin-bottom: 10px">
      <el-col :span="6"><el-statistic title="平均分" :value="analysisStats.avg" /></el-col>
      <el-col :span="6"><el-statistic title="最高分" :value="analysisStats.max" /></el-col>
      <el-col :span="6"><el-statistic title="最低分" :value="analysisStats.min" /></el-col>
      <el-col :span="6"><el-statistic title="及格率(%)" :value="analysisStats.passRate" /></el-col>
    </el-row>
    <el-row :gutter="12" style="margin-bottom: 14px">
      <el-col :span="14">
        <el-card shadow="never">
          <template #header><span>各课程平均分</span></template>
          <div ref="avgChartRef" style="height: 260px" />
        </el-card>
      </el-col>
      <el-col :span="10">
        <el-card shadow="never">
          <template #header><span>成绩状态分布</span></template>
          <div ref="statusChartRef" style="height: 260px" />
        </el-card>
      </el-col>
    </el-row>

    <div class="table-wrapper">
      <el-table :data="pagedData" stripe>
        <el-table-column type="index" label="序号" width="70" />
        <el-table-column prop="studentNo" label="学号" width="110" />
        <el-table-column prop="studentName" label="学生姓名" width="100" />
        <el-table-column prop="courseName" label="课程名称" min-width="140" />
        <el-table-column label="考试类型" width="100">
          <template #default="{ row }">{{ toDictLabel(row.examType, examTypeItems) }}</template>
        </el-table-column>
        <el-table-column prop="score" label="成绩" width="70" />
        <el-table-column prop="examTime" label="考试时间" width="120" />
        <el-table-column label="成绩等级" width="90">
          <template #default="{ row }">
            <el-tag :type="toDictLabel(row.scoreLevel, scoreLevelItems) === '优秀' ? 'success' : toDictLabel(row.scoreLevel, scoreLevelItems) === '良好' ? 'primary' : toDictLabel(row.scoreLevel, scoreLevelItems) === '及格' ? 'warning' : 'danger'" class="status-tag">
              {{ toDictLabel(row.scoreLevel, scoreLevelItems) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="info" link @click="openDetail(row)">查看</el-button>
            <el-button v-if="isAdmin" type="primary" link @click="openEditDialog(row)">编辑</el-button>
            <el-button v-if="isAdmin" type="danger" link @click="handleDelete(row)">删除</el-button>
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

  <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑成绩' : '新增成绩'" width="560px">
    <el-form :model="form" label-width="90px">
      <el-form-item label="学号">
        <el-select
          v-model="form.studentNo"
          filterable
          allow-create
          default-first-option
          style="width: 100%"
          placeholder="请选择或输入学号"
          @change="handleStudentNoChange"
        >
          <el-option v-for="item in studentOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="学生姓名"><el-input v-model="form.studentName" /></el-form-item>
      <el-form-item label="课程名称"><el-input v-model="form.courseName" /></el-form-item>
      <el-form-item label="考试类型">
        <el-select v-model="form.examType" style="width: 100%">
          <el-option v-for="item in examTypeItems" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="成绩"><el-input-number v-model="form.score" :min="0" :max="100" /></el-form-item>
      <el-form-item label="考试时间">
        <el-date-picker
          v-model="form.examTime"
          type="date"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          placeholder="请选择考试时间"
        />
      </el-form-item>
      <el-form-item label="成绩等级">
        <el-select v-model="form.scoreLevel" style="width: 100%">
          <el-option v-for="item in scoreLevelItems" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="submitForm">确定</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="detailVisible" title="成绩详情" width="520px">
    <el-descriptions :column="2" border>
      <el-descriptions-item label="学号">{{ detail.studentNo }}</el-descriptions-item>
      <el-descriptions-item label="学生姓名">{{ detail.studentName }}</el-descriptions-item>
      <el-descriptions-item label="课程名称">{{ detail.courseName }}</el-descriptions-item>
      <el-descriptions-item label="考试类型">{{ toDictLabel(detail.examType, examTypeItems) }}</el-descriptions-item>
      <el-descriptions-item label="成绩">{{ detail.score }}</el-descriptions-item>
      <el-descriptions-item label="考试时间">{{ detail.examTime }}</el-descriptions-item>
      <el-descriptions-item label="成绩等级">{{ toDictLabel(detail.scoreLevel, scoreLevelItems) }}</el-descriptions-item>
    </el-descriptions>
  </el-dialog>
</template>
