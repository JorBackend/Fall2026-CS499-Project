function pad(value) {
  return String(value).padStart(2, '0')
}

export function asDate(value) {
  if (!value) return ''
  if (typeof value === 'string') return value.slice(0, 10)
  return `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}`
}

export function asStamp(value) {
  if (!value) return ''
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(value)) return value
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function asBool(value) {
  return value === true || value === 't' || value === 'true' || value === 1
}

export function applicationFromRow(row) {
  return {
    id: row.id,
    company: row.company,
    title: row.title,
    location: row.location,
    url: row.url,
    employmentType: row.employment_type,
    dateApplied: asDate(row.date_applied),
    status: row.status,
    notes: row.notes,
    createdAt: asStamp(row.created_at),
    updatedAt: asStamp(row.updated_at),
  }
}

export function eventFromRow(row) {
  return {
    id: row.id,
    applicationId: row.application_id,
    type: row.type,
    title: row.title,
    date: asDate(row.event_date),
    time: row.event_time || '',
    medium: row.medium || '',
    notes: row.notes || '',
    completed: asBool(row.completed),
  }
}

export function settingsFromRow(row) {
  return {
    displayName: row?.display_name ?? '',
    emailReminders: row ? asBool(row.email_reminders) : true,
    reminderLeadDays: row ? Number(row.reminder_lead_days) : 1,
    showClosedApplications: row ? asBool(row.show_closed_applications) : true,
  }
}
