<script setup>
// 班级课表管理：管理员维护课表明细 + 班级周课表预览
import { computed, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { addData, addOperationLog, deleteData, listData, replaceData, updateData } from '../../services/db'
import { exportToExcel, mapRowsByHeader, readExcelRows, validateImportRows } from '../../utils/excel'

const tableData = ref([])
const students = ref([])
const courses = ref([])
const classOptions = ref([])
const semesterOptions = ref([])
const dialogVisible = ref(false)
const detailVisible = ref(false)
const isEdit = ref(false)
const detail = ref({})
const activeView = ref('list')
const importInputRef = ref(null)
const page = reactive({ current: 1, size: 8 })
const weekdayOptions = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const sectionOptions = ['第1-2节', '第3-4节', '第5-6节', '第7-8节']

const query = reactive({
  className: '',
  courseName: '',
  weekday: '',
  semester: '',
  studentNo: '',
  studentName: ''
})

const form = reactive({
  id: null,
  studentNo: '',
  studentName: '',
  className: '',
  courseName: '',
  weekday: '周一',
  section: '第1-2节',
  timeRange: '08:00-09:40',
  classroom: '',
  teacher: '',
  semester: '2026-2027-1',
  remark: ''
})

const excelColumns = [
  { header: '班级', field: 'className' },
  { header: '课程名称', field: 'courseName' },
  { header: '星期', field: 'weekday' },
  { header: '节次', field: 'section' },
  { header: '上课时间', field: 'timeRange' },
  { header: '教室', field: 'classroom' },
  { header: '任课教师', field: 'teacher' },
  { header: '学期', field: 'semester' },
  { header: '备注', field: 'remark' }
]
const excelHeaderMap = {
  班级: 'className',
  课程名称: 'courseName',
  星期: 'weekday',
  节次: 'section',
  上课时间: 'timeRange',
  教室: 'classroom',
  任课教师: 'teacher',
  学期: 'semester',
  备注: 'remark'
}

const studentOptions = computed(() =>
  students.value.map((item) => ({
    value: item.studentNo,
    label: `${item.studentNo} - ${item.name}`
  }))
)

const courseOptions = computed(() =>
  courses.value
    .filter(
      (item) =>
        !form.className ||
        item.className === form.className ||
        item.className === '全部班级' ||
        item.className === '公共课程'
    )
    .map((item) => ({
      value: item.courseName,
      label: item.courseName,
      teacherName: item.teacherName
    }))
)

const filteredData = computed(() =>
  tableData.value.filter(
    (item) =>
      (!query.className || item.className === query.className) &&
      item.courseName.includes(query.courseName) &&
      (!query.weekday || item.weekday === query.weekday) &&
      (!query.semester || item.semester === query.semester) &&
      item.studentNo.includes(query.studentNo) &&
      item.studentName.includes(query.studentName)
  )
)

const pagedData = computed(() => {
  const start = (page.current - 1) * page.size
  return filteredData.value.slice(start, start + page.size)
})

const previewRows = computed(() => sectionOptions.map((section) => ({ section })))
const previewSourceData = computed(() => {
  if (!query.className) return []
  return tableData.value.filter(
    (item) =>
      item.className === query.className &&
      (!query.semester || item.semester === query.semester) &&
      item.courseName.includes(query.courseName) &&
      (!query.weekday || item.weekday === query.weekday)
  )
})
const previewCellMap = computed(() => {
  const map = {}
  previewSourceData.value.forEach((item) => {
    const key = `${item.section}@@${item.weekday}`
    if (!map[key]) map[key] = []
    const uniq = `${item.courseName}@@${item.timeRange}@@${item.classroom}@@${item.teacher}`
    const exists = map[key].some((row) => `${row.courseName}@@${row.timeRange}@@${row.classroom}@@${row.teacher}` === uniq)
    if (!exists) {
      map[key].push({
        courseName: item.courseName,
        timeRange: item.timeRange,
        classroom: item.classroom,
        teacher: item.teacher
      })
    }
  })
  return map
})

function getPreviewCellCourses(section, weekday) {
  return previewCellMap.value[`${section}@@${weekday}`] || []
}

function getPreviewCardClass(index) {
  const colorClass = ['card-blue', 'card-green', 'card-purple', 'card-orange']
  return colorClass[index % colorClass.length]
}

function switchView(view) {
  activeView.value = view
}

function loadData() {
  const studentRows = listData('students')
  const classRows = listData('classes')
  const studentClassMap = new Map(studentRows.map((item) => [item.studentNo, item.className]))
  const classNameList = classRows.map((item) => String(item.className || '').trim()).filter(Boolean)
  classOptions.value = Array.from(
    new Set([...classNameList, ...studentRows.map((item) => String(item.className || '').trim()).filter(Boolean)])
  )
  tableData.value = listData('schedules').map((item) => ({
    ...item,
    className: String(item.className || studentClassMap.get(item.studentNo) || '-').trim(),
    semester: String(item.semester || '2026-2027-1').trim() || '2026-2027-1'
  }))
  semesterOptions.value = Array.from(new Set(tableData.value.map((item) => String(item.semester || '').trim()).filter(Boolean)))
  students.value = studentRows
  courses.value = listData('courses')
}

function resetForm() {
  form.id = null
  form.studentNo = ''
  form.studentName = ''
  form.className = ''
  form.courseName = ''
  form.weekday = '周一'
  form.section = '第1-2节'
  form.timeRange = '08:00-09:40'
  form.classroom = ''
  form.teacher = ''
  form.semester = '2026-2027-1'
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

function openDetail(row) {
  detail.value = row
  detailVisible.value = true
}

function handleStudentChange(studentNo) {
  const target = students.value.find((item) => item.studentNo === studentNo)
  if (!target) return
  form.studentName = target.name
  form.className = target.className || ''
}

function handleCourseChange(courseName) {
  const target = courses.value.find((item) => item.courseName === courseName)
  if (target) form.teacher = target.teacherName || ''
}

function submitForm() {
  if (!form.className || !form.courseName || !form.weekday || !form.section || !form.timeRange || !form.semester) {
    ElMessage.warning('请填写完整信息')
    return
  }
  const payload = { ...form }
  if (isEdit.value) {
    updateData('schedules', form.id, payload, {
      module: '班级课表管理',
      type: '编辑',
      content: `编辑课表：${form.className}-${form.courseName}-${form.weekday}-${form.section}`
    })
    ElMessage.success('课表更新成功')
  } else {
    addData('schedules', payload, {
      module: '班级课表管理',
      type: '新增',
      content: `新增课表：${form.className}-${form.courseName}-${form.weekday}-${form.section}`
    })
    ElMessage.success('新增课表成功')
  }
  dialogVisible.value = false
  loadData()
}

function handleDelete(row) {
  ElMessageBox.confirm('确定删除该课表记录吗？', '提示', { type: 'warning' }).then(() => {
    deleteData('schedules', row.id, {
      module: '班级课表管理',
      type: '删除',
      content: `删除课表：${row.className}-${row.courseName}-${row.weekday}-${row.section}`
    })
    ElMessage.success('删除成功')
    loadData()
  })
}

function handleSearch() {
  page.current = 1
}

function handleReset() {
  query.className = ''
  query.courseName = ''
  query.weekday = ''
  query.semester = ''
  query.studentNo = ''
  query.studentName = ''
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
      weekday: String(item.weekday || '').trim(),
      section: String(item.section || '').trim(),
      timeRange: String(item.timeRange || '').trim(),
      classroom: String(item.classroom || '').trim(),
      teacher: String(item.teacher || '').trim(),
      semester: String(item.semester || '').trim(),
      remark: String(item.remark || '').trim()
    }))
    validateImportRows(importRows, {
      required: ['className', 'courseName', 'weekday', 'section', 'timeRange', 'semester'],
      validators: {
        weekday: (v) => (weekdayOptions.includes(String(v)) ? true : '星期不在有效范围'),
        section: (v) => (sectionOptions.includes(String(v)) ? true : '节次不在有效范围')
      }
    })
    replaceData('schedules', [...tableData.value, ...importRows], {
      module: '班级课表管理',
      type: '导入',
      content: `导入课表数据，共 ${importRows.length} 条`
    })
    loadData()
    ElMessage.success('导入成功')
  } catch (error) {
    ElMessage.error(error.message || '导入失败')
  }
}

function handleExport() {
  exportToExcel(filteredData.value, excelColumns, '班级课表.xlsx')
  addOperationLog({
    module: '班级课表管理',
    type: '导出',
    content: `导出课表数据，共 ${filteredData.value.length} 条`
  })
  ElMessage.success('导出成功')
}

loadData()
</script>

<template>
  <el-card class="page-card">
    <h2 class="page-title">班级课表管理</h2>
    <el-form :model="query" inline class="query-form">
      <el-form-item label="班级">
        <el-select v-model="query.className" placeholder="全部班级" clearable style="width: 150px">
          <el-option label="全部班级" value="" />
          <el-option v-for="item in classOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="课程名称">
        <el-input v-model="query.courseName" placeholder="请输入课程" clearable style="width: 150px" />
      </el-form-item>
      <el-form-item label="星期">
        <el-select v-model="query.weekday" placeholder="请选择星期" clearable style="width: 120px">
          <el-option v-for="item in weekdayOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="学期">
        <el-select v-model="query.semester" placeholder="请选择学期" clearable style="width: 140px">
          <el-option v-for="item in semesterOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="学号">
        <el-input v-model="query.studentNo" placeholder="请输入学号" clearable style="width: 140px" />
      </el-form-item>
      <el-form-item label="学生姓名">
        <el-input v-model="query.studentName" placeholder="请输入姓名" clearable style="width: 130px" />
      </el-form-item>
      <el-form-item class="query-action-group">
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
      <el-form-item class="query-op-group">
        <el-button type="success" @click="openAddDialog">新增</el-button>
        <el-button type="warning" @click="triggerImport">导入 Excel</el-button>
        <el-button type="info" @click="handleExport">导出 Excel</el-button>
      </el-form-item>
    </el-form>

    <div class="view-switch">
      <el-radio-group :model-value="activeView" @change="switchView">
        <el-radio-button label="list">列表视图</el-radio-button>
        <el-radio-button label="preview">课表视图</el-radio-button>
      </el-radio-group>
    </div>

    <template v-if="activeView === 'list'">
      <div class="table-wrapper">
        <el-table :data="pagedData" stripe>
          <el-table-column type="index" label="序号" width="70" />
          <el-table-column prop="className" label="班级" min-width="130" show-overflow-tooltip />
          <el-table-column prop="courseName" label="课程名称" min-width="140" />
          <el-table-column prop="weekday" label="星期" width="80" />
          <el-table-column prop="section" label="节次" width="90" />
          <el-table-column prop="timeRange" label="上课时间" width="120" />
          <el-table-column prop="classroom" label="教室" width="90" />
          <el-table-column prop="teacher" label="任课教师" width="90" />
          <el-table-column prop="semester" label="学期" width="120" />
          <el-table-column label="操作" width="180" fixed="right">
            <template #default="{ row }">
              <el-space :size="12">
                <el-button type="info" link @click="openDetail(row)">查看</el-button>
                <el-button type="primary" link @click="openEditDialog(row)">编辑</el-button>
                <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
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
    </template>

    <template v-else>
      <el-empty v-if="!query.className" description="请先选择班级查看课表" />
      <div v-else class="preview-wrapper">
        <el-table :data="previewRows" border>
          <el-table-column prop="section" label="节次" width="110" fixed />
          <el-table-column v-for="weekday in weekdayOptions" :key="weekday" :label="weekday" min-width="170">
            <template #default="{ row }">
              <div v-if="getPreviewCellCourses(row.section, weekday).length" class="schedule-cell-list">
                <div
                  v-for="(course, index) in getPreviewCellCourses(row.section, weekday)"
                  :key="`${course.courseName}-${course.classroom}-${index}`"
                  class="schedule-card"
                  :class="getPreviewCardClass(index)"
                >
                  <div class="schedule-title">{{ course.courseName }}</div>
                  <div class="schedule-meta">{{ course.timeRange }}</div>
                  <div class="schedule-meta">{{ course.classroom }} · {{ course.teacher }}</div>
                </div>
              </div>
              <span v-else class="empty-text">-</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </template>
    <input ref="importInputRef" type="file" accept=".xlsx,.xls" style="display: none" @change="handleImportFileChange" />
  </el-card>

  <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑课表' : '新增课表'" width="640px">
    <el-form :model="form" label-width="90px">
      <el-form-item label="学号(可选)">
        <el-select v-model="form.studentNo" filterable style="width: 100%" placeholder="请选择学号" @change="handleStudentChange">
          <el-option v-for="item in studentOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="学生姓名(可选)"><el-input v-model="form.studentName" /></el-form-item>
      <el-form-item label="班级">
        <el-select v-model="form.className" filterable allow-create default-first-option style="width: 100%" placeholder="请选择班级">
          <el-option v-for="item in classOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="课程名称">
        <el-select v-model="form.courseName" filterable style="width: 100%" placeholder="请选择课程" @change="handleCourseChange">
          <el-option v-for="item in courseOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="星期">
        <el-select v-model="form.weekday" placeholder="请选择星期" style="width: 100%">
          <el-option v-for="item in weekdayOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="节次">
        <el-select v-model="form.section" placeholder="请选择节次" style="width: 100%">
          <el-option v-for="item in sectionOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="上课时间"><el-input v-model="form.timeRange" placeholder="例如：08:00-09:40" /></el-form-item>
      <el-form-item label="教室"><el-input v-model="form.classroom" placeholder="例如：A301" /></el-form-item>
      <el-form-item label="任课教师"><el-input v-model="form.teacher" placeholder="例如：陈老师" /></el-form-item>
      <el-form-item label="学期"><el-input v-model="form.semester" placeholder="例如：2026-2027-1" /></el-form-item>
      <el-form-item label="备注"><el-input v-model="form.remark" type="textarea" :rows="2" /></el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="submitForm">确定</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="detailVisible" title="课表详情" width="560px">
    <el-descriptions :column="2" border>
      <el-descriptions-item label="班级">{{ detail.className || '-' }}</el-descriptions-item>
      <el-descriptions-item label="学号">{{ detail.studentNo || '-' }}</el-descriptions-item>
      <el-descriptions-item label="学生姓名">{{ detail.studentName || '-' }}</el-descriptions-item>
      <el-descriptions-item label="课程名称">{{ detail.courseName }}</el-descriptions-item>
      <el-descriptions-item label="星期">{{ detail.weekday }}</el-descriptions-item>
      <el-descriptions-item label="节次">{{ detail.section }}</el-descriptions-item>
      <el-descriptions-item label="上课时间">{{ detail.timeRange }}</el-descriptions-item>
      <el-descriptions-item label="教室">{{ detail.classroom }}</el-descriptions-item>
      <el-descriptions-item label="任课教师">{{ detail.teacher }}</el-descriptions-item>
      <el-descriptions-item label="学期">{{ detail.semester }}</el-descriptions-item>
      <el-descriptions-item label="备注">{{ detail.remark || '-' }}</el-descriptions-item>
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

.view-switch {
  margin-bottom: 10px;
}

.preview-wrapper {
  margin-top: 8px;
}

.schedule-cell-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.schedule-card {
  border-radius: 8px;
  padding: 8px;
  border: 1px solid transparent;
}

.schedule-title {
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 4px;
}

.schedule-meta {
  font-size: 12px;
  color: #475569;
  line-height: 1.5;
}

.card-blue {
  background: #eef6ff;
  border-color: #bfdbfe;
}

.card-green {
  background: #f0fdf4;
  border-color: #bbf7d0;
}

.card-purple {
  background: #f5f3ff;
  border-color: #ddd6fe;
}

.card-orange {
  background: #fff7ed;
  border-color: #fed7aa;
}

.empty-text {
  color: #94a3b8;
}

@media (max-width: 1280px) {
  .query-op-group {
    margin-left: 0;
    width: 100%;
  }
}
</style>
