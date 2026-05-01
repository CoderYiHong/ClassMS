<script setup>
// 教师成绩录入：教师仅能维护本人任课课程的成绩（查询、新增、编辑、删除、导入、导出、查看）
import { computed, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  addData,
  addOperationLog,
  deleteData,
  getCurrentUser,
  getDictionaryItems,
  listData,
  replaceData,
  updateData
} from '../../services/db'
import { downloadTemplate, exportToExcel, mapRowsByHeader, readExcelRows, validateImportRows } from '../../utils/excel'

const teacher = computed(() => getCurrentUser())
const teacherName = computed(() => String(teacher.value?.name || '').trim())
const tableData = ref([])
const studentTableData = ref([])
const courseTableData = ref([])
const dialogVisible = ref(false)
const detailVisible = ref(false)
const isEdit = ref(false)
const detail = ref({})
const page = reactive({ current: 1, size: 8 })
const importInputRef = ref(null)
const examTypeItems = getDictionaryItems('exam_type')
const scoreLevelItems = getDictionaryItems('score_level')
const defaultExamTypeValue = examTypeItems[0]?.value || ''
const defaultScoreLevelValue = scoreLevelItems[0]?.value || ''

const excelColumns = [
  { header: '学号', field: 'studentNo' },
  { header: '学生姓名', field: 'studentName' },
  { header: '班级', field: 'className' },
  { header: '课程名称', field: 'courseName' },
  { header: '任课教师', field: 'teacherName' },
  { header: '考试类型', field: 'examType' },
  { header: '成绩', field: 'score' },
  { header: '考试时间', field: 'examDate' },
  { header: '成绩等级', field: 'scoreLevel' }
]
const excelHeaderMap = {
  学号: 'studentNo',
  学生姓名: 'studentName',
  班级: 'className',
  课程名称: 'courseName',
  任课教师: 'teacherName',
  考试类型: 'examType',
  成绩: 'score',
  考试时间: 'examDate',
  成绩等级: 'scoreLevel'
}
const templateExample = {
  studentNo: '2023999',
  studentName: '示例学生',
  className: '软件技术一班',
  courseName: 'Vue 前端开发',
  teacherName: teacherName.value || '陈老师',
  examType: defaultExamTypeValue || 'final',
  score: 88,
  examDate: '2026-06-10',
  scoreLevel: defaultScoreLevelValue || 'good'
}

const query = reactive({
  studentNo: '',
  studentName: '',
  className: '',
  courseName: '',
  examType: '',
  scoreLevel: ''
})

const form = reactive({
  id: null,
  studentNo: '',
  studentName: '',
  courseName: '',
  teacherName: '',
  examType: defaultExamTypeValue,
  score: 80,
  examDate: '',
  scoreLevel: defaultScoreLevelValue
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
      className: String(item.className || '').trim(),
      teacherName: String(item.teacherName || '').trim(),
      examType: toDictValue(item.examType || 'final', examTypeItems),
      scoreLevel: toDictValue(item.scoreLevel || item.gradeStatus || 'pass', scoreLevelItems),
      examDate,
      examTime: examDate
    }
  })
}

function loadData() {
  const allRows = normalizeRows(listData('grades'))
  tableData.value = allRows.filter((item) => item.teacherName === teacherName.value)
  studentTableData.value = listData('students')
  courseTableData.value = listData('courses').filter((item) => String(item.teacherName || '').trim() === teacherName.value)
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

const studentOptions = computed(() =>
  studentTableData.value.map((item) => ({
    value: item.studentNo,
    label: `${item.studentNo} - ${item.name}`,
    name: item.name,
    className: item.className || ''
  }))
)
const courseOptions = computed(() =>
  courseTableData.value.map((item) => ({
    value: item.courseName,
    label: item.courseName
  }))
)

function resetForm() {
  form.id = null
  form.studentNo = ''
  form.studentName = ''
  form.className = ''
  form.courseName = ''
  form.teacherName = teacherName.value
  form.examType = defaultExamTypeValue
  form.score = 80
  form.examDate = ''
  form.scoreLevel = defaultScoreLevelValue
}

function openAddDialog() {
  isEdit.value = false
  resetForm()
  dialogVisible.value = true
}

function openEditDialog(row) {
  if (row.teacherName !== teacherName.value) {
    ElMessage.warning('无权限编辑其他教师成绩')
    return
  }
  isEdit.value = true
  Object.assign(form, { ...row, studentNo: String(row.studentNo || ''), teacherName: teacherName.value })
  dialogVisible.value = true
}

function openDetail(row) {
  detail.value = row
  detailVisible.value = true
}

function handleStudentNoChange(studentNo) {
  const target = studentTableData.value.find((item) => item.studentNo === studentNo)
  if (target) {
    form.studentName = target.name
    form.className = target.className || ''
  }
}

function submitForm() {
  form.studentNo = String(form.studentNo || '').trim()
  form.studentName = String(form.studentName || '').trim()
  form.courseName = String(form.courseName || '').trim()
  form.teacherName = teacherName.value
  if (!form.studentNo || !form.studentName || !form.courseName || !form.examType || !form.examDate || !form.scoreLevel) {
    ElMessage.warning('请填写完整信息')
    return
  }
  const payload = {
    ...form,
    teacherName: teacherName.value,
    className: String(form.className || '').trim() || '-',
    examType: toDictValue(form.examType, examTypeItems),
    scoreLevel: toDictValue(form.scoreLevel, scoreLevelItems),
    examDate: form.examDate,
    examTime: form.examDate
  }
  if (isEdit.value) {
    const row = tableData.value.find((item) => item.id === form.id)
    if (!row || row.teacherName !== teacherName.value) {
      ElMessage.warning('无权限编辑其他教师成绩')
      return
    }
    updateData('grades', form.id, payload, {
      module: '成绩录入',
      type: '编辑',
      content: `编辑成绩：${form.studentName}-${form.courseName}`
    })
    ElMessage.success('成绩更新成功')
  } else {
    addData('grades', payload, {
      module: '成绩录入',
      type: '新增',
      content: `新增成绩：${form.studentName}-${form.courseName}`
    })
    ElMessage.success('新增成绩成功')
  }
  dialogVisible.value = false
  loadData()
}

function handleDelete(row) {
  if (row.teacherName !== teacherName.value) {
    ElMessage.warning('无权限删除其他教师成绩')
    return
  }
  ElMessageBox.confirm(`确定删除 ${row.studentName} 的成绩记录吗？`, '提示', { type: 'warning' }).then(() => {
    deleteData('grades', row.id, {
      module: '成绩录入',
      type: '删除',
      content: `删除成绩：${row.studentName}-${row.courseName}`
    })
    ElMessage.success('删除成功')
    loadData()
  })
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

function triggerImport() {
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
      className: String(item.className || '').trim(),
      courseName: String(item.courseName || '').trim(),
      teacherName: teacherName.value,
      examType: toDictValue(String(item.examType || defaultExamTypeValue).trim() || defaultExamTypeValue, examTypeItems),
      score: Number(item.score) || 0,
      examDate: String(item.examDate || item.examTime || '').trim(),
      examTime: String(item.examDate || item.examTime || '').trim(),
      scoreLevel: toDictValue(String(item.scoreLevel || defaultScoreLevelValue).trim() || defaultScoreLevelValue, scoreLevelItems)
    }))
    validateImportRows(importRows, {
      required: ['studentNo', 'studentName', 'className', 'courseName', 'score', 'examDate'],
      validators: {
        score: (v) => {
          const score = Number(v)
          return score >= 0 && score <= 100 ? true : '成绩必须在 0-100 之间'
        },
        examDate: (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v).trim()) ? true : '考试时间格式应为 YYYY-MM-DD')
      }
    })

    const allRows = normalizeRows(listData('grades'))
    const otherTeachersRows = allRows.filter((row) => row.teacherName !== teacherName.value)
    replaceData('grades', [...otherTeachersRows, ...importRows], {
      module: '成绩录入',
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
  exportToExcel(
    filteredData.value.map((item) => ({
      ...item,
      examType: toDictLabel(item.examType, examTypeItems),
      scoreLevel: toDictLabel(item.scoreLevel, scoreLevelItems)
    })),
    excelColumns,
    `成绩录入_${teacherName.value || '教师'}.xlsx`
  )
  addOperationLog({
    module: '成绩录入',
    type: '导出',
    content: `导出本人课程成绩，共 ${filteredData.value.length} 条`
  })
  ElMessage.success('导出成功')
}

function handleDownloadTemplate() {
  downloadTemplate(excelColumns, templateExample, '成绩录入模板.xlsx')
}

loadData()
</script>

<template>
  <el-card class="page-card">
    <h2 class="page-title">成绩录入</h2>
    <el-alert type="info" :closable="false" style="margin-bottom: 12px">
      <template #title>当前教师：{{ teacherName || '未识别' }}，仅可维护本人授课课程成绩。</template>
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
      <el-form-item label="考试类型">
        <el-select v-model="query.examType" clearable style="width: 120px" placeholder="请选择">
          <el-option v-for="item in examTypeItems" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="成绩等级">
        <el-select v-model="query.scoreLevel" clearable style="width: 120px" placeholder="请选择">
          <el-option v-for="item in scoreLevelItems" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button type="success" @click="openAddDialog">新增</el-button>
        <el-button type="warning" @click="triggerImport">导入 Excel</el-button>
        <el-button type="primary" plain @click="handleExport">导出 Excel</el-button>
        <el-button type="info" plain @click="handleDownloadTemplate">下载模板</el-button>
        <input
          ref="importInputRef"
          type="file"
          accept=".xlsx,.xls"
          style="display: none"
          @change="handleImportFileChange"
        />
      </el-form-item>
    </el-form>

    <div class="table-wrapper">
      <el-table :data="pagedData" stripe>
        <el-table-column type="index" label="序号" width="70" />
        <el-table-column prop="studentNo" label="学号" width="110" />
        <el-table-column prop="studentName" label="学生姓名" width="100" />
        <el-table-column prop="className" label="班级" width="130" show-overflow-tooltip />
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
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="info" link @click="openDetail(row)">查看</el-button>
            <el-button type="primary" link @click="openEditDialog(row)">编辑</el-button>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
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

  <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑成绩' : '新增成绩'" width="620px">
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
      <el-form-item label="班级"><el-input v-model="form.className" /></el-form-item>
      <el-form-item label="课程名称">
        <el-select v-model="form.courseName" filterable allow-create default-first-option style="width: 100%" placeholder="请选择课程">
          <el-option v-for="item in courseOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="任课教师"><el-input v-model="form.teacherName" disabled /></el-form-item>
      <el-form-item label="考试类型">
        <el-select v-model="form.examType" style="width: 100%">
          <el-option v-for="item in examTypeItems" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="成绩"><el-input-number v-model="form.score" :min="0" :max="100" /></el-form-item>
      <el-form-item label="考试时间">
        <el-date-picker
          v-model="form.examDate"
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
