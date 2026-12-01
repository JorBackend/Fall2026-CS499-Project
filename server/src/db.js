import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { ensureSeed } from './seed.js'

const { Client } = pg
const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8')
const dataDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data')

let opening

export function getDb() {
  if (!opening) opening = open()
  return opening
}

async function open() {
  const db = process.env.DATABASE_URL ? await openPostgres(process.env.DATABASE_URL) : await openLocal()
  await applySchema(db)
  await ensureSeed(db)
  return db
}

async function openPostgres(connectionString) {
  const client = new Client({ connectionString, ssl: sslOption(connectionString) })
  client.on('error', (error) => {
    console.error(error)
    process.exit(1)
  })
  await client.connect()
  return {
    query: (text, params) => client.query(text, params),
    exec: (text) => client.query(text),
  }
}

async function openLocal() {
  const { PGlite } = await import('@electric-sql/pglite')
  return new PGlite(dataDir)
}

function sslOption(connectionString) {
  const host = new URL(connectionString.replace(/^postgres(?:ql)?:/, 'http:')).hostname
  if (host === 'localhost' || host === '127.0.0.1' || !host.includes('.')) return undefined
  return { rejectUnauthorized: false }
}

async function applySchema(db) {
  const statements = schema
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
  for (const statement of statements) await db.query(statement)
}
