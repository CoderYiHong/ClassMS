<script setup>
import { computed, reactive, ref } from 'vue'
import { listData } from '../../services/db'

const tableData = ref([])
const detailVisible = ref(false)
const detail = ref({})
const page = reactive({ current: 1, size: 8 })

const query = reactive({
  courseCode: '',
  courseName: '',
  teacherName: '',
  className: ''
})

function loadData() {
  tableData.value = listData('courses')
}

const filteredData = computed(() =>
  tableData.value.filter(
    (item) =>
      item.courseCode.includes(query.courseCode) &&
      item.courseName.includes(query.courseName) &&
      item.teacherName.includes(query.teacherName) &&
      String(item.className || '').includes(query.className)
  )
)

const pagedData = computed(() => {
  const start = (page.current - 1) * page.size
  return filteredData.value.slice(start, start + page.size)
})

function openDetail(row) {
  detail.value = row
  detailVisible.value = true
}

function handleSearch() {
  page.current = 1
}

function handleReset() {
  query.courseCode = ''
  query.courseName = ''
  query.teacherName = ''
  query.className = ''
  handleSearch()
}

loadData()
</script>

<template>
  <el-card class="page-card">
    <h2 class="page-title">课程查看</h2>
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
        <el-input v-model="query.className" placeholder="请输入班级" clearable style="width: 160px" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <div class="table-wrapper">
      <el-table :data="pagedData" stripe>
        <el-table-column type="index" label="序号" width="70" />
        <el-table-column prop="courseCode" label="课程编号" width="120" />
        <el-table-column prop="courseName" label="课程名称" min-width="150" />
        <el-table-column prop="teacherName" label="授课教师" width="120" />
        <el-table-column prop="className" label="班级" width="130" show-overflow-tooltip />
        <el-table-column prop="credit" label="学分" width="80" />
        <el-table-column prop="period" label="课时" width="80" />
        <el-table-column prop="courseType" label="课程类型" width="120" />
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="openDetail(row)">查看</el-button>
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

  <el-dialog v-model="detailVisible" title="课程详情" width="520px">
    <el-descriptions :column="2" border>
      <el-descriptions-item label="课程编号">{{ detail.courseCode }}</el-descriptions-item>
      <el-descriptions-item label="课程名称">{{ detail.courseName }}</el-descriptions-item>
      <el-descriptions-item label="授课教师">{{ detail.teacherName }}</el-descriptions-item>
      <el-descriptions-item label="班级">{{ detail.className || '-' }}</el-descriptions-item>
      <el-descriptions-item label="学分">{{ detail.credit }}</el-descriptions-item>
      <el-descriptions-item label="课时">{{ detail.period }}</el-descriptions-item>
      <el-descriptions-item label="课程类型">{{ detail.courseType }}</el-descriptions-item>
    </el-descriptions>
  </el-dialog>
</template>
