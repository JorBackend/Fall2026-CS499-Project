import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ensureSeed } from './seed.js'

const dataDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data')
const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8')

let opening

export function getDb() {
  if (!opening) opening = open()
  return opening
}

async function open() {
  const db = new PGlite(dataDir)
  await db.exec(schema)
  await ensureSeed(db)
  return db
}
