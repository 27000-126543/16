import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

const dbPath = path.join(process.cwd(), 'api/database.sqlite')

const filesToDelete = [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]
filesToDelete.forEach(file => {
  if (fs.existsSync(file)) {
    fs.unlinkSync(file)
    console.log(`已删除: ${file}`)
  }
})

import { initSchema } from './schema'
import { seedData } from './seed'

const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

initSchema(db)
seedData(db)

const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }
const courseCount = db.prepare('SELECT COUNT(*) as count FROM courses').get() as { count: number }

console.log(`\n数据库已重置完成!`)
console.log(`用户数量: ${userCount.count}`)
console.log(`课程数量: ${courseCount.count}`)

db.close()
