import db from './db'

console.log('=== 数据库测试 ===')

const users = db.prepare('SELECT id, name, role FROM users').all()
console.log('用户数量:', users.length)
console.log('用户列表:', users)

const courses = db.prepare('SELECT id, name, teacher FROM courses LIMIT 5').all()
console.log('\n课程数量(前5):', courses.length)
console.log(courses)

const scholarships = db.prepare('SELECT * FROM scholarships').all()
console.log('\n奖学金:', scholarships)

const grades = db.prepare('SELECT * FROM grades').all()
console.log('\n成绩:', grades)

const warnings = db.prepare('SELECT id, level, title, isRead FROM warnings').all()
console.log('\n预警:', warnings)

console.log('\n=== 测试通过 ===')
