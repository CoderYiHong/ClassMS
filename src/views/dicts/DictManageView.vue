<script setup>
// 字典管理：支持字典项查询、新增、编辑、删除、启用禁用
import { computed, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  addDictionaryItem,
  addOperationLog,
  deleteDictionaryItem,
  listDictionaryItems,
  updateDictionaryItem
} from '../../services/db'

const tableData = ref([])
const dialogVisible = ref(false)
const isEdit = ref(false)
const page = reactive({ current: 1, size: 8 })
const query = reactive({
  dictType: '',
  dictName: '',
  status: ''
})
const form = reactive({
  id: null,
  dictType: '',
  dictName: '',
  label: '',
  value: '',
  sort: 1,
  status: '启用',
  remark: ''
})

function loadData() {
  tableData.value = listDictionaryItems({
    dictType: query.dictType,
    dictName: query.dictName,
    status: query.status
  })
}

const filteredData = computed(() => tableData.value)
const pagedData = computed(() => {
  const start = (page.current - 1) * page.size
  return filteredData.value.slice(start, start + page.size)
})

function handleSearch() {
  page.current = 1
  loadData()
}

function handleReset() {
  query.dictType = ''
  query.dictName = ''
  query.status = ''
  handleSearch()
}

function resetForm() {
  form.id = null
  form.dictType = ''
  form.dictName = ''
  form.label = ''
  form.value = ''
  form.sort = 1
  form.status = '启用'
  form.remark = ''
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

function submitForm() {
  if (!form.dictType || !form.dictName || !form.label || !form.value) {
    ElMessage.warning('请填写完整信息')
    return
  }
  if (isEdit.value) {
    const result = updateDictionaryItem(form.id, { ...form })
    if (!result.success) {
      ElMessage.error(result.message)
      return
    }
    addOperationLog({
      module: '字典管理',
      type: '编辑',
      content: `编辑字典项：${form.dictType}-${form.label}`
    })
    ElMessage.success('字典项更新成功')
  } else {
    const result = addDictionaryItem({ ...form })
    if (!result.success) {
      ElMessage.error(result.message)
      return
    }
    addOperationLog({
      module: '字典管理',
      type: '新增',
      content: `新增字典项：${form.dictType}-${form.label}`
    })
    ElMessage.success('新增字典项成功')
  }
  dialogVisible.value = false
  loadData()
}

function handleDelete(row) {
  ElMessageBox.confirm(`确定删除字典项“${row.label}”吗？`, '提示', { type: 'warning' }).then(() => {
    const result = deleteDictionaryItem(row.id)
    if (!result.success) {
      ElMessage.error(result.message)
      return
    }
    addOperationLog({
      module: '字典管理',
      type: '删除',
      content: `删除字典项：${row.dictType}-${row.label}`
    })
    ElMessage.success('删除成功')
    loadData()
  })
}

function handleToggleStatus(row) {
  const nextStatus = row.status === '启用' ? '禁用' : '启用'
  const result = updateDictionaryItem(row.id, { status: nextStatus })
  if (!result.success) {
    ElMessage.error(result.message)
    row.status = row.status === '启用' ? '禁用' : '启用'
    return
  }
  addOperationLog({
    module: '字典管理',
    type: '编辑',
    content: `切换字典状态：${row.dictType}-${row.label} => ${nextStatus}`
  })
  ElMessage.success('状态更新成功')
  loadData()
}

loadData()
</script>

<template>
  <el-card class="page-card">
    <h2 class="page-title">字典管理</h2>
    <el-form :model="query" inline class="query-form">
      <el-form-item label="字典类型">
        <el-input v-model="query.dictType" placeholder="请输入字典类型" clearable style="width: 170px" />
      </el-form-item>
      <el-form-item label="字典名称">
        <el-input v-model="query.dictName" placeholder="请输入字典名称" clearable style="width: 160px" />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="query.status" placeholder="请选择状态" clearable style="width: 120px">
          <el-option label="启用" value="启用" />
          <el-option label="禁用" value="禁用" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button type="success" @click="openAddDialog">新增</el-button>
      </el-form-item>
    </el-form>

    <div class="table-wrapper">
      <el-table :data="pagedData" stripe>
        <el-table-column type="index" label="序号" width="70" />
        <el-table-column prop="dictType" label="字典类型" width="140" />
        <el-table-column prop="dictName" label="字典名称" width="120" />
        <el-table-column prop="label" label="字典标签" width="120" />
        <el-table-column prop="value" label="字典值" width="130" />
        <el-table-column prop="sort" label="排序" width="80" />
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-switch
              v-model="row.status"
              active-value="启用"
              inactive-value="禁用"
              inline-prompt
              active-text="启用"
              inactive-text="禁用"
              @change="handleToggleStatus(row)"
            />
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="160" show-overflow-tooltip />
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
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

  <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑字典项' : '新增字典项'" width="600px">
    <el-form :model="form" label-width="90px">
      <el-form-item label="字典类型"><el-input v-model="form.dictType" placeholder="例如：gender" /></el-form-item>
      <el-form-item label="字典名称"><el-input v-model="form.dictName" placeholder="例如：性别" /></el-form-item>
      <el-form-item label="字典标签"><el-input v-model="form.label" placeholder="例如：男" /></el-form-item>
      <el-form-item label="字典值"><el-input v-model="form.value" placeholder="例如：male" /></el-form-item>
      <el-form-item label="排序"><el-input-number v-model="form.sort" :min="1" /></el-form-item>
      <el-form-item label="状态">
        <el-select v-model="form.status" placeholder="请选择状态" style="width: 100%">
          <el-option label="启用" value="启用" />
          <el-option label="禁用" value="禁用" />
        </el-select>
      </el-form-item>
      <el-form-item label="备注"><el-input v-model="form.remark" type="textarea" :rows="3" /></el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="submitForm">确定</el-button>
    </template>
  </el-dialog>
</template>
