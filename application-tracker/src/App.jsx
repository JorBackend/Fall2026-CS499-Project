import { useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { del, get, patch, post, put } from './api'
import ApplicationDetails from './components/ApplicationDetails'
import ApplicationForm from './components/ApplicationForm'
import ApplicationsView from './components/ApplicationsView'
import CalendarView from './components/CalendarView'
import Dashboard from './components/Dashboard'
import EventForm from './components/EventForm'
import Modal from './components/Modal'
import Navbar from './components/Navbar'
import SettingsView from './components/SettingsView'
import {
  createEmptyApplication,
  createEmptyEvent,
  createInitialApplications,
  createInitialEvents,
  nextId,
} from './data/mockData'
import { nowStamp, startOfDay } from './utils/dates'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
const apiBase = import.meta.env.VITE_API_URL

async function reachApi() {
  const tries = apiBase ? 18 : 1
  let lastError
  for (let attempt = 0; attempt < tries; attempt += 1) {
    try {
      const health = await get('/api/health')
      if (!health?.ok) throw Object.assign(new Error('The tracker API is still waking.'), { offline: true })
      return
    } catch (error) {
      lastError = error
      if (!error.offline || attempt === tries - 1) throw error
      await new Promise((resolve) => setTimeout(resolve, 5000))
    }
  }
  throw lastError
}

const INITIAL_SETTINGS = {
  displayName: 'Jonathan',
  emailReminders: true,
  reminderLeadDays: 1,
  showClosedApplications: true,
}

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Tracker />
    </BrowserRouter>
  )
}

function Tracker() {
  const navigate = useNavigate()
  const location = useLocation()
  const today = useMemo(() => startOfDay(new Date()), [])
  const [applications, setApplications] = useState([])
  const [events, setEvents] = useState([])
  const [settings, setSettings] = useState(INITIAL_SETTINGS)
  const [source, setSource] = useState('loading')
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState(null)
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState(false)
  const [modal, setModal] = useState(null)
  const toastTimer = useRef(null)
  const settingsTimer = useRef(null)

  const visibleApplications = applications.filter(
    (application) =>
      settings.showClosedApplications || (application.status !== 'Rejected' && application.status !== 'Withdrawn'),
  )
  const visibleIds = new Set(visibleApplications.map((application) => application.id))
  const visibleEvents = events.filter((event) => visibleIds.has(event.applicationId))

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        await reachApi()
      } catch {
        if (ignore) return
        setApplications(createInitialApplications())
        setEvents(createInitialEvents())
        setSettings(INITIAL_SETTINGS)
        setSource('sample')
        setNotice({
          tone: 'info',
          text: 'The API is not reachable, so this page is using sample data. Start the backend to load and save records in the database.',
        })
        return
      }

      try {
        const [nextApplications, nextEvents, nextSettings] = await Promise.all([
          get('/api/applications'),
          get('/api/events'),
          get('/api/settings'),
        ])
        if (ignore) return
        setApplications(nextApplications)
        setEvents(nextEvents)
        setSettings(nextSettings)
        setSource('api')
      } catch (error) {
        if (ignore) return
        setLoadError(error.message || 'The tracker API could not be loaded.')
        setSource('error')
      }
    }

    load()
    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    return () => {
      clearTimeout(toastTimer.current)
      clearTimeout(settingsTimer.current)
    }
  }, [])

  function flash(text, tone = 'success') {
    setToast({ text, tone })
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 3200)
  }

  function returnPath() {
    if (location.pathname.startsWith('/applications/')) return location.state?.from || '/applications'
    return location.pathname
  }

  function openApplication(id) {
    navigate(`/applications/${id}`, { state: { from: returnPath() } })
  }

  function openEvent(id) {
    navigate(`/calendar?event=${id}`)
  }

  function updateSettings(changes) {
    const next = { ...settings, ...changes }
    setSettings(next)
    if (source !== 'api') return
    clearTimeout(settingsTimer.current)
    settingsTimer.current = setTimeout(() => {
      put('/api/settings', next)
        .then(() => flash('Settings saved.'))
        .catch((error) => flash(error.message || 'Settings could not be saved.', 'error'))
    }, 450)
  }

  async function saveApplication(data) {
    const message = data.id ? 'Application updated.' : 'Application added.'
    if (source === 'api') {
      setBusy(true)
      try {
        const saved = data.id ? await put(`/api/applications/${data.id}`, data) : await post('/api/applications', data)
        setApplications((current) =>
          data.id ? current.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...current],
        )
        if (!data.id) navigate(`/applications/${saved.id}`, { state: { from: returnPath() } })
        setModal(null)
        flash(message)
      } catch (error) {
        flash(error.message || 'The request failed.', 'error')
      } finally {
        setBusy(false)
      }
      return
    }

    if (data.id) {
      setApplications((current) =>
        current.map((application) =>
          application.id === data.id ? { ...application, ...data, updatedAt: nowStamp() } : application,
        ),
      )
    } else {
      const id = nextId(applications)
      const stamp = nowStamp()
      setApplications((current) => [{ ...data, id, createdAt: stamp, updatedAt: stamp }, ...current])
      navigate(`/applications/${id}`, { state: { from: returnPath() } })
    }
    setModal(null)
    flash(message)
  }

  async function updateApplication(id, changes, message) {
    const previous = applications.find((application) => application.id === id)
    setApplications((current) =>
      current.map((application) =>
        application.id === id ? { ...application, ...changes, updatedAt: nowStamp() } : application,
      ),
    )
    if (source !== 'api') {
      if (message) flash(message)
      return true
    }

    setBusy(true)
    try {
      const saved = await patch(`/api/applications/${id}`, changes)
      setApplications((current) => current.map((application) => (application.id === id ? saved : application)))
      if (message) flash(message)
      return true
    } catch (error) {
      if (previous) {
        setApplications((current) => current.map((application) => (application.id === id ? previous : application)))
      }
      flash(error.message || 'The request failed.', 'error')
      return false
    } finally {
      setBusy(false)
    }
  }

  async function deleteApplication(id) {
    const goBack = location.pathname === `/applications/${id}`
    const back = location.state?.from || '/applications'
    const finish = () => {
      setApplications((current) => current.filter((application) => application.id !== id))
      setEvents((current) => current.filter((event) => event.applicationId !== id))
      setModal(null)
      if (goBack) navigate(back)
    }

    if (source === 'api') {
      setBusy(true)
      try {
        await del(`/api/applications/${id}`)
        finish()
        flash('Application deleted.')
      } catch (error) {
        flash(error.message || 'The request failed.', 'error')
      } finally {
        setBusy(false)
      }
      return
    }

    finish()
    flash('Application deleted.')
  }

  async function saveEvent(data) {
    const payload = {
      ...data,
      applicationId: Number(data.applicationId),
      title: data.title.trim(),
      notes: data.notes.trim(),
      completed: Boolean(data.completed),
    }
    const message = data.id ? 'Event updated.' : 'Event added.'

    if (source === 'api') {
      setBusy(true)
      try {
        const saved = data.id ? await put(`/api/events/${data.id}`, payload) : await post('/api/events', payload)
        setEvents((current) =>
          data.id ? current.map((event) => (event.id === saved.id ? saved : event)) : [...current, saved],
        )
        setModal(null)
        navigate(`/calendar?event=${saved.id}`)
        flash(message)
      } catch (error) {
        flash(error.message || 'The request failed.', 'error')
      } finally {
        setBusy(false)
      }
      return
    }

    if (data.id) {
      setEvents((current) => current.map((event) => (event.id === data.id ? { ...event, ...payload } : event)))
      navigate(`/calendar?event=${data.id}`)
    } else {
      const id = nextId(events)
      setEvents((current) => [...current, { ...payload, id }])
      navigate(`/calendar?event=${id}`)
    }
    setModal(null)
    flash(message)
  }

  async function updateEvent(id, changes) {
    const message =
      changes.notes !== undefined
        ? ''
        : changes.completed
          ? 'Event marked complete.'
          : changes.completed === false
            ? 'Event reopened.'
            : 'Event updated.'

    const previous = events.find((event) => event.id === id)
    setEvents((current) => current.map((event) => (event.id === id ? { ...event, ...changes } : event)))
    if (source !== 'api') {
      if (message) flash(message)
      return true
    }

    setBusy(true)
    try {
      const saved = await patch(`/api/events/${id}`, changes)
      setEvents((current) => current.map((event) => (event.id === id ? saved : event)))
      if (message) flash(message)
      return true
    } catch (error) {
      if (previous) setEvents((current) => current.map((event) => (event.id === id ? previous : event)))
      flash(error.message || 'The request failed.', 'error')
      return false
    } finally {
      setBusy(false)
    }
  }

  async function deleteEvent(id) {
    const finish = () => {
      setEvents((current) => current.filter((event) => event.id !== id))
      setModal(null)
      if (location.pathname === '/calendar' && new URLSearchParams(location.search).get('event') === String(id)) {
        navigate('/calendar', { replace: true })
      }
    }

    if (source === 'api') {
      setBusy(true)
      try {
        await del(`/api/events/${id}`)
        finish()
        flash('Event deleted.')
      } catch (error) {
        flash(error.message || 'The request failed.', 'error')
      } finally {
        setBusy(false)
      }
      return
    }

    finish()
    flash('Event deleted.')
  }

  async function addFollowUp(application, date) {
    const draft = {
      applicationId: application.id,
      type: 'Follow-up',
      title: `Follow-up with ${application.company}`,
      date,
      time: '',
      medium: 'Reminder',
      notes: '',
      completed: false,
    }

    if (source === 'api') {
      setBusy(true)
      try {
        const saved = await post('/api/events', draft)
        setEvents((current) => [...current, saved])
        flash('Follow-up scheduled.')
        return true
      } catch (error) {
        flash(error.message || 'The request failed.', 'error')
        return false
      } finally {
        setBusy(false)
      }
    }

    setEvents((current) => [...current, { ...draft, id: nextId(events) }])
    flash('Follow-up scheduled.')
    return true
  }

  function requestDeleteApplication(application) {
    setModal({
      type: 'confirm',
      title: 'Delete application',
      message: `Remove ${application.company} / ${application.title}? Interviews and follow-ups linked to it will be removed too.`,
      confirmLabel: 'Delete',
      tone: 'danger',
      onConfirm: () => deleteApplication(application.id),
    })
  }

  function requestDeleteEvent(event) {
    setModal({
      type: 'confirm',
      title: 'Delete event',
      message: `Remove "${event.title}"?`,
      confirmLabel: 'Delete',
      tone: 'danger',
      onConfirm: () => deleteEvent(event.id),
    })
  }

  function requestReset() {
    setModal({
      type: 'confirm',
      title: 'Restore sample data',
      message: 'This replaces current applications and events with the original sample search.',
      confirmLabel: 'Restore',
      tone: 'primary',
      onConfirm: restoreSample,
    })
  }

  async function restoreSample() {
    clearTimeout(settingsTimer.current)
    if (source === 'api') {
      setBusy(true)
      try {
        const data = await post('/api/reset')
        setApplications(data.applications)
        setEvents(data.events)
        setSettings(data.settings)
        setModal(null)
        navigate('/')
        flash('Sample data restored.')
      } catch (error) {
        flash(error.message || 'The request failed.', 'error')
      } finally {
        setBusy(false)
      }
      return
    }

    setApplications(createInitialApplications())
    setEvents(createInitialEvents())
    setSettings(INITIAL_SETTINGS)
    setModal(null)
    navigate('/')
    flash('Sample data restored.')
  }

  const ready = source === 'api' || source === 'sample'

  return (
    <div className="app">
      <Navbar displayName={settings.displayName} />
      <main className="page">
        {notice && (
          <div className={`banner ${notice.tone}`} role="status">
            <p>{notice.text}</p>
            <button type="button" className="banner-dismiss" onClick={() => setNotice(null)} aria-label="Dismiss notice">
              ×
            </button>
          </div>
        )}
        {source === 'loading' && (
          <div className="empty-panel panel">
            <h2>Loading your applications...</h2>
            <p>{apiBase ? 'Waking the free API. This can take a minute.' : 'Checking the tracker API.'}</p>
          </div>
        )}
        {source === 'error' && (
          <div className="empty-panel panel">
            <h2>The applications could not be loaded.</h2>
            <p>{loadError}</p>
            <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        )}
        {ready && (
          <Routes>
            <Route
              path="/"
              element={
                <Dashboard
                  applications={visibleApplications}
                  events={visibleEvents}
                  today={today}
                  settings={settings}
                  onAdd={() => setModal({ type: 'application', mode: 'create' })}
                  onOpenApplication={openApplication}
                  onOpenAll={() => navigate('/applications')}
                  onOpenEvent={openEvent}
                />
              }
            />
            <Route
              path="/applications"
              element={
                <ApplicationsView
                  applications={visibleApplications}
                  onAdd={() => setModal({ type: 'application', mode: 'create' })}
                  onOpen={openApplication}
                  onEdit={(application) => setModal({ type: 'application', mode: 'edit', application })}
                  onDelete={requestDeleteApplication}
                />
              }
            />
            <Route
              path="/applications/:id"
              element={
                <DetailsRoute
                  applications={applications}
                  events={events}
                  today={today}
                  onStatus={(id, status) => updateApplication(id, { status }, 'Status updated.')}
                  onSaveNotes={(id, notes) => updateApplication(id, { notes })}
                  onEdit={(application) => setModal({ type: 'application', mode: 'edit', application })}
                  onDelete={requestDeleteApplication}
                  onAddEvent={(application) =>
                    setModal({
                      type: 'event',
                      mode: 'create',
                      draft: createEmptyEvent({
                        applicationId: application.id,
                        title: `${application.company} follow-up`,
                        type: 'Follow-up',
                        medium: 'Reminder',
                      }),
                    })
                  }
                  onScheduleFollowUp={addFollowUp}
                  onUpdateEvent={updateEvent}
                  onOpenEvent={openEvent}
                />
              }
            />
            <Route
              path="/calendar"
              element={
                <CalendarRoute
                  applications={visibleApplications}
                  events={visibleEvents}
                  today={today}
                  settings={settings}
                  onAddEvent={(date) => setModal({ type: 'event', mode: 'create', draft: createEmptyEvent({ date }) })}
                  onEditEvent={(event) => setModal({ type: 'event', mode: 'edit', event })}
                  onDeleteEvent={requestDeleteEvent}
                  onUpdateEvent={updateEvent}
                  onOpenApplication={openApplication}
                />
              }
            />
            <Route
              path="/settings"
              element={
                <SettingsView
                  settings={settings}
                  applicationCount={visibleApplications.length}
                  eventCount={visibleEvents.length}
                  onChange={updateSettings}
                  onReset={requestReset}
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>

      {toast && (
        <div className={`toast ${toast.tone}`} role={toast.tone === 'error' ? 'alert' : 'status'}>
          {toast.text}
        </div>
      )}

      {modal?.type === 'application' && (
        <Modal title={modal.mode === 'edit' ? 'Edit application' : 'Add application'} onClose={() => setModal(null)}>
          <ApplicationForm
            initial={modal.application ?? createEmptyApplication()}
            pending={busy}
            onSubmit={saveApplication}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}
      {modal?.type === 'event' && (
        <Modal title={modal.mode === 'edit' ? 'Edit event' : 'Add event'} onClose={() => setModal(null)}>
          <EventForm
            initial={modal.event ?? modal.draft ?? createEmptyEvent()}
            applications={applications}
            pending={busy}
            onSubmit={saveEvent}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}
      {modal?.type === 'confirm' && (
        <Modal title={modal.title} onClose={() => setModal(null)} size="narrow">
          <div className="modal-body">
            <p className="confirm-copy">{modal.message}</p>
            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={() => setModal(null)} disabled={busy}>
                Cancel
              </button>
              <button
                type="button"
                className={modal.tone === 'danger' ? 'btn-danger' : 'btn-primary'}
                disabled={busy}
                onClick={modal.onConfirm}
              >
                {busy ? 'Working...' : modal.confirmLabel}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function DetailsRoute({
  applications,
  events,
  today,
  onStatus,
  onSaveNotes,
  onEdit,
  onDelete,
  onAddEvent,
  onScheduleFollowUp,
  onUpdateEvent,
  onOpenEvent,
}) {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const application = applications.find((item) => item.id === Number(id)) ?? null

  if (!application) {
    return (
      <div className="empty-panel panel">
        <h2>That application is no longer available.</h2>
        <button type="button" className="btn-primary" onClick={() => navigate('/applications')}>
          Back to applications
        </button>
      </div>
    )
  }

  const from = location.state?.from || '/applications'
  const returnLabel = from === '/' ? 'dashboard' : from.replace(/^\//, '').split('/')[0]

  return (
    <ApplicationDetails
      key={application.id}
      application={application}
      events={events.filter((event) => event.applicationId === application.id)}
      today={today}
      returnLabel={returnLabel}
      onBack={() => navigate(from)}
      onStatus={(status) => onStatus(application.id, status)}
      onSaveNotes={(notes) => onSaveNotes(application.id, notes)}
      onEdit={() => onEdit(application)}
      onDelete={() => onDelete(application)}
      onAddEvent={() => onAddEvent(application)}
      onScheduleFollowUp={(date) => onScheduleFollowUp(application, date)}
      onUpdateEvent={onUpdateEvent}
      onOpenEvent={onOpenEvent}
    />
  )
}

function CalendarRoute(props) {
  const [params] = useSearchParams()
  const focusedEventId = Number(params.get('event')) || null
  return <CalendarView key={focusedEventId ?? 'calendar'} focusedEventId={focusedEventId} {...props} />
}
