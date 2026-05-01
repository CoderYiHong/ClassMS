import fs from 'node:fs'
import path from 'node:path'
import { seedData, seedDictionaryItems } from './seed.js'

const dataDir = path.resolve(process.cwd(), 'server', 'data')
const dataPath = path.join(dataDir, 'school.json')
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })

function clone(data) {
  return JSON.parse(JSON.stringify(data))
}

function readDB() {
  if (!fs.existsSync(dataPath)) return null
  return JSON.parse(fs.readFileSync(dataPath, 'utf-8'))
}

function writeDB(data) {
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf-8')
}

function ensureDictionaryItems(items = []) {
  const source = Array.isArray(items) ? items : []
  const result = clone(source)
  // 保证默认字典项始终存在，避免页面首次进入表格为空
  seedDictionaryItems.forEach((seedItem) => {
    const exists = result.some(
      (item) =>
        item.dictType === seedItem.dictType &&
        String(item.label || '').trim() === String(seedItem.label || '').trim()
    )
    if (!exists) result.push(clone(seedItem))
  })
  return result
}

function ensureTeacherUsers(users = [], teachers = []) {
  const list = Array.isArray(users) ? users : []
  const teacherRows = Array.isArray(teachers) ? teachers : []
  const defaultPassword = '123456'
  // 预置部分教师账号，便于演示“教师端成绩录入”
  teacherRows.slice(0, 5).forEach((teacher, index) => {
    const teacherNo = String(teacher.teacherNo || `T00${index + 1}`).trim()
    const username = teacherNo.toLowerCase()
    const exists = list.some((item) => item.username === username)
    if (!exists) {
      list.push({
        id: Date.now() + index,
        username,
        password: defaultPassword,
        name: teacher.name || `教师${index + 1}`,
        role: 'teacher',
        email: '',
        phone: teacher.phone || '',
        studentNo: '',
        avatar: ''
      })
    }
  })
  return list
}

export async function initDB() {
  const current = readDB()
  if (!current) {
    writeDB({
      ...clone(seedData),
      operation_logs: [],
      dictionary_items: ensureDictionaryItems([])
    })
    return
  }
  if (!Array.isArray(current.operation_logs)) current.operation_logs = []
  if (!Array.isArray(current.classes)) {
    const classNameList = Array.from(
      new Set((current.students || []).map((item) => String(item.className || '').trim()).filter(Boolean))
    )
    current.classes = classNameList.map((name, index) => ({
      id: 7001 + index,
      className: name,
      major: String(name).includes('前端开发')
        ? '前端开发'
        : String(name).includes('计算机应用')
          ? '计算机应用'
          : '软件技术',
      grade: '2023级',
      counselor: ''
    }))
  }
  if (!Array.isArray(current.users)) current.users = []
  current.users = ensureTeacherUsers(current.users, current.teachers)
  const adminIndex = current.users.findIndex((item) => item.username === 'admin')
  if (adminIndex !== -1 && !String(current.users[adminIndex].phone || '').trim()) {
    // 管理员没有手机号时补默认值，方便本地演示“手机号找回密码”
    current.users[adminIndex].phone = '13800000000'
  }
  current.dictionary_items = ensureDictionaryItems(current.dictionary_items)
  if (!Array.isArray(current.grades)) {
    current.grades = []
  } else {
    const courseTeacherMap = (current.courses || []).reduce((map, course) => {
      map[String(course.courseName || '').trim()] = String(course.teacherName || '').trim()
      return map
    }, {})
    const studentClassMap = (current.students || []).reduce((map, student) => {
      map[String(student.studentNo || '').trim()] = String(student.className || '').trim()
      return map
    }, {})
    // 兼容旧成绩字段：gradeStatus -> scoreLevel，补齐 examType
    current.grades = current.grades.map((item) => ({
      ...item,
      scoreLevel: item.scoreLevel || item.gradeStatus || '及格',
      examType: item.examType || '期末考试',
      examDate: item.examDate || item.examTime || '',
      examTime: item.examDate || item.examTime || '',
      teacherName: item.teacherName || courseTeacherMap[String(item.courseName || '').trim()] || '',
      className:
        String(item.className || '').trim() || studentClassMap[String(item.studentNo || '').trim()] || '未知班级'
    }))
  }
  if (!Array.isArray(current.schedules)) {
    current.schedules = clone(seedData.schedules || [])
  } else {
    const studentClassMap = (current.students || []).reduce((map, student) => {
      map[String(student.studentNo || '').trim()] = String(student.className || '').trim()
      return map
    }, {})
    current.schedules = current.schedules.map((item) => ({
      ...item,
      className:
        String(item.className || '').trim() || studentClassMap[String(item.studentNo || '').trim()] || '未知班级'
    }))
  }
  if (Array.isArray(current.courses)) {
    current.courses = current.courses.map((item) => ({
      ...item,
      className: String(item.className || '').trim() || '全部班级'
    }))
  }
  writeDB(current)
}

export const db = { readDB, writeDB, clone }
