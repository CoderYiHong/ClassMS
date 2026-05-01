<script setup>
// 课程管理：查询、新增、查看、编辑、删除、分页
import { computed, reactive, ref } from 'vue'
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

const tableData = ref([])
const dialogVisible = ref(false)
const detailVisible = ref(false)
const isEdit = ref(false)
const detail = ref({})
const page = reactive({ current: 1, size: 6 })
const importInputRef = ref(null)
const isAdmin = computed(() => getUserRole() === 'admin')
const courseTypeItems = getDictionaryItems('course_type')
const defaultCourseTypeValue = courseTypeItems[0]?.value || ''
const classOptions = ref([])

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

const excelColumns = [
  { header: '课程编号', field: 'courseCode' },
  { header: '课程名称', field: 'courseName' },
  { header: '授课教师', field: 'teacherName' },
  { header: '班级', field: 'className' },
  { header: '学分', field: 'credit' },
  { header: '课时', field: 'period' },
  { header: '课程类型', field: 'courseType' }
]
const excelHeaderMap = {
  课程编号: 'courseCode',
  课程名称: 'courseName',
  授课教师: 'teacherName',
  班级: 'className',
  学分: 'credit',
  课时: 'period',
  课程类型: 'courseType'
}
const templateExample = {
  courseCode: 'C999',
  courseName: '示例课程',
  teacherName: '示例教师',
  className: '全部班级',
  credit: 2,
  period: 32,
  courseType: defaultCourseTypeValue || 'elective'
}

const query = reactive({
  courseCode: '',
  courseName: '',
  teacherName: '',
  className: '',
  courseType: ''
})

const form = reactive({
  id: null,
  courseCode: '',
  courseName: '',
  teacherName: '',
  className: '全部班级',
  credit: 2,
  period: 32,
  courseType: defaultCourseTypeValue
})

function loadData() {
  const classes = listData('classes')
  const classNamesFromClasses = classes.map((item) => String(item.className || '').trim()).filter(Boolean)
  const classNamesFromCourses = listData('courses').map((item) => String(item.className || '').trim()).filter(Boolean)
  classOptions.value = Array.from(new Set(['全部班级', '公共课程', ...classNamesFromClasses, ...classNamesFromCourses]))
  tableData.value = listData('courses').map((item) => ({
    ...item,
    className: String(item.className || '').trim() || '全部班级',
    courseType: toDictValue(item.courseType, courseTypeItems)
  }))
}

const filteredData = computed(() =>
  tableData.value.filter(
    (item) =>
      item.courseCode.includes(query.courseCode) &&
      item.courseName.includes(query.courseName) &&
      item.teacherName.includes(query.teacherName) &&
      (!query.className || item.className === query.className) &&
      (!query.courseType || item.courseType === query.courseType)
  )
)

const pagedData = computed(() => {
  const start = (page.current - 1) * page.size
  return filteredData.value.slice(start, start + page.size)
})

function resetForm() {
  form.id = null
  form.courseCode = ''
  form.courseName = ''
  form.teacherName = ''
  form.className = '全部班级'
  form.credit = 2
  form.period = 32
  form.courseType = defaultCourseTypeValue
}

function openAddDialog() {
  isEdit.value = false
  resetForm()
  dialogVisible.value = true
}

function openEditDialog(row) {
  isEdit.value = true
  Object.assign(form, row)
  dialogVisible.value = true
}

function openDetail(row) {
  detail.value = row
  detailVisible.value = true
}

function submitForm() {
  if (!form.courseCode || !form.courseName || !form.teacherName) {
    ElMessage.warning('请填写完整信息')
    return
  }
  if (isEdit.value) {
    const payload = { ...form, courseType: toDictValue(form.courseType, courseTypeItems) }
    updateData('courses', form.id, payload, {
      module: '课程管理',
      type: '编辑',
      content: `编辑课程：${form.courseName}（${form.courseCode}）`
    })
    ElMessage.success('课程信息更新成功')
  } else {
    const payload = { ...form, courseType: toDictValue(form.courseType, courseTypeItems) }
    addData('courses', payload, {
      module: '课程管理',
      type: '新增',
      content: `新增课程：${form.courseName}（${form.courseCode}）`
    })
    ElMessage.success('新增课程成功')
  }
  dialogVisible.value = false
  loadData()
}

function handleSearch() {
  page.current = 1
}

function handleReset() {
  query.courseCode = ''
  query.courseName = ''
  query.teacherName = ''
  query.className = ''
  query.courseType = ''
  handleSearch()
}

function handleDelete(row) {
  ElMessageBox.confirm(`确定删除课程“${row.courseName}”吗？`, '提示', { type: 'warning' }).then(() => {
    deleteData('courses', row.id, {
      module: '课程管理',
      type: '删除',
      content: `删除课程：${row.courseName}（${row.courseCode}）`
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
      courseCode: String(item.courseCode || '').trim(),
      courseName: String(item.courseName || '').trim(),
      teacherName: String(item.teacherName || '').trim(),
      className: String(item.className || '').trim() || '全部班级',
      credit: Number(item.credit) || 0,
      period: Number(item.period) || 0,
      courseType: toDictValue(String(item.courseType || defaultCourseTypeValue).trim() || defaultCourseTypeValue, courseTypeItems)
    }))
    validateImportRows(importRows, {
      required: ['courseCode', 'courseName', 'teacherName', 'className', 'credit', 'period'],
      validators: {
        credit: (v) => (Number(v) > 0 ? true : '学分必须大于 0'),
        period: (v) => (Number(v) > 0 ? true : '课时必须大于 0')
      }
    })
    replaceData('courses', importRows, {
      module: '课程管理',
      type: '导入',
      content: `导入课程数据，共 ${importRows.length} 条`
    })
    loadData()
    ElMessage.success('导入成功')
  } catch (error) {
    ElMessage.error(error.message || '导入失败')
  }
}

function handleExport() {
  exportToExcel(tableData.value, excelColumns, '课程信息.xlsx')
  addOperationLog({
    module: '课程管理',
    type: '导出',
    content: `导出课程数据，共 ${tableData.value.length} 条`
  })
  ElMessage.success('导出成功')
}

function handleDownloadTemplate() {
  downloadTemplate(excelColumns, templateExample, '课程导入模板.xlsx')
}

loadData()
</script>

<template>
  <el-card class="page-card">
    <h2 class="page-title">课程管理</h2>
    <el-form :model="query" inline class="query-form">
      <el-form-item label="课程编号">
        <el-input v-model="query.courseCode" placeholder="请输入课程编号" clearable style="width: 160px" />
      </el-form-item>
      <el-form-item label="课程名称">
        <el-input v-model="query.courseName" placeholder="请输入课程名称" clearable style="width: 160px" />
      </el-form-item>
      <el-form-item label="授课教师">
        <el-input v-model="query.teacherName" placeholder="请输入授课教师" clearable style="width: 160px" />
      </el-form-item>
      <el-form-item label="班级">
        <el-select v-model="query.className" clearable style="width: 140px" placeholder="全部班级">
          <el-option label="全部班级" value="" />
          <el-option v-for="item in classOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="课程类型">
        <el-select v-model="query.courseType" clearable style="width: 130px">
          <el-option v-for="item in courseTypeItems" :key="item.value" :label="item.label" :value="item.value" />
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

    <div class="table-wrapper">
      <el-table :data="pagedData" stripe>
        <el-table-column type="index" label="序号" width="70" />
        <el-table-column prop="courseCode" label="课程编号" width="110" />
        <el-table-column prop="courseName" label="课程名称" min-width="150" />
        <el-table-column prop="teacherName" label="授课教师" width="100" />
        <el-table-column prop="className" label="班级" width="130" show-overflow-tooltip />
        <el-table-column prop="credit" label="学分" width="70" />
        <el-table-column prop="period" label="课时" width="70" />
        <el-table-column label="课程类型" width="110">
          <template #default="{ row }">{{ toDictLabel(row.courseType, courseTypeItems) }}</template>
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

  <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑课程' : '新增课程'" width="560px">
    <el-form :model="form" label-width="90px">
      <el-form-item label="课程编号"><el-input v-model="form.courseCode" /></el-form-item>
      <el-form-item label="课程名称"><el-input v-model="form.courseName" /></el-form-item>
      <el-form-item label="授课教师"><el-input v-model="form.teacherName" /></el-form-item>
      <el-form-item label="班级">
        <el-select v-model="form.className" filterable allow-create default-first-option style="width: 100%">
          <el-option v-for="item in classOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="学分"><el-input-number v-model="form.credit" :min="1" :max="6" /></el-form-item>
      <el-form-item label="课时"><el-input-number v-model="form.period" :min="16" :max="120" /></el-form-item>
      <el-form-item label="课程类型">
        <el-select v-model="form.courseType" style="width: 100%">
          <el-option v-for="item in courseTypeItems" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="submitForm">确定</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="detailVisible" title="课程详情" width="520px">
    <el-descriptions :column="2" border>
      <el-descriptions-item label="课程编号">{{ detail.courseCode }}</el-descriptions-item>
      <el-descriptions-item label="课程名称">{{ detail.courseName }}</el-descriptions-item>
      <el-descriptions-item label="授课教师">{{ detail.teacherName }}</el-descriptions-item>
      <el-descriptions-item label="班级">{{ detail.className || '全部班级' }}</el-descriptions-item>
      <el-descriptions-item label="学分">{{ detail.credit }}</el-descriptions-item>
      <el-descriptions-item label="课时">{{ detail.period }}</el-descriptions-item>
      <el-descriptions-item label="课程类型">{{ toDictLabel(detail.courseType, courseTypeItems) }}</el-descriptions-item>
    </el-descriptions>
  </el-dialog>
</template>
