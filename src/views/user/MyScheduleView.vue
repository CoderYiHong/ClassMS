<script setup>
// 我的课表：普通学生按“本人所属班级”查看班级周课表
import { computed, ref } from 'vue'
import { getCurrentUser, listData } from '../../services/db'

const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const sectionOptions = ['第1-2节', '第3-4节', '第5-6节', '第7-8节']
const user = ref(getCurrentUser())
const allSchedules = ref([])
const currentStudent = ref(null)

function loadData() {
  const current = getCurrentUser()
  user.value = current
  if (!current?.studentNo) {
    allSchedules.value = []
    currentStudent.value = null
    return
  }
  const students = listData('students')
  const targetStudent = students.find((item) => item.studentNo === current.studentNo)
  currentStudent.value = targetStudent || null
  if (!targetStudent?.className) {
    allSchedules.value = []
    return
  }
  allSchedules.value = listData('schedules')
    .filter((item) => item.className === targetStudent.className)
    .filter((item) => sectionOptions.includes(item.section))
}

const sectionRows = computed(() => {
  return sectionOptions.map((section) => ({ section }))
})

function getCellCourses(section, weekday) {
  return allSchedules.value.filter((item) => item.section === section && item.weekday === weekday)
}

function getCardClass(index) {
  const classNames = ['card-blue', 'card-green', 'card-purple', 'card-orange']
  return classNames[index % classNames.length]
}

loadData()
</script>

<template>
  <el-card class="page-card">
    <h2 class="page-title">我的课表</h2>
    <el-descriptions :column="3" border style="margin-bottom: 14px">
      <el-descriptions-item label="学号">{{ user?.studentNo || '-' }}</el-descriptions-item>
      <el-descriptions-item label="姓名">{{ currentStudent?.name || user?.name || '-' }}</el-descriptions-item>
      <el-descriptions-item label="班级">{{ currentStudent?.className || '-' }}</el-descriptions-item>
      <el-descriptions-item label="学期">
        {{ allSchedules[0]?.semester || '暂无学期数据' }}
      </el-descriptions-item>
    </el-descriptions>

    <el-table :data="sectionRows" border stripe>
      <el-table-column prop="section" label="节次" width="100" fixed />
      <el-table-column v-for="weekday in weekdays" :key="weekday" :label="weekday" min-width="170">
        <template #default="{ row }">
          <div v-if="getCellCourses(row.section, weekday).length" class="schedule-cell-group">
            <div
              v-for="(course, index) in getCellCourses(row.section, weekday)"
              :key="course.id"
              class="schedule-cell"
              :class="getCardClass(index)"
            >
              <div class="course-name">{{ course.courseName }}</div>
              <div class="meta-text">时间：{{ course.timeRange || '-' }}</div>
              <div class="meta-text">教室：{{ course.classroom || '-' }}</div>
              <div class="meta-text">教师：{{ course.teacher || '-' }}</div>
            </div>
          </div>
          <div v-else class="empty-cell">-</div>
        </template>
      </el-table-column>
      <template #empty>
        <el-empty description="暂无课表数据" />
      </template>
    </el-table>
  </el-card>
</template>

<style scoped>
.schedule-cell {
  border: 1px solid transparent;
  border-radius: 10px;
  padding: 8px;
  line-height: 1.5;
}

.schedule-cell-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.card-blue {
  background: linear-gradient(135deg, #eff6ff 0%, #f8fbff 100%);
  border-color: #dbeafe;
}

.card-green {
  background: linear-gradient(135deg, #ecfeff 0%, #f0fdfa 100%);
  border-color: #ccfbf1;
}

.card-purple {
  background: linear-gradient(135deg, #f5f3ff 0%, #faf5ff 100%);
  border-color: #e9d5ff;
}

.card-orange {
  background: linear-gradient(135deg, #fff7ed 0%, #fffbeb 100%);
  border-color: #fed7aa;
}

.course-name {
  font-weight: 600;
  color: #1d4ed8;
}

.meta-text {
  font-size: 12px;
  color: #334155;
}

.empty-cell {
  color: #94a3b8;
  text-align: center;
}
</style>
