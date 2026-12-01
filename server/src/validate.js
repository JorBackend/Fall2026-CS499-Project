import {
  EMPLOYMENT_TYPES,
  EVENT_MEDIUMS,
  EVENT_TYPES,
  STATUSES,
} from '../../application-tracker/src/data/mockData.js'

export function fail(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

export function requireId(value) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw fail(400, 'Invalid id.')
  return id
}

function text(value, max) {
  return String(value ?? '').trim().slice(0, max)
}

function dateOnly(value, label) {
  const date = String(value ?? '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw fail(400, `Enter a valid ${label}.`)
  return date
}

export function applicationInput(body) {
  const company = text(body.company, 80)
  const title = text(body.title, 80)
  if (!company || !title) throw fail(400, 'Company and role are required.')
  const status = body.status || 'Applied'
  if (!STATUSES.includes(status)) throw fail(400, 'Choose a valid status.')
  const employmentType = body.employmentType || 'Full-time'
  if (!EMPLOYMENT_TYPES.includes(employmentType)) throw fail(400, 'Choose a valid employment type.')
  return {
    company,
    title,
    location: text(body.location, 80),
    url: text(body.url, 300),
    employmentType,
    dateApplied: dateOnly(body.dateApplied, 'application date'),
    status,
    notes: text(body.notes, 2000),
  }
}

export function eventInput(body) {
  const title = text(body.title, 120)
  const applicationId = Number(body.applicationId)
  if (!title || !body.date || !applicationId) {
    throw fail(400, 'Title, date, and a related application are required.')
  }
  if (!EVENT_TYPES.includes(body.type)) throw fail(400, 'Choose a valid event type.')
  const medium = body.medium || 'Video call'
  if (!EVENT_MEDIUMS.includes(medium)) throw fail(400, 'Choose a valid medium.')
  const time = text(body.time, 5)
  if (time && !/^\d{2}:\d{2}$/.test(time)) throw fail(400, 'Enter a valid time.')
  return {
    applicationId,
    type: body.type,
    title,
    date: dateOnly(body.date, 'event date'),
    time,
    medium,
    notes: text(body.notes, 2000),
    completed: Boolean(body.completed),
  }
}

export function settingsInput(body) {
  const reminderLeadDays = Number(body.reminderLeadDays)
  if (!Number.isInteger(reminderLeadDays) || reminderLeadDays < 0 || reminderLeadDays > 3) {
    throw fail(400, 'Choose a valid reminder lead time.')
  }
  return {
    displayName: text(body.displayName, 40),
    emailReminders: Boolean(body.emailReminders),
    reminderLeadDays,
    showClosedApplications: body.showClosedApplications !== false,
  }
}
