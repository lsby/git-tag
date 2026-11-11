import { execSync } from 'child_process'
import fs from 'fs'
import sqlite3 from 'node-sqlite3-wasm'
import path from 'path'

let 数据库地址 = process.env['DB_PATH_PRISMA']
if (数据库地址 === undefined || 数据库地址.startsWith('file:') === false || 数据库地址 === 'file:') {
  throw new Error('DB_PATH_PRISMA 必须是有效的 SQLite 文件地址')
}
let 数据库路径 = path.resolve(import.meta.dirname, '../..', 数据库地址.slice('file:'.length))
if (fs.existsSync(数据库路径) === false) {
  fs.mkdirSync(path.dirname(数据库路径), { recursive: true })
  let 数据库 = new sqlite3.Database(数据库路径)
  try {
    数据库.exec('PRAGMA user_version = 0')
  } finally {
    数据库.close()
  }
}

execSync('prisma migrate dev --name auto', { stdio: ['ignore', 'inherit', 'inherit'] })
execSync('prisma generate', { stdio: ['ignore', 'inherit', 'inherit'] })
