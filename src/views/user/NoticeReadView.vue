<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getDictionaryOptions, listData } from '../../services/db'

const router = useRouter()
const tableData = ref([])
const page = reactive({ current: 1, size: 8 })
const noticeTypeOptions = getDictionaryOptions('noticeType')
const query = reactive({
  title: '',
  type: ''
})

function loadData() {
  tableData.value = listData('notices').filter((item) => item.status === '已发布')
}

const filteredData = computed(() =>
  tableData.value.filter(
    (item) =>
      item.title.includes(query.title) &&
      (!query.type || item.type === query.type)
  )
)

const pagedData = computed(() => {
  const start = (page.current - 1) * page.size
  return filteredData.value.slice(start, start + page.size)
})

function getTypeTag(type) {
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

function openDetail(row) {
  router.push(`/notice/detail/${row.id}`)
}

function handleSearch() {
  page.current = 1
}

function handleReset() {
  query.title = ''
  query.type = ''
  handleSearch()
}

loadData()
</script>

<template>
  <el-card class="page-card">
    <h2 class="page-title">公告查看</h2>
    <el-form :model="query" inline class="query-form">
      <el-form-item label="公告标题">
        <el-input v-model="query.title" placeholder="请输入公告标题" clearable style="width: 220px" />
      </el-form-item>
      <el-form-item label="公告类型">
        <el-select v-model="query.type" clearable style="width: 140px">
          <el-option v-for="item in noticeTypeOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <div class="table-wrapper">
      <el-table :data="pagedData" stripe>
        <el-table-column type="index" label="序号" width="70" />
        <el-table-column label="公告标题" min-width="230">
          <template #default="{ row }">
            <el-link type="primary" :underline="false" @click="openDetail(row)">
              {{ row.title }}
            </el-link>
          </template>
        </el-table-column>
        <el-table-column label="类型" width="110">
          <template #default="{ row }">
            <el-tag :type="getTypeTag(row.type)">{{ row.type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="publisher" label="发布人" width="110" />
        <el-table-column prop="publishTime" label="发布时间" width="120" />
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button type="primary" link @click="openDetail(row)">查看详情</el-button>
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
</template>
