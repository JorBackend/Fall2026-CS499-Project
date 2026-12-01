import { Router } from 'express'
import { asyncRoute } from './asyncRoute.js'
import { getDb } from './db.js'
import { settingsFromRow } from './rows.js'
import { settingsInput } from './validate.js'

const router = Router()

router.get('/', asyncRoute(async (req, res) => {
  const db = await getDb()
  const result = await db.query('SELECT * FROM settings WHERE id = 1')
  res.json(settingsFromRow(result.rows[0]))
}))

router.put('/', asyncRoute(async (req, res) => {
  const input = settingsInput(req.body)
  const db = await getDb()
  const result = await db.query(
    `UPDATE settings
     SET display_name = $1, email_reminders = $2, reminder_lead_days = $3, show_closed_applications = $4
     WHERE id = 1
     RETURNING *`,
    [input.displayName, input.emailReminders, input.reminderLeadDays, input.showClosedApplications],
  )
  res.json(settingsFromRow(result.rows[0]))
}))

export default router
