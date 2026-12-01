import { createInitialApplications, createInitialEvents } from '../../application-tracker/src/data/mockData.js'
import { applicationFromRow, eventFromRow, settingsFromRow } from './rows.js'

function stamp(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString()
}

async function insertSample(db) {
  const applications = createInitialApplications()
  const events = createInitialEvents()
  await db.exec('BEGIN')
  try {
    await writeSample(db, applications, events)
    await db.exec('COMMIT')
  } catch (error) {
    await db.exec('ROLLBACK')
    throw error
  }
}

async function writeSample(db, applications, events) {

  for (const application of applications) {
    await db.query(
      `INSERT INTO applications
        (id, company, title, location, url, employment_type, date_applied, status, notes, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        application.id,
        application.company,
        application.title,
        application.location,
        application.url,
        application.employmentType,
        application.dateApplied,
        application.status,
        application.notes,
        stamp(application.createdAt),
        stamp(application.updatedAt),
      ],
    )
  }

  for (const event of events) {
    await db.query(
      `INSERT INTO events
        (id, application_id, type, title, event_date, event_time, medium, notes, completed)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        event.id,
        event.applicationId,
        event.type,
        event.title,
        event.date,
        event.time,
        event.medium,
        event.notes,
        event.completed,
      ],
    )
  }

  await db.query(
    `INSERT INTO settings (id, display_name, email_reminders, reminder_lead_days, show_closed_applications)
     VALUES (1, 'Jonathan', TRUE, 1, TRUE)`,
  )
  await db.query(`SELECT setval(pg_get_serial_sequence('applications', 'id'), (SELECT MAX(id) FROM applications))`)
  await db.query(`SELECT setval(pg_get_serial_sequence('events', 'id'), (SELECT MAX(id) FROM events))`)
}

export async function readAll(db) {
  const [applications, events, settings] = await Promise.all([
    db.query('SELECT * FROM applications ORDER BY date_applied DESC, id DESC'),
    db.query('SELECT * FROM events ORDER BY event_date, event_time, id'),
    db.query('SELECT * FROM settings WHERE id = 1'),
  ])
  return {
    applications: applications.rows.map(applicationFromRow),
    events: events.rows.map(eventFromRow),
    settings: settingsFromRow(settings.rows[0]),
  }
}

export async function ensureSeed(db) {
  const count = await db.query('SELECT COUNT(*)::int AS count FROM applications')
  if (Number(count.rows[0].count) === 0) await insertSample(db)
}

export async function resetDatabase(db) {
  await db.exec('TRUNCATE TABLE events, applications RESTART IDENTITY CASCADE')
  await db.exec('DELETE FROM settings')
  await insertSample(db)
  return readAll(db)
}
