import type Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'

export function seedData(db: Database.Database) {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }
  if (userCount.count > 0) return

  const now = Date.now()
  const hashedPassword = bcrypt.hashSync('123456', 10)

  const insertUser = db.prepare(`
    INSERT INTO users (id, name, role, department, studentId, password, avatar, phone, email, major, grade, classId)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  insertUser.run(
    'u001', '张小明', 'student', '计算机学院', '2023001001', hashedPassword,
    '', '13800000001', 'zhangxm@edu.cn', '计算机科学与技术', '2023级', '计科2301'
  )
  insertUser.run(
    'u002', '李辅导员', 'counselor', '计算机学院', null, hashedPassword,
    null, '13800000002', 'licounselor@edu.cn', null, null, null
  )
  insertUser.run(
    'u003', '王教务', 'department', '计算机学院', null, hashedPassword,
    null, '13800000003', 'wangjw@edu.cn', null, null, null
  )
  insertUser.run(
    'u004', '赵主任', 'academic', '教务处', null, hashedPassword,
    null, '13800000004', 'zhaozr@edu.cn', null, null, null
  )
  insertUser.run(
    'u005', '钱校长', 'leader', '校领导', null, hashedPassword,
    null, '13800000005', 'qianxz@edu.cn', null, null, null
  )

  const insertCourse = db.prepare(`
    INSERT INTO courses (id, name, teacher, department, credits, maxStudents, enrolled, category, heat, description, prerequisites)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const insertCourseTime = db.prepare(`
    INSERT INTO course_times (courseId, day, start, end, location)
    VALUES (?, ?, ?, ?, ?)
  `)

  const courses = [
    { id: 'c001', name: '高等数学', teacher: '陈教授', department: '数学学院', credits: 4, maxStudents: 120, enrolled: 98, category: '必修课', heat: 95, description: '微积分与线性代数基础', prerequisites: '[]' },
    { id: 'c002', name: '数据结构', teacher: '林教授', department: '计算机学院', credits: 3, maxStudents: 80, enrolled: 75, category: '必修课', heat: 88, description: '常用数据结构与算法', prerequisites: '["c001"]' },
    { id: 'c003', name: '操作系统', teacher: '黄教授', department: '计算机学院', credits: 3, maxStudents: 60, enrolled: 58, category: '必修课', heat: 82, description: '操作系统原理与实现', prerequisites: '["c002"]' },
    { id: 'c004', name: '计算机网络', teacher: '周教授', department: '计算机学院', credits: 3, maxStudents: 60, enrolled: 55, category: '必修课', heat: 79, description: '网络协议与架构', prerequisites: '["c003"]' },
    { id: 'c005', name: '数据库原理', teacher: '吴教授', department: '计算机学院', credits: 3, maxStudents: 70, enrolled: 65, category: '必修课', heat: 85, description: '关系型数据库设计', prerequisites: '["c002"]' },
    { id: 'c006', name: '软件工程', teacher: '郑教授', department: '计算机学院', credits: 3, maxStudents: 60, enrolled: 52, category: '必修课', heat: 76, description: '软件开发流程与管理', prerequisites: '["c002"]' },
    { id: 'c007', name: '人工智能导论', teacher: '孙教授', department: '计算机学院', credits: 2, maxStudents: 100, enrolled: 95, category: '选修课', heat: 92, description: 'AI基础概念与应用', prerequisites: '["c001"]' },
    { id: 'c008', name: '大学英语', teacher: '马教授', department: '外语学院', credits: 2, maxStudents: 50, enrolled: 48, category: '必修课', heat: 60, description: '英语听说读写训练', prerequisites: '[]' },
    { id: 'c009', name: '马克思主义原理', teacher: '朱教授', department: '马克思主义学院', credits: 2, maxStudents: 150, enrolled: 140, category: '必修课', heat: 55, description: '马克思主义基本理论', prerequisites: '[]' },
    { id: 'c010', name: '体育', teacher: '胡教授', department: '体育学院', credits: 1, maxStudents: 40, enrolled: 38, category: '必修课', heat: 50, description: '身体素质训练', prerequisites: '[]' },
  ]

  const days = ['周一', '周二', '周三', '周四', '周五']
  courses.forEach((course, idx) => {
    insertCourse.run(course.id, course.name, course.teacher, course.department, course.credits, course.maxStudents, course.enrolled, course.category, course.heat, course.description, course.prerequisites)
    insertCourseTime.run(course.id, days[idx % 5], '08:00', '09:40', `教学楼${(idx % 5) + 1}-${101 + idx}`)
    if (idx % 2 === 0) {
      insertCourseTime.run(course.id, days[(idx + 2) % 5], '14:00', '15:40', `教学楼${(idx % 3) + 1}-${201 + idx}`)
    }
  })

  const insertScholarship = db.prepare(`
    INSERT INTO scholarships (id, name, level, amount, quota, deadline, description)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)
  insertScholarship.run('s001', '国家奖学金', '国家级', 8000, 5, now + 30 * 24 * 3600 * 1000, '面向品学兼优学生的最高荣誉奖学金')
  insertScholarship.run('s002', '校长奖学金', '校级', 5000, 10, now + 25 * 24 * 3600 * 1000, '表彰综合素质突出的优秀学生')
  insertScholarship.run('s003', '学业一等奖学金', '院级', 2000, 20, now + 20 * 24 * 3600 * 1000, '奖励学业成绩排名前列的学生')

  const insertDormitory = db.prepare(`
    INSERT INTO dormitories (id, building, roomNumber, floor, capacity, currentOccupants, facilities)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)
  insertDormitory.run('d001', '1号楼', '101', 1, 4, 3, JSON.stringify(['空调', '独立卫浴', '书桌', '衣柜']))

  const insertDormMember = db.prepare(`
    INSERT INTO dorm_members (dormId, studentId, personalityTags, sleepSchedule, matchScore)
    VALUES (?, ?, ?, ?, ?)
  `)
  insertDormMember.run('d001', 'u001', JSON.stringify(['外向', '学习型', '爱运动']), JSON.stringify({ wakeUp: '07:00', sleep: '23:00' }), 85)

  const insertGrade = db.prepare(`
    INSERT INTO grades (id, studentId, courseId, courseName, score, gradePoint, credit, semester, isPassed)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  insertGrade.run('g001', 'u001', 'c001', '高等数学', 92.5, 4.0, 4, '2023-2024-1', 1)
  insertGrade.run('g002', 'u001', 'c002', '数据结构', 58.0, 0.0, 3, '2023-2024-1', 0)
  insertGrade.run('g003', 'u001', 'c007', '人工智能导论', 88.0, 3.7, 2, '2023-2024-1', 1)
  insertGrade.run('g004', 'u001', 'c008', '大学英语', 45.0, 0.0, 2, '2023-2024-1', 0)
  insertGrade.run('g005', 'u001', 'c010', '体育', 85.0, 3.3, 1, '2023-2024-1', 1)

  const insertAttendance = db.prepare(`
    INSERT INTO attendance (id, courseId, courseName, studentId, date, status, scannedAt, reason)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `)
  insertAttendance.run('a001', 'c001', '高等数学', 'u001', '2024-03-10', 'present', now - 3 * 24 * 3600 * 1000, '')
  insertAttendance.run('a002', 'c002', '数据结构', 'u001', '2024-03-11', 'absent', null, '身体不适，请假未及时提交')
  insertAttendance.run('a003', 'c007', '人工智能导论', 'u001', '2024-03-12', 'late', now - 24 * 3600 * 1000, '交通拥堵')

  const insertWarning = db.prepare(`
    INSERT INTO warnings (id, type, level, title, description, targetUser, createdAt, isRead)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `)
  insertWarning.run('w001', '学业预警', 'red', '挂科预警', '您本学期已有2门课程不及格，请注意学习情况', 'u001', now - 5 * 24 * 3600 * 1000, 0)
  insertWarning.run('w002', '考勤预警', 'yellow', '缺勤提醒', '您在数据结构课程中有缺勤记录，请及时补假', 'u001', now - 4 * 24 * 3600 * 1000, 0)
  insertWarning.run('w003', '学业预警', 'blue', '学业建议', '建议您参加课后辅导，巩固数据结构知识', 'u001', now - 3 * 24 * 3600 * 1000, 1)
  insertWarning.run('w004', '系统通知', 'blue', '选课通知', '下学期选课将于下周一开始，请提前规划', 'u001', now - 2 * 24 * 3600 * 1000, 0)
  insertWarning.run('w005', '活动通知', 'blue', '奖学金申请', '国家奖学金申请通道已开放，请符合条件的同学积极申请', 'u001', now - 1 * 24 * 3600 * 1000, 0)
}
