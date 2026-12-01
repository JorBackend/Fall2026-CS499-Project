import { Router } from 'express'
import { asyncRoute } from './asyncRoute.js'
import { getDb } from './db.js'
import { applicationFromRow } from './rows.js'
import { applicationInput, fail, requireId } from './validate.js'

const router = Router()

router.get('/', asyncRoute(async (req, res) => {
  const db = await getDb()
  const result = await db.query('SELECT * FROM applications ORDER BY date_applied DESC, id DESC')
  res.json(result.rows.map(applicationFromRow))
}))

router.get('/:id', asyncRoute(async (req, res) => {
  const row = await findApplication(requireId(req.params.id))
  if (!row) throw fail(404, 'Application not found.')
  res.json(applicationFromRow(row))
}))

router.post('/', asyncRoute(async (req, res) => {
  const row = await writeApplication(null, applicationInput(req.body))
  res.status(201).json(applicationFromRow(row))
}))

router.put('/:id', asyncRoute(async (req, res) => {
  const id = requireId(req.params.id)
  const row = await writeApplication(id, applicationInput(req.body))
  if (!row) throw fail(404, 'Application not found.')
  res.json(applicationFromRow(row))
}))

router.patch('/:id', asyncRoute(async (req, res) => {
  const id = requireId(req.params.id)
  const existing = await findApplication(id)
  if (!existing) throw fail(404, 'Application not found.')
  const row = await writeApplication(id, applicationInput({ ...applicationFromRow(existing), ...req.body }))
  res.json(applicationFromRow(row))
}))

router.delete('/:id', asyncRoute(async (req, res) => {
  const db = await getDb()
  const result = await db.query('DELETE FROM applications WHERE id = $1 RETURNING id', [requireId(req.params.id)])
  if (!result.rows.length) throw fail(404, 'Application not found.')
  res.status(204).end()
}))

async function findApplication(id) {
  const db = await getDb()
  const result = await db.query('SELECT * FROM applications WHERE id = $1', [id])
  return result.rows[0] ?? null
}

async function writeApplication(id, input) {
  const db = await getDb()
  const values = [
    input.company,
    input.title,
    input.location,
    input.url,
    input.employmentType,
    input.dateApplied,
    input.status,
    input.notes,
  ]
  const result = id
    ? await db.query(
        `UPDATE applications
         SET company = $1, title = $2, location = $3, url = $4, employment_type = $5,
             date_applied = $6, status = $7, notes = $8, updated_at = NOW()
         WHERE id = $9
         RETURNING *`,
        [...values, id],
      )
    : await db.query(
        `INSERT INTO applications
          (company, title, location, url, employment_type, date_applied, status, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        values,
      )
  return result.rows[0] ?? null
}

export default router
