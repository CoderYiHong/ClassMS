import express from 'express'
import cors from 'cors'
import axios from 'axios'
import dotenv from 'dotenv'
import { db, initDB } from './db.js'

dotenv.config()

const app = express()
const PORT = 3001

app.use(cors())
app.use(express.json({ limit: '10mb' }))

const entityMap = {
  classes: 'classes',
  students: 'students',
  teachers: 'teachers',
  courses: 'courses',
  grades: 'grades',
  schedules: 'schedules',
  notices: 'notices',
  users: 'users'
}

function nextId() {
  return Date.now() + Math.floor(Math.random() * 1000)
}

function nowText() {
  const d = new Date()
  const pad = (num) => String(num).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function pickAuthUser(user) {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    email: user.email || '',
    phone: user.phone || '',
    studentNo: user.studentNo || '',
    avatar: user.avatar || ''
  }
}

app.post('/api/init', async (_req, res) => {
  await initDB()
  res.json({ success: true })
})

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {}
  const data = db.readDB()
  const user = data.users.find((item) => item.username === username && item.password === password)
  if (!user) return res.json({ success: false, message: '用户名或密码错误' })
  res.json({ success: true, data: pickAuthUser(user) })
})

app.post('/api/auth/register', (req, res) => {
  const payload = req.body || {}
  const data = db.readDB()
  const username = String(payload.username || '').trim()
  const studentNo = String(payload.studentNo || '').trim()
  if (!username) return res.json({ success: false, message: '用户名不能为空' })
  if (!studentNo) return res.json({ success: false, message: '学号不能为空' })

  if (data.users.some((item) => item.username === username)) {
    return res.json({ success: false, message: '用户名已存在' })
  }
  if (data.users.some((item) => item.role === 'user' && String(item.studentNo || '').trim() === studentNo)) {
    return res.json({ success: false, message: '学号已存在' })
  }
  if (!data.students.some((item) => String(item.studentNo || '').trim() === studentNo)) {
    return res.json({ success: false, message: '学号不存在，请先联系管理员录入学生信息' })
  }

  data.users.push({
    id: nextId(),
    username,
    password: payload.password,
    name: payload.name || username,
    role: 'user',
    email: payload.email || '',
    phone: payload.phone || '',
    studentNo,
    avatar: ''
  })
  db.writeDB(data)
  res.json({ success: true })
})

app.post('/api/auth/profile', (req, res) => {
  const { userId, payload } = req.body || {}
  const data = db.readDB()
  const index = data.users.findIndex((item) => item.id === userId)
  if (index === -1) return res.json({ success: false, message: '用户不存在' })
  data.users[index] = { ...data.users[index], name: payload.name, phone: payload.phone }
  db.writeDB(data)
  res.json({ success: true, data: pickAuthUser(data.users[index]) })
})

app.post('/api/auth/avatar', (req, res) => {
  const { userId, avatar } = req.body || {}
  const data = db.readDB()
  const index = data.users.findIndex((item) => item.id === userId)
  if (index === -1) return res.json({ success: false, message: '用户不存在' })
  data.users[index].avatar = avatar
  db.writeDB(data)
  res.json({ success: true, data: pickAuthUser(data.users[index]) })
})

app.post('/api/auth/password', (req, res) => {
  const { userId, oldPassword, newPassword } = req.body || {}
  const data = db.readDB()
  const index = data.users.findIndex((item) => item.id === userId)
  if (index === -1) return res.json({ success: false, message: '用户不存在' })
  if (data.users[index].password !== oldPassword) return res.json({ success: false, message: '原密码不正确' })
  data.users[index].password = newPassword
  db.writeDB(data)
  res.json({ success: true })
})

app.post('/api/auth/reset-password', (req, res) => {
  const { username, phone, newPassword } = req.body || {}
  const data = db.readDB()
  const index = data.users.findIndex((item) => item.username === String(username || '').trim())
  if (index === -1) return res.json({ success: false, message: '用户不存在' })
  if (String(data.users[index].phone || '').trim() !== String(phone || '').trim()) {
    return res.json({ success: false, message: '手机号与账号信息不一致' })
  }
  data.users[index].password = newPassword
  db.writeDB(data)
  res.json({ success: true })
})

app.get('/api/data/:entity', (req, res) => {
  const key = entityMap[req.params.entity]
  if (!key) return res.json({ success: false, message: '不支持的数据类型' })
  const data = db.readDB()
  res.json({ success: true, data: db.clone(data[key] || []) })
})

app.post('/api/data/:entity/add', (req, res) => {
  const key = entityMap[req.params.entity]
  if (!key) return res.json({ success: false, message: '不支持的数据类型' })
  const data = db.readDB()
  const payload = req.body?.payload || {}
  const item = { id: payload.id || nextId(), ...payload }
  data[key].push(item)
  db.writeDB(data)
  res.json({ success: true, data: item })
})

app.post('/api/data/:entity/update', (req, res) => {
  const key = entityMap[req.params.entity]
  if (!key) return res.json({ success: false, message: '不支持的数据类型' })
  const { id, payload } = req.body || {}
  const data = db.readDB()
  const index = data[key].findIndex((item) => item.id === id)
  if (index === -1) return res.json({ success: false, message: '数据不存在' })
  data[key][index] = { ...data[key][index], ...payload }
  db.writeDB(data)
  res.json({ success: true })
})

app.post('/api/data/:entity/delete', (req, res) => {
  const key = entityMap[req.params.entity]
  if (!key) return res.json({ success: false, message: '不支持的数据类型' })
  const data = db.readDB()
  data[key] = data[key].filter((item) => item.id !== req.body?.id)
  db.writeDB(data)
  res.json({ success: true })
})

app.post('/api/data/:entity/replace', (req, res) => {
  const key = entityMap[req.params.entity]
  if (!key) return res.json({ success: false, message: '不支持的数据类型' })
  const rows = req.body?.rows || []
  const data = db.readDB()
  data[key] = rows.map((item) => ({ id: item.id || nextId(), ...item }))
  db.writeDB(data)
  res.json({ success: true })
})

app.get('/api/logs', (_req, res) => {
  const data = db.readDB()
  const logs = db.clone(data.operation_logs || []).sort((a, b) => b.id - a.id)
  res.json({ success: true, data: logs })
})

app.post('/api/logs/add', (req, res) => {
  const payload = req.body?.payload || {}
  const data = db.readDB()
  const row = {
    id: nextId(),
    operator: payload.operator || '系统',
    module: payload.module || '系统',
    type: payload.type || '操作',
    content: payload.content || '',
    time: payload.time || nowText()
  }
  data.operation_logs.unshift(row)
  if (data.operation_logs.length > 2000) data.operation_logs = data.operation_logs.slice(0, 2000)
  db.writeDB(data)
  res.json({ success: true, data: row })
})

app.get('/api/dictionaries/:dictKey', (req, res) => {
  const data = db.readDB()
  const items = (data.dictionary_items || [])
    .filter((item) => item.dictType === req.params.dictKey && item.status === '启用')
    .sort((a, b) => Number(a.sort || 0) - Number(b.sort || 0))
    .map((item) => ({
      id: item.id,
      dictType: item.dictType,
      dictName: item.dictName,
      label: item.label,
      value: item.value,
      sort: item.sort,
      status: item.status,
      remark: item.remark
    }))
  res.json({ success: true, data: db.clone(items) })
})

// 字典管理：列表/新增/编辑/删除/启用禁用
app.get('/api/dict-items', (req, res) => {
  const data = db.readDB()
  const { dictType = '', dictName = '', status = '' } = req.query || {}
  const rows = (data.dictionary_items || []).filter(
    (item) =>
      String(item.dictType || '').includes(dictType) &&
      String(item.dictName || '').includes(dictName) &&
      (!status || item.status === status)
  )
  res.json({ success: true, data: db.clone(rows) })
})

app.post('/api/dict-items/add', (req, res) => {
  const payload = req.body?.payload || {}
  const data = db.readDB()
  const item = {
    id: payload.id || nextId(),
    dictType: String(payload.dictType || '').trim(),
    dictName: String(payload.dictName || '').trim(),
    label: String(payload.label || '').trim(),
    value: String(payload.value || '').trim(),
    sort: Number(payload.sort) || 0,
    status: payload.status === '禁用' ? '禁用' : '启用',
    remark: String(payload.remark || '').trim()
  }
  if (!item.dictType || !item.dictName || !item.label || !item.value) {
    return res.json({ success: false, message: '请填写完整字典信息' })
  }
  data.dictionary_items = data.dictionary_items || []
  data.dictionary_items.push(item)
  db.writeDB(data)
  res.json({ success: true, data: item })
})

app.post('/api/dict-items/update', (req, res) => {
  const { id, payload } = req.body || {}
  const data = db.readDB()
  const index = (data.dictionary_items || []).findIndex((item) => item.id === id)
  if (index === -1) return res.json({ success: false, message: '字典项不存在' })
  data.dictionary_items[index] = {
    ...data.dictionary_items[index],
    ...payload,
    dictType: payload.dictType ? String(payload.dictType).trim() : data.dictionary_items[index].dictType,
    dictName: payload.dictName ? String(payload.dictName).trim() : data.dictionary_items[index].dictName,
    label: payload.label ? String(payload.label).trim() : data.dictionary_items[index].label,
    value: payload.value ? String(payload.value).trim() : data.dictionary_items[index].value,
    remark: payload.remark !== undefined ? String(payload.remark).trim() : data.dictionary_items[index].remark
  }
  db.writeDB(data)
  res.json({ success: true })
})

app.post('/api/auth/verify-user-phone', (req, res) => {
  const { username, phone } = req.body || {}
  const data = db.readDB()
  const index = data.users.findIndex((item) => item.username === String(username || '').trim())
  if (index === -1) return res.json({ success: false, message: '用户不存在或手机号不匹配' })
  if (String(data.users[index].phone || '').trim() !== String(phone || '').trim()) {
    return res.json({ success: false, message: '用户不存在或手机号不匹配' })
  }
  res.json({ success: true })
})

app.post('/api/dict-items/delete', (req, res) => {
  const { id } = req.body || {}
  const data = db.readDB()
  data.dictionary_items = (data.dictionary_items || []).filter((item) => item.id !== id)
  db.writeDB(data)
  res.json({ success: true })
})

app.get('/api/dashboard/stats', (_req, res) => {
  const data = db.readDB()
  res.json({
    success: true,
    data: {
      students: data.students.length,
      teachers: data.teachers.length,
      courses: data.courses.length,
      grades: data.grades.length,
      notices: data.notices.length
    }
  })
})

app.post('/api/ai/chat', async (req, res) => {
  const { userId, username, studentNo, message } = req.body || {}
  const userMessage = String(message || '').trim()
  if (!userMessage) return res.json({ success: false, message: '请输入问题内容' })

  const data = db.readDB()
  const userById = (data.users || []).find((item) => item.id === userId)
  const userByUsername = (data.users || []).find((item) => String(item.username || '').trim() === String(username || '').trim())
  const userByStudentNo = (data.users || []).find(
    (item) =>
      item.role === 'user' && String(item.studentNo || '').trim() && String(item.studentNo || '').trim() === String(studentNo || '').trim()
  )
  const user = userById || userByUsername || userByStudentNo
  if (!user) return res.json({ success: false, message: '用户不存在' })
  if (user.role !== 'user') return res.json({ success: false, message: '仅普通学生可使用 AI 学习助手' })
  if (!user.studentNo) return res.json({ success: false, message: '当前账号未绑定学号' })

  const student = (data.students || []).find((item) => String(item.studentNo || '').trim() === String(user.studentNo).trim())
  if (!student) return res.json({ success: false, message: '未找到学生档案信息' })
  if (!student.className) return res.json({ success: false, message: '学生未绑定班级信息' })

  const myGrades = (data.grades || [])
    .filter((item) => String(item.studentNo || '').trim() === String(student.studentNo).trim())
    .map((item) => `${item.courseName || '-'} ${item.score ?? '-'}`)
    .slice(0, 12)
  const classSchedules = (data.schedules || [])
    .filter((item) => String(item.className || '').trim() === String(student.className || '').trim())
    .map((item) => `${item.weekday || '-'} ${item.section || '-'} ${item.courseName || '-'} ${item.timeRange || ''}`.trim())
    .filter((item, index, arr) => arr.indexOf(item) === index)
    .slice(0, 14)

  const scoreText = myGrades.length ? myGrades.join('\n') : '暂无成绩数据'
  const scheduleText = classSchedules.length ? classSchedules.join('\n') : '暂无班级课表数据'
  const contextText = [
    `学生信息：学号 ${student.studentNo}，姓名 ${student.name}，班级 ${student.className}`,
    '',
    '学生成绩：',
    scoreText,
    '',
    '班级课表：',
    scheduleText,
    '',
    `问题：${userMessage}`
  ].join('\n')

  const apiKey = process.env.VOLCENGINE_API_KEY
  const modelName = process.env.VOLCENGINE_MODEL || 'doubao-seed-2-0-lite-260215'
  if (!apiKey) {
    return res.json({ success: false, message: '服务端未配置 VOLCENGINE_API_KEY，请先在 .env 中配置后重启 API 服务' })
  }

  try {
    const requestBody = {
      model: modelName,
      messages: [
        {
          role: 'system',
          content: '你是一个班级管理系统中的学习助手，需要根据学生成绩和课表提供学习建议。'
        },
        { role: 'user', content: contextText }
      ]
    }
    const requestConfig = {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      timeout: 60000
    }

    let response = null
    let lastError = null
    for (let i = 0; i < 2; i += 1) {
      try {
        response = await axios.post('https://ark.cn-beijing.volces.com/api/v3/chat/completions', requestBody, requestConfig)
        lastError = null
        break
      } catch (error) {
        lastError = error
        if (error?.code !== 'ECONNABORTED' || i === 1) throw error
      }
    }
    if (!response && lastError) throw lastError

    const aiContent = response?.data?.choices?.[0]?.message?.content
    if (!aiContent) return res.json({ success: false, message: 'AI 服务返回内容为空' })
    return res.json({ success: true, data: aiContent })
  } catch (error) {
    const status = error?.response?.status
    const requestId = error?.response?.data?.error?.request_id || error?.response?.headers?.['x-tt-logid'] || ''
    const errorCode = error?.code || ''
    const errorMessage = error?.message || ''
    console.error('[ai-chat] request failed', {
      status,
      code: errorCode,
      message: errorMessage,
      requestId,
      apiError: error?.response?.data || null
    })
    if (status === 401) {
      return res.json({ success: false, message: 'AI 服务认证失败，请检查 VOLCENGINE_API_KEY 是否正确' })
    }
    const apiMessage = error?.response?.data?.error?.message || error?.response?.data?.message
    if (status === 404 || /does not exist|do not have access/i.test(String(apiMessage || ''))) {
      return res.json({
        success: false,
        message: `模型不可用：${modelName}。请在 .env 中配置 VOLCENGINE_MODEL 为你账号可用模型后重试${requestId ? `（request id: ${requestId}）` : ''}`
      })
    }
    if (!status && /timeout|ECONNABORTED/i.test(`${errorCode} ${errorMessage}`)) {
      return res.json({ success: false, message: 'AI 服务响应超时，请稍后重试' })
    }
    return res.json({
      success: false,
      message: `${apiMessage || errorMessage || 'AI 服务调用失败，请稍后重试'}${requestId ? `（request id: ${requestId}）` : ''}`
    })
  }
})

app.use((error, _req, res, _next) => {
  console.error(error)
  res.status(500).json({ success: false, message: error.message || '服务异常' })
})

await initDB()
app.listen(PORT, () => {
  console.log(`[api] running on http://localhost:${PORT}`)
})
