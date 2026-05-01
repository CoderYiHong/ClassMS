<script setup>
import { computed, reactive, ref } from 'vue'
import { getCurrentUser, getDictionaryItems, listData } from '../../services/db'

const page = reactive({ current: 1, size: 8 })
const query = reactive({ courseName: '', scoreLevel: '', examTime: '' })
const user = ref(getCurrentUser())
const allGrades = ref([])
const detailVisible = ref(false)
const detail = ref({})
const examTypeItems = getDictionaryItems('exam_type')
const scoreLevelItems = getDictionaryItems('score_level')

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

function loadData() {
  const grades = listData('grades')
  const current = getCurrentUser()
  user.value = current
  if (!current?.studentNo) {
    allGrades.value = []
    return
  }
  allGrades.value = grades
    .filter((item) => item.studentNo === current.studentNo)
    .map((item) => ({
      ...item,
      examType: toDictValue(item.examType || '期末考试', examTypeItems),
      scoreLevel: toDictValue(item.scoreLevel || item.gradeStatus || '及格', scoreLevelItems),
      examTime: item.examDate || item.examTime || '',
      examDate: item.examDate || item.examTime || ''
    }))
}

const filteredData = computed(() =>
  allGrades.value.filter(
    (item) =>
      item.courseName.includes(query.courseName) &&
      (!query.scoreLevel || item.scoreLevel === query.scoreLevel) &&
      (!query.examTime || (item.examDate || item.examTime) === query.examTime)
  )
)

const pagedData = computed(() => {
  const start = (page.current - 1) * page.size
  return filteredData.value.slice(start, start + page.size)
})

const stats = computed(() => {
  const rows = filteredData.value
  if (!rows.length) {
    return { courseCount: 0, avg: 0, max: 0, min: 0, passRate: 0 }
  }
  const scores = rows.map((item) => Number(item.score) || 0)
  const total = scores.reduce((sum, item) => sum + item, 0)
  const passCount = scores.filter((item) => item >= 60).length
  return {
    courseCount: rows.length,
    avg: Number((total / rows.length).toFixed(2)),
    max: Math.max(...scores),
    min: Math.min(...scores),
    passRate: Number(((passCount / rows.length) * 100).toFixed(2))
  }
})

function handleSearch() {
  page.current = 1
}

function handleReset() {
  query.courseName = ''
  query.scoreLevel = ''
  query.examTime = ''
  handleSearch()
}

function getStatusTagType(status) {
  const label = toDictLabel(status, scoreLevelItems)
  if (label === '优秀') return 'success'
  if (label === '良好') return 'primary'
  if (label === '及格') return 'warning'
  return 'danger'
}

function openDetail(row) {
  detail.value = row
  detailVisible.value = true
}

loadData()
</script>

<template>
  <el-card class="page-card">
    <h2 class="page-title">我的成绩</h2>

    <el-descriptions :column="3" border style="margin-bottom: 14px">
      <el-descriptions-item label="学号">{{ user?.studentNo || '-' }}</el-descriptions-item>
      <el-descriptions-item label="姓名/昵称">{{ user?.name || '-' }}</el-descriptions-item>
      <el-descriptions-item label="手机号">{{ user?.phone || '-' }}</el-descriptions-item>
    </el-descriptions>

    <el-row :gutter="12" style="margin-bottom: 10px">
      <el-col :span="5"><el-statistic title="课程数量" :value="stats.courseCount" /></el-col>
      <el-col :span="5"><el-statistic title="平均分" :value="stats.avg" /></el-col>
      <el-col :span="5"><el-statistic title="最高分" :value="stats.max" /></el-col>
      <el-col :span="5"><el-statistic title="最低分" :value="stats.min" /></el-col>
      <el-col :span="4"><el-statistic title="及格率(%)" :value="stats.passRate" /></el-col>
    </el-row>

    <el-form :model="query" inline class="query-form">
      <el-form-item label="课程名称">
        <el-input v-model="query.courseName" placeholder="请输入课程名称" clearable style="width: 180px" />
      </el-form-item>
      <el-form-item label="成绩等级">
        <el-select v-model="query.scoreLevel" clearable style="width: 130px">
          <el-option v-for="item in scoreLevelItems" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="考试时间">
        <el-date-picker
          v-model="query.examTime"
          type="date"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          placeholder="请选择考试时间"
          clearable
          style="width: 160px"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <div class="table-wrapper">
      <el-table :data="pagedData" stripe>
        <el-table-column type="index" label="序号" width="70" />
        <el-table-column prop="studentNo" label="学号" width="130" />
        <el-table-column prop="studentName" label="姓名" width="120" />
        <el-table-column prop="courseName" label="课程名称" min-width="160" />
        <el-table-column label="考试类型" width="100">
          <template #default="{ row }">{{ toDictLabel(row.examType, examTypeItems) }}</template>
        </el-table-column>
        <el-table-column prop="score" label="成绩" width="90" />
        <el-table-column label="考试时间" width="130">
          <template #default="{ row }">{{ row.examDate || row.examTime }}</template>
        </el-table-column>
        <el-table-column label="成绩等级" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusTagType(row.scoreLevel)">
              {{ toDictLabel(row.scoreLevel, scoreLevelItems) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="openDetail(row)">查看</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无成绩数据" />
        </template>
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

  <el-dialog v-model="detailVisible" title="成绩详情" width="520px">
    <el-descriptions :column="2" border>
      <el-descriptions-item label="学号">{{ detail.studentNo }}</el-descriptions-item>
      <el-descriptions-item label="姓名">{{ detail.studentName }}</el-descriptions-item>
      <el-descriptions-item label="课程名称">{{ detail.courseName }}</el-descriptions-item>
      <el-descriptions-item label="考试类型">{{ toDictLabel(detail.examType, examTypeItems) }}</el-descriptions-item>
      <el-descriptions-item label="成绩">{{ detail.score }}</el-descriptions-item>
      <el-descriptions-item label="考试时间">{{ detail.examDate || detail.examTime }}</el-descriptions-item>
      <el-descriptions-item label="成绩等级">{{ toDictLabel(detail.scoreLevel, scoreLevelItems) }}</el-descriptions-item>
    </el-descriptions>
  </el-dialog>
</template>
