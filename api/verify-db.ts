import Database from 'better-sqlite3'
import path from 'path'

const db = new Database(path.join(process.cwd(), 'api/database.sqlite'))

console.log('=== 数据库验证 ===')

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all()
console.log('表列表:', tables.map((t: any) => t.name))

const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }
console.log('用户数量:', userCount.count)

const users = db.prepare('SELECT id, name, role FROM users').all()
console.log('用户列表:', users)

const courseCount = db.prepare('SELECT COUNT(*) as count FROM courses').get() as { count: number }
console.log('课程数量:', courseCount.count)

const scholarshipCount = db.prepare('SELECT COUNT(*) as count FROM scholarships').get() as { count: number }
console.log('奖学金数量:', scholarshipCount.count)

const gradeCount = db.prepare('SELECT COUNT(*) as count FROM grades').get() as { count: number }
console.log('成绩数量:', gradeCount.count)

const warningCount = db.prepare('SELECT COUNT(*) as count FROM warnings').get() as { count: number }
console.log('预警数量:', warningCount.count)

const attendanceCount = db.prepare('SELECT COUNT(*) as count FROM attendance').get() as { count: number }
console.log('考勤数量:', attendanceCount.count)

const dormCount = db.prepare('SELECT COUNT(*) as count FROM dormitories').get() as { count: number }
console.log('宿舍数量:', dormCount.count)

console.log('\n=== 验证完成 ===')
db.close()
