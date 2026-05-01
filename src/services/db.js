const AUTH_KEY = 'school-management-auth'
const INIT_FLAG_KEY = 'school-management-api-initialized'
const DICT_TYPE_ALIAS = {
  gender: 'gender',
  studentStatus: 'student_status',
  courseType: 'course_type',
  gradeStatus: 'score_level',
  noticeType: 'notice_type',
  examType: 'exam_type',
  scoreLevel: 'score_level'
}

function normalizeRole(role) {
  if (role === '管理员') return 'admin'
  if (role === '教师') return 'teacher'
  if (role === '普通用户') return 'user'
  return role
}

function request(method, url, payload) {
  const xhr = new XMLHttpRequest()
  xhr.open(method, url, false)
  xhr.setRequestHeader('Content-Type', 'application/json')
  try {
    xhr.send(payload ? JSON.stringify(payload) : null)
  } catch (_error) {
    return { success: false, message: '无法连接到后端服务，请先启动 Node.js API' }
  }
  if (xhr.status < 200 || xhr.status >= 300) {
    return { success: false, message: '请求失败' }
  }
  try {
    return JSON.parse(xhr.responseText || '{}')
  } catch (_error) {
    return { success: false, message: '响应解析失败' }
  }
}

function nextId() {
  return Date.now() + Math.floor(Math.random() * 1000)
}

function saveAuthUser(user) {
  const authInfo = {
    token: `token_${Date.now()}`,
    user: {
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
  localStorage.setItem(AUTH_KEY, JSON.stringify(authInfo))
  window.dispatchEvent(new Event('auth-user-changed'))
  return authInfo
}

export function initMockData() {
  if (localStorage.getItem(INIT_FLAG_KEY) === '1') return
  const result = request('POST', '/api/init')
  if (result.success) {
    localStorage.setItem(INIT_FLAG_KEY, '1')
  }
}

export function isLoggedIn() {
  return Boolean(localStorage.getItem(AUTH_KEY))
}

export function getCurrentUser() {
  const raw = localStorage.getItem(AUTH_KEY)
  if (!raw) return null
  const auth = JSON.parse(raw)
  if (!auth?.user) return null
  const normalized = { ...auth.user, role: normalizeRole(auth.user.role) }
  if (normalized.role !== auth.user.role) {
    localStorage.setItem(AUTH_KEY, JSON.stringify({ ...auth, user: normalized }))
  }
  return normalized
}

export function getUserRole() {
  const user = getCurrentUser()
  return user?.role || ''
}

export function getRoleLabel(role) {
  const normalized = normalizeRole(role)
  if (normalized === 'admin') return '管理员'
  if (normalized === 'teacher') return '教师'
  return '普通用户'
}

export function login(username, password) {
  initMockData()
  const result = request('POST', '/api/auth/login', { username, password })
  if (!result.success) return { success: false, message: result.message || '用户名或密码错误' }
  const authInfo = saveAuthUser(result.data)
  addOperationLog({
    operator: authInfo.user.name || authInfo.user.username,
    module: '系统认证',
    type: '登录',
    content: `用户 ${authInfo.user.username} 登录系统`
  })
  return { success: true, data: authInfo.user }
}

export function logout() {
  const user = getCurrentUser()
  localStorage.removeItem(AUTH_KEY)
  window.dispatchEvent(new Event('auth-user-changed'))
  if (user) {
    addOperationLog({
      operator: user.name || user.username,
      module: '系统认证',
      type: '退出',
      content: `用户 ${user.username} 退出系统`
    })
  }
}

export function registerUser(payload) {
  initMockData()
  const result = request('POST', '/api/auth/register', payload)
  if (!result.success) return { success: false, message: result.message || '注册失败' }
  return { success: true }
}

export function updateCurrentUserProfile(payload) {
  initMockData()
  const user = getCurrentUser()
  if (!user) return { success: false, message: '未登录' }
  const result = request('POST', '/api/auth/profile', { userId: user.id, payload })
  if (!result.success) return { success: false, message: result.message || '更新失败' }
  saveAuthUser(result.data)
  return { success: true, data: result.data }
}

export function updateCurrentUserAvatar(avatarBase64) {
  initMockData()
  const user = getCurrentUser()
  if (!user) return { success: false, message: '未登录' }
  const result = request('POST', '/api/auth/avatar', { userId: user.id, avatar: avatarBase64 })
  if (!result.success) return { success: false, message: result.message || '更新失败' }
  saveAuthUser(result.data)
  return { success: true, data: result.data }
}

export function updateCurrentUserPassword(oldPassword, newPassword) {
  initMockData()
  const user = getCurrentUser()
  if (!user) return { success: false, message: '未登录' }
  const result = request('POST', '/api/auth/password', { userId: user.id, oldPassword, newPassword })
  if (!result.success) return { success: false, message: result.message || '更新失败' }
  return { success: true }
}

export function resetPasswordByPhone(username, phone, newPassword) {
  initMockData()
  const result = request('POST', '/api/auth/reset-password', { username, phone, newPassword })
  if (!result.success) return { success: false, message: result.message || '重置失败' }
  return { success: true }
}

export function verifyUserPhone(username, phone) {
  initMockData()
  const result = request('POST', '/api/auth/verify-user-phone', { username, phone })
  if (!result.success) return { success: false, message: result.message || '用户不存在或手机号不匹配' }
  return { success: true }
}

export function getDictionaryOptions(dictKey) {
  initMockData()
  const dictType = DICT_TYPE_ALIAS[dictKey] || dictKey
  const result = request('GET', `/api/dictionaries/${encodeURIComponent(dictType)}`)
  if (!result.success) return []
  const rows = result.data || []
  if (!rows.length) return []
  if (typeof rows[0] === 'string') return rows
  return rows.map((item) => item.label)
}

export function getDictionaryItems(dictKey) {
  initMockData()
  const dictType = DICT_TYPE_ALIAS[dictKey] || dictKey
  const result = request('GET', `/api/dictionaries/${encodeURIComponent(dictType)}`)
  if (!result.success) return []
  const rows = result.data || []
  if (!rows.length) return []
  if (typeof rows[0] === 'string') {
    return rows.map((label, index) => ({ label, value: label, sort: index + 1 }))
  }
  return rows.map((item, index) => ({
    label: item.label,
    value: item.value ?? item.label,
    sort: item.sort ?? index + 1
  }))
}

export function listDictionaryItems(query = {}) {
  initMockData()
  const searchParams = new URLSearchParams()
  if (query.dictType) searchParams.set('dictType', query.dictType)
  if (query.dictName) searchParams.set('dictName', query.dictName)
  if (query.status) searchParams.set('status', query.status)
  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : ''
  const result = request('GET', `/api/dict-items${suffix}`)
  return result.success ? result.data || [] : []
}

export function addDictionaryItem(payload) {
  initMockData()
  const result = request('POST', '/api/dict-items/add', { payload })
  if (!result.success) return { success: false, message: result.message || '新增失败' }
  return { success: true, data: result.data }
}

export function updateDictionaryItem(id, payload) {
  initMockData()
  const result = request('POST', '/api/dict-items/update', { id, payload })
  if (!result.success) return { success: false, message: result.message || '更新失败' }
  return { success: true }
}

export function deleteDictionaryItem(id) {
  initMockData()
  const result = request('POST', '/api/dict-items/delete', { id })
  if (!result.success) return { success: false, message: result.message || '删除失败' }
  return { success: true }
}

export function listData(entity) {
  initMockData()
  const result = request('GET', `/api/data/${encodeURIComponent(entity)}`)
  return result.success ? result.data || [] : []
}

export function addOperationLog(payload) {
  initMockData()
  const user = getCurrentUser()
  const log = {
    id: nextId(),
    operator: payload?.operator || user?.name || user?.username || '系统',
    module: payload?.module || '系统',
    type: payload?.type || '操作',
    content: payload?.content || '',
    time: payload?.time || ''
  }
  const result = request('POST', '/api/logs/add', { payload: log })
  if (result.success && result.data) return result.data
  return log
}

export function listOperationLogs() {
  initMockData()
  const result = request('GET', '/api/logs')
  return result.success ? result.data || [] : []
}

export function addData(entity, payload, logPayload) {
  initMockData()
  const result = request('POST', `/api/data/${encodeURIComponent(entity)}/add`, { payload })
  if (logPayload) addOperationLog(logPayload)
  return result.success ? result.data : null
}

export function updateData(entity, id, payload, logPayload) {
  initMockData()
  const result = request('POST', `/api/data/${encodeURIComponent(entity)}/update`, { id, payload })
  if (logPayload) addOperationLog(logPayload)
  return Boolean(result.success)
}

export function deleteData(entity, id, logPayload) {
  initMockData()
  request('POST', `/api/data/${encodeURIComponent(entity)}/delete`, { id })
  if (logPayload) addOperationLog(logPayload)
}

export function replaceData(entity, rows, logPayload) {
  initMockData()
  request('POST', `/api/data/${encodeURIComponent(entity)}/replace`, { rows })
  if (logPayload) addOperationLog(logPayload)
}

export function getDashboardStats() {
  initMockData()
  const result = request('GET', '/api/dashboard/stats')
  if (!result.success) {
    return { students: 0, teachers: 0, courses: 0, grades: 0, notices: 0 }
  }
  return result.data || { students: 0, teachers: 0, courses: 0, grades: 0, notices: 0 }
}
