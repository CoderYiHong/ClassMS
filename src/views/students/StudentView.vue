<script setup>
// 学生管理：查询、新增、查看、编辑、删除、分页（通过后端接口持久化）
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
const importInputRef = ref(null)
const isAdmin = computed(() => getUserRole() === 'admin')
const genderItems = getDictionaryItems('gender')
const studentStatusItems = getDictionaryItems('student_status')
const defaultGenderValue = genderItems[0]?.value || ''
const defaultStatusValue = studentStatusItems[0]?.value || ''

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
  { header: '学号', field: 'studentNo' },
  { header: '姓名', field: 'name' },
  { header: '性别', field: 'gender' },
  { header: '专业', field: 'major' },
  { header: '班级', field: 'className' },
  { header: '手机号', field: 'phone' },
  { header: '入学时间', field: 'enrollTime' },
  { header: '状态', field: 'status' }
]
const excelHeaderMap = {
  学号: 'studentNo',
  姓名: 'name',
  性别: 'gender',
  专业: 'major',
  班级: 'className',
  手机号: 'phone',
  入学时间: 'enrollTime',
  状态: 'status'
}
const templateExample = {
  studentNo: '2023999',
  name: '示例学生',
  gender: '男',
  major: '软件技术',
  className: '软件技术一班',
  phone: '13800001111',
  enrollTime: '2026-09-01',
  status: '在读'
}

const query = reactive({
  name: '',
  studentNo: '',
  className: '',
  status: ''
})

const form = reactive({
  id: null,
  studentNo: '',
  name: '',
  gender: defaultGenderValue,
  major: '',
  className: '',
  phone: '',
  enrollTime: '',
  status: defaultStatusValue
})
const detail = ref({})
const page = reactive({ current: 1, size: 6 })
const classOptions = ref([])

function loadData() {
  const students = listData('students')
  const classes = listData('classes')
  const classNamesFromStudents = students.map((item) => String(item.className || '').trim()).filter(Boolean)
  const classNamesFromClasses = classes.map((item) => String(item.className || '').trim()).filter(Boolean)
  classOptions.value = Array.from(new Set([...classNamesFromClasses, ...classNamesFromStudents]))
  tableData.value = students.map((item) => ({
    ...item,
    gender: toDictValue(item.gender, genderItems),
    status: toDictValue(item.status, studentStatusItems)
  }))
}

const filteredData = computed(() =>
  tableData.value.filter(
    (item) =>
      item.name.includes(query.name) &&
      item.studentNo.includes(query.studentNo) &&
      item.className.includes(query.className) &&
      (!query.status || item.status === query.status)
  )
)

const pagedData = computed(() => {
  const start = (page.current - 1) * page.size
  return filteredData.value.slice(start, start + page.size)
})

function resetForm() {
  form.id = null
  form.studentNo = ''
  form.name = ''
  form.gender = defaultGenderValue
  form.major = ''
  form.className = ''
  form.phone = ''
  form.enrollTime = ''
  form.status = defaultStatusValue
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
  if (!form.studentNo || !form.name || !form.major || !form.className || !form.phone || !form.enrollTime) {
    ElMessage.warning('请填写完整信息')
    return
  }

  if (isEdit.value) {
    const payload = { ...form, gender: toDictValue(form.gender, genderItems), status: toDictValue(form.status, studentStatusItems) }
    updateData('students', form.id, payload, {
      module: '学生管理',
      type: '编辑',
      content: `编辑学生：${form.name}（${form.studentNo}）`
    })
    ElMessage.success('学生信息更新成功')
  } else {
    const payload = { ...form, gender: toDictValue(form.gender, genderItems), status: toDictValue(form.status, studentStatusItems) }
    addData('students', payload, {
      module: '学生管理',
      type: '新增',
      content: `新增学生：${form.name}（${form.studentNo}）`
    })
    ElMessage.success('新增学生成功')
  }

  dialogVisible.value = false
  loadData()
}

function handleSearch() {
  page.current = 1
}

function handleReset() {
  query.name = ''
  query.studentNo = ''
  query.className = ''
  query.status = ''
  handleSearch()
}

function handleDelete(row) {
  ElMessageBox.confirm(`确定删除学生“${row.name}”吗？`, '提示', { type: 'warning' }).then(() => {
    deleteData('students', row.id, {
      module: '学生管理',
      type: '删除',
      content: `删除学生：${row.name}（${row.studentNo}）`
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
      name: String(item.name || '').trim(),
      gender: toDictValue(String(item.gender || defaultGenderValue).trim() || defaultGenderValue, genderItems),
      major: String(item.major || '').trim(),
      className: String(item.className || '').trim(),
      phone: String(item.phone || '').trim(),
      enrollTime: String(item.enrollTime || '').trim(),
      status: toDictValue(String(item.status || defaultStatusValue).trim() || defaultStatusValue, studentStatusItems)
    }))
    validateImportRows(importRows, {
      required: ['studentNo', 'name', 'major', 'className', 'phone', 'enrollTime'],
      validators: {
        phone: (v) => (/^1\d{10}$/.test(String(v).trim()) ? true : '手机号格式不正确'),
        enrollTime: (v) =>
          (/^\d{4}-\d{2}-\d{2}$/.test(String(v).trim()) ? true : '入学时间格式应为 YYYY-MM-DD')
      }
    })
    replaceData('students', importRows, {
      module: '学生管理',
      type: '导入',
      content: `导入学生数据，共 ${importRows.length} 条`
    })
    loadData()
    ElMessage.success('导入成功')
  } catch (error) {
    ElMessage.error(error.message || '导入失败')
  }
}

function handleExport() {
  exportToExcel(tableData.value, excelColumns, '学生信息.xlsx')
  addOperationLog({
    module: '学生管理',
    type: '导出',
    content: `导出学生数据，共 ${tableData.value.length} 条`
  })
  ElMessage.success('导出成功')
}

function handleDownloadTemplate() {
  downloadTemplate(excelColumns, templateExample, '学生导入模板.xlsx')
}

loadData()
</script>

<template>
  <el-card class="page-card">
    <h2 class="page-title">学生管理</h2>
    <el-form :model="query" inline class="query-form">
      <el-form-item label="姓名">
        <el-input v-model="query.name" placeholder="请输入姓名" clearable style="width: 160px" />
      </el-form-item>
      <el-form-item label="学号">
        <el-input v-model="query.studentNo" placeholder="请输入学号" clearable style="width: 160px" />
      </el-form-item>
      <el-form-item label="班级">
        <el-select v-model="query.className" placeholder="全部班级" clearable style="width: 160px">
          <el-option label="全部班级" value="" />
          <el-option v-for="item in classOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="query.status" placeholder="请选择状态" clearable style="width: 120px">
          <el-option v-for="item in studentStatusItems" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item class="query-action-group">
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
      <el-form-item v-if="isAdmin" class="query-op-group">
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
        <el-table-column prop="studentNo" label="学号" />
        <el-table-column prop="name" label="姓名" />
        <el-table-column label="性别" width="70">
          <template #default="{ row }">{{ toDictLabel(row.gender, genderItems) }}</template>
        </el-table-column>
        <el-table-column prop="major" label="专业" min-width="120" />
        <el-table-column prop="className" label="班级" min-width="140" show-overflow-tooltip />
        <el-table-column prop="phone" label="手机号" width="130" />
        <el-table-column prop="enrollTime" label="入学时间" width="120" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="toDictLabel(row.status, studentStatusItems) === '在读' ? 'success' : toDictLabel(row.status, studentStatusItems) === '休学' ? 'warning' : 'info'" class="status-tag">
              {{ toDictLabel(row.status, studentStatusItems) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-space :size="12">
              <el-button type="info" link @click="openDetail(row)">查看</el-button>
              <el-button v-if="isAdmin" type="primary" link @click="openEditDialog(row)">编辑</el-button>
              <el-button v-if="isAdmin" type="danger" link @click="handleDelete(row)">删除</el-button>
            </el-space>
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

  <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑学生' : '新增学生'" width="560px">
    <el-form :model="form" label-width="90px">
      <el-form-item label="学号"><el-input v-model="form.studentNo" /></el-form-item>
      <el-form-item label="姓名"><el-input v-model="form.name" /></el-form-item>
      <el-form-item label="性别">
        <el-select v-model="form.gender" style="width: 100%">
          <el-option v-for="item in genderItems" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="专业"><el-input v-model="form.major" /></el-form-item>
      <el-form-item label="班级">
        <el-select v-model="form.className" filterable allow-create default-first-option style="width: 100%" placeholder="请选择班级">
          <el-option v-for="item in classOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="手机号"><el-input v-model="form.phone" /></el-form-item>
      <el-form-item label="入学时间">
        <el-date-picker
          v-model="form.enrollTime"
          type="date"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="form.status" style="width: 100%">
          <el-option v-for="item in studentStatusItems" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="submitForm">确定</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="detailVisible" title="学生详情" width="520px">
    <el-descriptions :column="2" border>
      <el-descriptions-item label="学号">{{ detail.studentNo }}</el-descriptions-item>
      <el-descriptions-item label="姓名">{{ detail.name }}</el-descriptions-item>
      <el-descriptions-item label="性别">{{ toDictLabel(detail.gender, genderItems) }}</el-descriptions-item>
      <el-descriptions-item label="专业">{{ detail.major || '-' }}</el-descriptions-item>
      <el-descriptions-item label="班级">{{ detail.className }}</el-descriptions-item>
      <el-descriptions-item label="手机号">{{ detail.phone }}</el-descriptions-item>
      <el-descriptions-item label="入学时间">{{ detail.enrollTime }}</el-descriptions-item>
      <el-descriptions-item label="状态">{{ toDictLabel(detail.status, studentStatusItems) }}</el-descriptions-item>
    </el-descriptions>
  </el-dialog>
</template>

<style scoped>
.query-form {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 0;
}

.query-action-group :deep(.el-form-item__content),
.query-op-group :deep(.el-form-item__content) {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.query-op-group {
  margin-left: auto;
}

@media (max-width: 1280px) {
  .query-op-group {
    margin-left: 0;
    width: 100%;
  }
}
</style>
