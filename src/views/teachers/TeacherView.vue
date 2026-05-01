<script setup>
// 任课教师管理：查询、新增、查看、编辑、删除、分页
import { computed, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  addData,
  addOperationLog,
  deleteData,
  getDictionaryOptions,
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
const genderOptions = getDictionaryOptions('gender')

const excelColumns = [
  { header: '工号', field: 'teacherNo' },
  { header: '姓名', field: 'name' },
  { header: '性别', field: 'gender' },
  { header: '院系', field: 'department' },
  { header: '职称', field: 'title' },
  { header: '手机号', field: 'phone' },
  { header: '状态', field: 'status' }
]
const excelHeaderMap = {
  工号: 'teacherNo',
  姓名: 'name',
  性别: 'gender',
  院系: 'department',
  职称: 'title',
  手机号: 'phone',
  状态: 'status'
}
const templateExample = {
  teacherNo: 'T999',
  name: '示例教师',
  gender: '女',
  department: '计算机学院',
  title: '讲师',
  phone: '13900001111',
  status: '在岗'
}

const query = reactive({
  name: '',
  teacherNo: '',
  department: '',
  status: ''
})

const form = reactive({
  id: null,
  teacherNo: '',
  name: '',
  gender: '男',
  department: '',
  title: '',
  phone: '',
  status: '在岗'
})

function loadData() {
  tableData.value = listData('teachers')
}

const filteredData = computed(() =>
  tableData.value.filter(
    (item) =>
      item.name.includes(query.name) &&
      item.teacherNo.includes(query.teacherNo) &&
      item.department.includes(query.department) &&
      (!query.status || item.status === query.status)
  )
)

const pagedData = computed(() => {
  const start = (page.current - 1) * page.size
  return filteredData.value.slice(start, start + page.size)
})

function resetForm() {
  form.id = null
  form.teacherNo = ''
  form.name = ''
  form.gender = '男'
  form.department = ''
  form.title = ''
  form.phone = ''
  form.status = '在岗'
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
  if (!form.teacherNo || !form.name || !form.department || !form.phone) {
    ElMessage.warning('请填写完整信息')
    return
  }
  if (isEdit.value) {
    updateData('teachers', form.id, { ...form }, {
      module: '任课教师管理',
      type: '编辑',
      content: `编辑教师：${form.name}（${form.teacherNo}）`
    })
    ElMessage.success('教师信息更新成功')
  } else {
    addData('teachers', { ...form }, {
      module: '任课教师管理',
      type: '新增',
      content: `新增教师：${form.name}（${form.teacherNo}）`
    })
    ElMessage.success('新增教师成功')
  }
  dialogVisible.value = false
  loadData()
}

function handleSearch() {
  page.current = 1
}

function handleReset() {
  query.name = ''
  query.teacherNo = ''
  query.department = ''
  query.status = ''
  handleSearch()
}

function handleDelete(row) {
  ElMessageBox.confirm(`确定删除教师“${row.name}”吗？`, '提示', { type: 'warning' }).then(() => {
    deleteData('teachers', row.id, {
      module: '任课教师管理',
      type: '删除',
      content: `删除教师：${row.name}（${row.teacherNo}）`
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
      teacherNo: String(item.teacherNo || '').trim(),
      name: String(item.name || '').trim(),
      gender: String(item.gender || '男').trim() || '男',
      department: String(item.department || '').trim(),
      title: String(item.title || '').trim(),
      phone: String(item.phone || '').trim(),
      status: String(item.status || '在岗').trim() || '在岗'
    }))
    validateImportRows(importRows, {
      required: ['teacherNo', 'name', 'department', 'phone'],
      validators: {
        phone: (v) => (/^1\d{10}$/.test(String(v).trim()) ? true : '手机号格式不正确')
      }
    })
    replaceData('teachers', importRows, {
      module: '任课教师管理',
      type: '导入',
      content: `导入教师数据，共 ${importRows.length} 条`
    })
    loadData()
    ElMessage.success('导入成功')
  } catch (error) {
    ElMessage.error(error.message || '导入失败')
  }
}

function handleExport() {
  exportToExcel(tableData.value, excelColumns, '教师信息.xlsx')
  addOperationLog({
    module: '任课教师管理',
    type: '导出',
    content: `导出教师数据，共 ${tableData.value.length} 条`
  })
  ElMessage.success('导出成功')
}

function handleDownloadTemplate() {
  downloadTemplate(excelColumns, templateExample, '教师导入模板.xlsx')
}

loadData()
</script>

<template>
  <el-card class="page-card">
    <h2 class="page-title">任课教师管理</h2>
    <el-form :model="query" inline class="query-form">
      <el-form-item label="姓名">
        <el-input v-model="query.name" placeholder="请输入姓名" clearable style="width: 140px" />
      </el-form-item>
      <el-form-item label="工号">
        <el-input v-model="query.teacherNo" placeholder="请输入工号" clearable style="width: 140px" />
      </el-form-item>
      <el-form-item label="院系">
        <el-input v-model="query.department" placeholder="请输入院系" clearable style="width: 160px" />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="query.status" clearable style="width: 110px">
          <el-option label="在岗" value="在岗" />
          <el-option label="外聘" value="外聘" />
          <el-option label="离岗" value="离岗" />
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
        <el-table-column prop="teacherNo" label="工号" width="100" />
        <el-table-column prop="name" label="姓名" width="90" />
        <el-table-column prop="gender" label="性别" width="70" />
        <el-table-column prop="department" label="院系" />
        <el-table-column prop="title" label="职称" width="100" />
        <el-table-column prop="phone" label="手机号" width="130" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === '在岗' ? 'success' : row.status === '外聘' ? 'warning' : 'info'" class="status-tag">
              {{ row.status }}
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

  <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑教师' : '新增教师'" width="560px">
    <el-form :model="form" label-width="90px">
      <el-form-item label="工号"><el-input v-model="form.teacherNo" /></el-form-item>
      <el-form-item label="姓名"><el-input v-model="form.name" /></el-form-item>
      <el-form-item label="性别">
        <el-select v-model="form.gender" style="width: 100%">
          <el-option v-for="item in genderOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="院系"><el-input v-model="form.department" /></el-form-item>
      <el-form-item label="职称"><el-input v-model="form.title" /></el-form-item>
      <el-form-item label="手机号"><el-input v-model="form.phone" /></el-form-item>
      <el-form-item label="状态">
        <el-select v-model="form.status" style="width: 100%">
          <el-option label="在岗" value="在岗" />
          <el-option label="外聘" value="外聘" />
          <el-option label="离岗" value="离岗" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="submitForm">确定</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="detailVisible" title="教师详情" width="520px">
    <el-descriptions :column="2" border>
      <el-descriptions-item label="工号">{{ detail.teacherNo }}</el-descriptions-item>
      <el-descriptions-item label="姓名">{{ detail.name }}</el-descriptions-item>
      <el-descriptions-item label="性别">{{ detail.gender }}</el-descriptions-item>
      <el-descriptions-item label="院系">{{ detail.department }}</el-descriptions-item>
      <el-descriptions-item label="职称">{{ detail.title }}</el-descriptions-item>
      <el-descriptions-item label="手机号">{{ detail.phone }}</el-descriptions-item>
      <el-descriptions-item label="状态">{{ detail.status }}</el-descriptions-item>
    </el-descriptions>
  </el-dialog>
</template>
