import { Router } from 'express'
import { asyncRoute } from './asyncRoute.js'
import { getDb } from './db.js'
import { eventFromRow } from './rows.js'
import { eventInput, fail, requireId } from './validate.js'

const router = Router()

router.get('/', asyncRoute(async (req, res) => {
  const db = await getDb()
  const result = await db.query('SELECT * FROM events ORDER BY event_date, event_time, id')
  res.json(result.rows.map(eventFromRow))
}))

router.get('/:id', asyncRoute(async (req, res) => {
  const row = await findEvent(requireId(req.params.id))
  if (!row) throw fail(404, 'Event not found.')
  res.json(eventFromRow(row))
}))

router.post('/', asyncRoute(async (req, res) => {
  const input = eventInput(req.body)
  await requireApplication(input.applicationId)
  const row = await writeEvent(null, input)
  res.status(201).json(eventFromRow(row))
}))

router.put('/:id', asyncRoute(async (req, res) => {
  const id = requireId(req.params.id)
  const input = eventInput(req.body)
  await requireApplication(input.applicationId)
  const row = await writeEvent(id, input)
  if (!row) throw fail(404, 'Event not found.')
  res.json(eventFromRow(row))
}))

router.patch('/:id', asyncRoute(async (req, res) => {
  const id = requireId(req.params.id)
  const existing = await findEvent(id)
  if (!existing) throw fail(404, 'Event not found.')
  const input = eventInput({ ...eventFromRow(existing), ...req.body })
  await requireApplication(input.applicationId)
  const row = await writeEvent(id, input)
  res.json(eventFromRow(row))
}))

router.delete('/:id', asyncRoute(async (req, res) => {
  const db = await getDb()
  const result = await db.query('DELETE FROM events WHERE id = $1 RETURNING id', [requireId(req.params.id)])
  if (!result.rows.length) throw fail(404, 'Event not found.')
  res.status(204).end()
}))

async function findEvent(id) {
  const db = await getDb()
  const result = await db.query('SELECT * FROM events WHERE id = $1', [id])
  return result.rows[0] ?? null
}

async function requireApplication(id) {
  const db = await getDb()
  const result = await db.query('SELECT id FROM applications WHERE id = $1', [id])
  if (!result.rows.length) throw fail(400, 'Choose an application for this event.')
}

async function writeEvent(id, input) {
  const db = await getDb()
  const values = [
    input.applicationId,
    input.type,
    input.title,
    input.date,
    input.time,
    input.medium,
    input.notes,
    input.completed,
  ]
  const result = id
    ? await db.query(
        `UPDATE events
         SET application_id = $1, type = $2, title = $3, event_date = $4, event_time = $5,
             medium = $6, notes = $7, completed = $8
         WHERE id = $9
         RETURNING *`,
        [...values, id],
      )
    : await db.query(
        `INSERT INTO events
          (application_id, type, title, event_date, event_time, medium, notes, completed)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        values,
      )
  return result.rows[0] ?? null
}

export default router
