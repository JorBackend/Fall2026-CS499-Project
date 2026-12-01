import cors from 'cors'
import express from 'express'
import applications from './applications.js'
import { asyncRoute } from './asyncRoute.js'
import { getDb } from './db.js'
import events from './events.js'
import { resetDatabase } from './seed.js'
import settings from './settings.js'

const app = express()
app.use(cors())
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (req, res) => {
  res.json({ ok: true })
})

app.use('/api/applications', applications)
app.use('/api/events', events)
app.use('/api/settings', settings)

app.post('/api/reset', asyncRoute(async (req, res) => {
  const db = await getDb()
  res.json(await resetDatabase(db))
}))

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found.' })
})

app.use((error, req, res, next) => {
  if (res.headersSent) {
    next(error)
    return
  }
  const status = error.status || 500
  if (status >= 500) console.error(error)
  res.status(status).json({ error: status >= 500 ? 'Something went wrong.' : error.message })
})

const port = Number(process.env.PORT) || 3001
await getDb()
app.listen(port, '0.0.0.0', () => {
  console.log(`API listening on http://localhost:${port}`)
})
