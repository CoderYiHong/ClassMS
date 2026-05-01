// 字典初始化数据：支持在“字典管理”页面进行维护
export const seedDictionaryItems = [
  { id: 9001, dictType: 'gender', dictName: '性别', label: '男', value: 'male', sort: 1, status: '启用', remark: '基础性别字典' },
  { id: 9002, dictType: 'gender', dictName: '性别', label: '女', value: 'female', sort: 2, status: '启用', remark: '基础性别字典' },

  { id: 9011, dictType: 'student_status', dictName: '学生状态', label: '在读', value: 'normal', sort: 1, status: '启用', remark: '' },
  { id: 9012, dictType: 'student_status', dictName: '学生状态', label: '休学', value: 'suspend', sort: 2, status: '启用', remark: '' },
  { id: 9013, dictType: 'student_status', dictName: '学生状态', label: '毕业', value: 'graduate', sort: 3, status: '启用', remark: '' },

  { id: 9021, dictType: 'course_type', dictName: '课程类型', label: '公共课', value: 'public', sort: 1, status: '启用', remark: '' },
  { id: 9022, dictType: 'course_type', dictName: '课程类型', label: '专业课', value: 'major', sort: 2, status: '启用', remark: '' },
  { id: 9023, dictType: 'course_type', dictName: '课程类型', label: '选修课', value: 'elective', sort: 3, status: '启用', remark: '' },

  { id: 9031, dictType: 'exam_type', dictName: '考试类型', label: '期中考试', value: 'midterm', sort: 1, status: '启用', remark: '' },
  { id: 9032, dictType: 'exam_type', dictName: '考试类型', label: '期末考试', value: 'final', sort: 2, status: '启用', remark: '' },
  { id: 9033, dictType: 'exam_type', dictName: '考试类型', label: '补考', value: 'retake', sort: 3, status: '启用', remark: '' },

  { id: 9041, dictType: 'score_level', dictName: '成绩等级', label: '优秀', value: 'excellent', sort: 1, status: '启用', remark: '' },
  { id: 9042, dictType: 'score_level', dictName: '成绩等级', label: '良好', value: 'good', sort: 2, status: '启用', remark: '' },
  { id: 9043, dictType: 'score_level', dictName: '成绩等级', label: '及格', value: 'pass', sort: 3, status: '启用', remark: '' },
  { id: 9044, dictType: 'score_level', dictName: '成绩等级', label: '不及格', value: 'fail', sort: 4, status: '启用', remark: '' },

  { id: 9051, dictType: 'notice_type', dictName: '公告类型', label: '教学通知', value: 'teaching', sort: 1, status: '启用', remark: '' },
  { id: 9052, dictType: 'notice_type', dictName: '公告类型', label: '校务通知', value: 'school', sort: 2, status: '启用', remark: '' },
  { id: 9053, dictType: 'notice_type', dictName: '公告类型', label: '活动通知', value: 'activity', sort: 3, status: '启用', remark: '' },
  { id: 9054, dictType: 'notice_type', dictName: '公告类型', label: '安全通知', value: 'security', sort: 4, status: '启用', remark: '' },
  { id: 9055, dictType: 'notice_type', dictName: '公告类型', label: '运维通知', value: 'ops', sort: 5, status: '启用', remark: '' },
  { id: 9056, dictType: 'notice_type', dictName: '公告类型', label: '后勤通知', value: 'service', sort: 6, status: '启用', remark: '' },
  { id: 9057, dictType: 'notice_type', dictName: '公告类型', label: '学生通知', value: 'student', sort: 7, status: '启用', remark: '' }
]

const classRows = [
  { id: 7001, className: '软件技术一班', major: '软件技术', grade: '2023级', counselor: '陈雪老师' },
  { id: 7002, className: '软件技术二班', major: '软件技术', grade: '2023级', counselor: '赵宁老师' },
  { id: 7003, className: '前端开发三班', major: '前端开发', grade: '2023级', counselor: '刘敏老师' },
  { id: 7004, className: '计算机应用一班', major: '计算机应用', grade: '2023级', counselor: '杨帆老师' },
  { id: 7005, className: '计算机应用二班', major: '计算机应用', grade: '2023级', counselor: '黄静老师' }
]

const studentNames = [
  '林浩然', '陈思远', '周子涵', '许嘉宁', '沈雨桐',
  '梁宇晨', '郭晨曦', '何婉清', '宋明哲', '唐诗语',
  '彭宇航', '邓雅琪', '韩思成', '魏可欣', '曹俊杰',
  '罗欣怡', '程博文', '袁知夏', '赖景辰', '苏若彤',
  '徐昊天', '蒋依琳', '陆景行', '潘雨菲', '顾承安'
]
const studentPhones = [
  '13958231476', '13726481953', '15890376124', '13672940518', '18864290735',
  '16645280131', '13581729640', '15937482061', '18753049612', '13964812075',
  '15690273148', '13876421950', '19930847216', '15764029385', '18692173540',
  '13648590217', '18975024631', '15562094783', '13790436512', '18853071946',
  '13924765018', '15846092731', '13675092418', '18762394015', '15583946270'
]
const classByIndex = [
  '软件技术一班', '软件技术一班', '软件技术一班', '软件技术一班', '软件技术一班',
  '前端开发三班', '前端开发三班', '前端开发三班', '前端开发三班', '前端开发三班',
  '软件技术二班', '软件技术二班', '软件技术二班', '软件技术二班', '软件技术二班',
  '计算机应用一班', '计算机应用一班', '计算机应用一班', '计算机应用一班', '计算机应用一班',
  '计算机应用二班', '计算机应用二班', '计算机应用二班', '计算机应用二班', '计算机应用二班'
]
const statusByIndex = [
  'normal', 'normal', 'normal', 'suspend', 'graduate',
  'normal', 'normal', 'suspend', 'normal', 'graduate',
  'normal', 'normal', 'suspend', 'normal', 'graduate',
  'normal', 'normal', 'normal', 'suspend', 'graduate',
  'normal', 'normal', 'suspend', 'normal', 'graduate'
]

const majorByClass = {
  软件技术一班: '软件技术',
  软件技术二班: '软件技术',
  前端开发三班: '前端开发',
  计算机应用一班: '计算机应用',
  计算机应用二班: '计算机应用'
}

const teachers = [
  { id: 2001, teacherNo: 'T001', name: '陈老师', gender: '男', department: '计算机学院', title: '副教授', phone: '13920000001', status: '在岗' },
  { id: 2002, teacherNo: 'T002', name: '赵老师', gender: '女', department: '计算机学院', title: '讲师', phone: '13920000002', status: '在岗' },
  { id: 2003, teacherNo: 'T003', name: '刘老师', gender: '男', department: '软件工程系', title: '教授', phone: '13920000003', status: '在岗' },
  { id: 2004, teacherNo: 'T004', name: '杨老师', gender: '女', department: '网络工程系', title: '讲师', phone: '13920000004', status: '在岗' },
  { id: 2005, teacherNo: 'T005', name: '黄老师', gender: '男', department: '人工智能系', title: '副教授', phone: '13920000005', status: '外聘' },
  { id: 2006, teacherNo: 'T006', name: '林老师', gender: '女', department: '大数据系', title: '讲师', phone: '13920000006', status: '在岗' },
  { id: 2007, teacherNo: 'T007', name: '何老师', gender: '男', department: '计算机学院', title: '助教', phone: '13920000007', status: '在岗' },
  { id: 2008, teacherNo: 'T008', name: '高老师', gender: '女', department: '软件工程系', title: '副教授', phone: '13920000008', status: '在岗' }
]

const courses = [
  { id: 3001, courseCode: 'C001', courseName: 'Vue 前端开发', teacherName: '陈老师', className: '前端开发三班', credit: 3, period: 48, courseType: 'major' },
  { id: 3002, courseCode: 'C002', courseName: '数据结构', teacherName: '赵老师', className: '软件技术一班', credit: 4, period: 64, courseType: 'major' },
  { id: 3003, courseCode: 'C003', courseName: '数据结构进阶', teacherName: '赵老师', className: '软件技术二班', credit: 3, period: 48, courseType: 'major' },
  { id: 3004, courseCode: 'C004', courseName: '计算机网络', teacherName: '刘老师', className: '前端开发三班', credit: 3, period: 48, courseType: 'major' },
  { id: 3005, courseCode: 'C005', courseName: '操作系统', teacherName: '杨老师', className: '软件技术一班', credit: 4, period: 64, courseType: 'major' },
  { id: 3006, courseCode: 'C006', courseName: '数据库原理', teacherName: '黄老师', className: '全部班级', credit: 3, period: 48, courseType: 'major' },
  { id: 3007, courseCode: 'C007', courseName: '人工智能导论', teacherName: '林老师', className: '前端开发三班', credit: 2, period: 32, courseType: 'elective' },
  { id: 3008, courseCode: 'C008', courseName: '大数据技术', teacherName: '何老师', className: '计算机应用一班', credit: 2, period: 32, courseType: 'elective' },
  { id: 3009, courseCode: 'C009', courseName: '软件测试', teacherName: '高老师', className: '公共课程', credit: 2, period: 32, courseType: 'public' },
  { id: 3010, courseCode: 'C010', courseName: 'Web 开发实训', teacherName: '陈老师', className: '软件技术二班', credit: 2, period: 32, courseType: 'elective' },
  { id: 3011, courseCode: 'C011', courseName: 'Java 程序设计', teacherName: '赵老师', className: '计算机应用二班', credit: 3, period: 48, courseType: 'major' },
  { id: 3012, courseCode: 'C012', courseName: 'Python 程序设计', teacherName: '刘老师', className: '计算机应用一班', credit: 3, period: 48, courseType: 'major' }
]

const classCourseMap = {
  软件技术一班: ['数据结构', '操作系统', '数据库原理', '软件测试'],
  前端开发三班: ['Vue 前端开发', '计算机网络', '人工智能导论', '数据库原理'],
  软件技术二班: ['数据结构进阶', 'Web 开发实训', '数据库原理', '软件测试'],
  计算机应用一班: ['大数据技术', 'Python 程序设计', '数据库原理', '软件测试'],
  计算机应用二班: ['Java 程序设计', 'Python 程序设计', '数据库原理', '软件测试']
}
const courseTeacherMap = Object.fromEntries(courses.map((item) => [item.courseName, item.teacherName]))

function scoreLevelByScore(score) {
  if (score >= 90) return 'excellent'
  if (score >= 80) return 'good'
  if (score >= 60) return 'pass'
  return 'fail'
}

const students = studentNames.map((name, index) => {
  const className = classByIndex[index]
  return {
    id: 1001 + index,
    studentNo: String(2023001 + index),
    name,
    gender: index % 2 === 0 ? 'male' : 'female',
    className,
    major: majorByClass[className],
    phone: studentPhones[index],
    enrollTime: '2023-09-01',
    status: statusByIndex[index]
  }
})

const examTypes = ['final', 'midterm', 'retake']
const grades = []
let gradeId = 4001
students.forEach((student, index) => {
  const pool = classCourseMap[student.className] || ['数据库原理', '软件测试']
  const selected = [pool[index % pool.length], pool[(index + 1) % pool.length]]
  const scores = [62 + ((index * 7) % 35), 58 + ((index * 9) % 40)]
  selected.forEach((courseName, i) => {
    const score = Math.min(100, scores[i])
    const examDate = `2026-03-${String(((index + i) % 25) + 1).padStart(2, '0')}`
    grades.push({
      id: gradeId,
      studentNo: student.studentNo,
      studentName: student.name,
      className: student.className,
      courseName,
      teacherName: courseTeacherMap[courseName] || '',
      score,
      examType: examTypes[(index + i) % examTypes.length],
      examDate,
      examTime: examDate,
      scoreLevel: scoreLevelByScore(score),
      gradeStatus: scoreLevelByScore(score)
    })
    gradeId += 1
  })
})

const weekdays = ['周一', '周二', '周三', '周四', '周五']
const sections = ['第1-2节', '第3-4节', '第5-6节', '第7-8节']
const timeBySection = {
  '第1-2节': '08:00-09:40',
  '第3-4节': '10:10-11:50',
  '第5-6节': '14:00-15:40',
  '第7-8节': '16:10-17:50'
}
const buildingByClass = {
  软件技术一班: 'A',
  软件技术二班: 'B',
  前端开发三班: 'C',
  计算机应用一班: 'D',
  计算机应用二班: 'E'
}
const schedules = []
let scheduleId = 6001
classRows.forEach((classItem, classIndex) => {
  const className = classItem.className
  const pool = classCourseMap[className] || ['数据库原理', '软件测试']
  for (let i = 0; i < 4; i += 1) {
    const courseName = pool[i % pool.length]
    const section = sections[i % sections.length]
    schedules.push({
      id: scheduleId,
      studentNo: '',
      studentName: '',
      className,
      courseName,
      weekday: weekdays[(classIndex + i) % weekdays.length],
      section,
      timeRange: timeBySection[section],
      classroom: `${buildingByClass[className] || 'A'}${301 + i}`,
      teacher: courseTeacherMap[courseName] || '',
      semester: '2026-2027-1',
      remark: '班级统一课表'
    })
    scheduleId += 1
  }
})

export const seedData = {
  users: [
    {
      id: 1,
      username: 'admin',
      password: '123456',
      name: '系统管理员',
      role: 'admin',
      email: 'admin@school.com',
      phone: '13800000000',
      studentNo: '',
      avatar: ''
    },
    {
      id: 1777534392524,
      username: 'liang',
      password: '123456',
      name: '梁宇晨',
      role: 'user',
      email: '',
      phone: '16645280131',
      studentNo: '2023006',
      avatar: ''
    },
    {
      id: 2,
      username: 't001',
      password: '123456',
      name: '陈老师',
      role: 'teacher',
      email: '',
      phone: '13920000001',
      studentNo: '',
      avatar: ''
    },
    {
      id: 3,
      username: 't002',
      password: '123456',
      name: '赵老师',
      role: 'teacher',
      email: '',
      phone: '13920000002',
      studentNo: '',
      avatar: ''
    }
  ],
  classes: classRows,
  students,
  teachers,
  courses,
  grades,
  notices: [
    { id: 5001, title: '期中考试安排', type: '教学通知', publisher: '教务处', publishTime: '2026-04-10', status: '已发布', content: '各教学班级：根据本学期教学工作安排，学校将于第10-11周组织期中考试。' },
    { id: 5002, title: '劳动节放假通知', type: '校务通知', publisher: '学校办公室', publishTime: '2026-04-20', status: '已发布', content: '劳动节放假时间为5月1日至5月3日。' },
    { id: 5003, title: '图书馆开放时间调整', type: '后勤通知', publisher: '图书馆', publishTime: '2026-04-18', status: '已发布', content: '周末开放时间调整为8:00-22:00。' },
    { id: 5004, title: '毕业设计中期检查', type: '教学通知', publisher: '教务处', publishTime: '2026-04-16', status: '已发布', content: '学校将于5月上旬开展毕业设计中期检查工作。' }
  ],
  schedules
}
