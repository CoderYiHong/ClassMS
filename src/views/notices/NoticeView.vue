<script setup>
// 班级公告管理：查询、新增、查看、编辑、删除、分页
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { addData, deleteData, getDictionaryOptions, getUserRole, listData, updateData } from '../../services/db'

const router = useRouter()
const tableData = ref([])
const dialogVisible = ref(false)
const isEdit = ref(false)
const page = reactive({ current: 1, size: 6 })
const noticeTypeOptions = getDictionaryOptions('noticeType')
const isAdmin = computed(() => getUserRole() === 'admin')

const query = reactive({
  title: '',
  type: '',
  publisher: '',
  status: ''
})

const form = reactive({
  id: null,
  title: '',
  type: '教学通知',
  content: '',
  publisher: '',
  publishTime: '',
  status: '已发布'
})

function loadData() {
  tableData.value = listData('notices')
}

const filteredData = computed(() =>
  tableData.value.filter(
    (item) =>
      item.title.includes(query.title) &&
      (!query.type || item.type === query.type) &&
      item.publisher.includes(query.publisher) &&
      (!query.status || item.status === query.status)
  )
)

const pagedData = computed(() => {
  const start = (page.current - 1) * page.size
  return filteredData.value.slice(start, start + page.size)
})

function resetForm() {
  form.id = null
  form.title = ''
  form.type = '教学通知'
  form.content = ''
  form.publisher = ''
  form.publishTime = ''
  form.status = '已发布'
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
  router.push(`/notice/detail/${row.id}`)
}

function submitForm() {
  if (!form.title || !form.type || !form.publisher || !form.publishTime || !form.status || !form.content) {
    ElMessage.warning('请填写完整信息')
    return
  }
  if (isEdit.value) {
    updateData('notices', form.id, { ...form }, {
      module: '班级公告管理',
      type: '编辑',
      content: `编辑公告：${form.title}`
    })
    ElMessage.success('公告更新成功')
  } else {
    addData('notices', { ...form }, {
      module: '班级公告管理',
      type: '新增',
      content: `新增公告：${form.title}`
    })
    ElMessage.success('新增公告成功')
  }
  dialogVisible.value = false
  loadData()
}

function handleSearch() {
  page.current = 1
}

function handleReset() {
  query.title = ''
  query.type = ''
  query.publisher = ''
  query.status = ''
  handleSearch()
}

function handleDelete(row) {
  ElMessageBox.confirm(`确定删除公告“${row.title}”吗？`, '提示', { type: 'warning' }).then(() => {
    deleteData('notices', row.id, {
      module: '班级公告管理',
      type: '删除',
      content: `删除公告：${row.title}`
    })
    ElMessage.success('删除成功')
    loadData()
  })
}

loadData()
</script>

<template>
  <el-card class="page-card">
    <h2 class="page-title">班级公告管理</h2>
    <el-form :model="query" inline class="query-form">
      <el-form-item label="标题">
        <el-input v-model="query.title" placeholder="请输入标题" clearable style="width: 160px" />
      </el-form-item>
      <el-form-item label="类型">
        <el-select v-model="query.type" clearable style="width: 130px">
          <el-option v-for="item in noticeTypeOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="发布人">
        <el-input v-model="query.publisher" placeholder="请输入发布人" clearable style="width: 130px" />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="query.status" clearable style="width: 110px">
          <el-option label="已发布" value="已发布" />
          <el-option label="草稿" value="草稿" />
          <el-option label="下线" value="下线" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button v-if="isAdmin" type="success" @click="openAddDialog">新增</el-button>
      </el-form-item>
    </el-form>

    <div class="table-wrapper">
      <el-table :data="pagedData" stripe>
        <el-table-column type="index" label="序号" width="70" />
        <el-table-column prop="title" label="标题" min-width="170" />
        <el-table-column prop="type" label="类型" width="110" />
        <el-table-column prop="publisher" label="发布人" width="100" />
        <el-table-column prop="publishTime" label="发布时间" width="120" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === '已发布' ? 'success' : row.status === '草稿' ? 'warning' : 'info'" class="status-tag">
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

  <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑公告' : '新增公告'" width="560px">
    <el-form :model="form" label-width="90px">
      <el-form-item label="标题"><el-input v-model="form.title" /></el-form-item>
      <el-form-item label="类型">
        <el-select v-model="form.type" style="width: 100%">
          <el-option v-for="item in noticeTypeOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="内容">
        <el-input v-model="form.content" type="textarea" :rows="4" />
      </el-form-item>
      <el-form-item label="发布人"><el-input v-model="form.publisher" /></el-form-item>
      <el-form-item label="发布时间">
        <el-date-picker
          v-model="form.publishTime"
          type="date"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          placeholder="请选择发布时间"
        />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="form.status" style="width: 100%">
          <el-option label="已发布" value="已发布" />
          <el-option label="草稿" value="草稿" />
          <el-option label="下线" value="下线" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="submitForm">确定</el-button>
    </template>
  </el-dialog>
</template>
