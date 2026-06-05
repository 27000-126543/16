import Database from 'better-sqlite3'
import path from 'path'
import { initSchema } from './schema'
import { seedData } from './seed'

const db = new Database(process.env.DB_PATH || path.join(process.cwd(), 'api/database.sqlite'))

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

initSchema(db)
seedData(db)

export default db
