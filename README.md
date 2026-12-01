<img width="606" height="452" alt="image" src="https://github.com/user-attachments/assets/dea46e8a-0f10-4058-90fc-9cb1293f6d63" /># Job Application Tracker

## Live Prototype URL

https://jorbackend.github.io/Fall2026-CS499-Project/

## Setup & Run Instructions

From the repository root:

```bash
npm install
npm run dev
```

`npm install` installs the React app and the API. `npm run dev` starts both:

- API: http://localhost:3001
- App: http://localhost:5173/Fall2026-CS499-Project/

The app path includes `/Fall2026-CS499-Project/` because that is the Vite `base` used for GitHub Pages. The dev server proxies `/api` to the API, so the browser talks to the backend through the same origin.

Locally, the API uses an embedded PostgreSQL database (PGlite) under `server/data` unless `DATABASE_URL` is set. The file is created on the first start and seeded with sample applications and events.

The deployed API uses a free Render Postgres database. `render.yaml` creates that database and the web service. The free database expires 30 days after it is created. Set `DATABASE_URL` to the Render external connection string if you want the local API to use the same online database.

Other commands, from `application-tracker`:

```bash
npm run build     # production build in dist/
npm run preview   # preview the production build
npm run deploy    # build and publish dist/ with gh-pages
```

From the repository root, `npm run deploy` does the same publish. It updates the `gh-pages` branch. GitHub Pages should serve that branch from the site root.

GitHub Pages hosts the React app. The production build calls https://job-tracker-api-1h09.onrender.com (`VITE_API_URL`), which reads and writes the Render Postgres database. The free API sleeps after 15 minutes and can take about a minute to wake. The page stays on the loading message while it retries.

## API and Database Overview

The Express API is in `server/src`. Routes live in `applications.js`, `events.js`, and `settings.js`. `schema.sql` creates the tables, and `seed.js` loads the sample search on first start. Requests that fail validation return `400` with `{ "error": "..." }`. Missing records return `404`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check that the API is running |
| GET | `/api/applications` | List applications |
| GET | `/api/applications/:id` | Read one application |
| POST | `/api/applications` | Add an application |
| PUT | `/api/applications/:id` | Replace an application's editable fields |
| PATCH | `/api/applications/:id` | Update status, notes, or other fields |
| DELETE | `/api/applications/:id` | Delete an application and its events |
| GET | `/api/events` | List interviews and follow-ups |
| POST | `/api/events` | Add an event |
| PUT | `/api/events/:id` | Replace an event |
| PATCH | `/api/events/:id` | Update completion or notes |
| DELETE | `/api/events/:id` | Delete an event |
| GET | `/api/settings` | Read the display name and reminder settings |
| PUT | `/api/settings` | Save settings |
| POST | `/api/reset` | Replace stored data with the sample search |

`applications` stores company, title, location, url, employment type, date applied, status, notes, and created/updated timestamps. Status values are Interested, Applied, Interviewing, Offer, Rejected, and Withdrawn.

`events` stores the related application, type, title, date, time, medium, notes, and whether it is completed. Deleting an application deletes its events. Types are Interview, Phone screen, Recruiter call, Final round, Follow-up, and Reminder.

`settings` stores one row: display name, reminder badges, reminder lead time, and whether rejected or withdrawn applications stay visible.

The React app loads those three resources on startup, then uses the same routes when a person adds, edits, deletes, changes a status, schedules a follow-up, or saves settings. Saving shows a confirmation. A failed request shows an error and leaves the form open. While the first load is in progress, the page says it is loading.

React Router switches between the dashboard (`/`), the application list (`/applications`), one application (`/applications/:id`), the calendar (`/calendar`), and settings (`/settings`). The profile control in the header is an icon that opens settings.

## Component Overview

The interface is a set of functional components under `application-tracker/src/components`. `App.jsx` loads the API data and renders the current route.

- **Navbar** links to Dashboard, Applications, Calendar, and Settings, plus a profile icon.
- **Dashboard** shows totals, the newest applications, and the next interviews or follow-ups.
- **ApplicationsView** searches and filters the full list, and can edit or delete a row.
- **ApplicationForm** adds or edits a company, role, location, posting URL, employment type, date, status, and notes.
- **ApplicationDetails** changes status, saves interview notes, schedules a follow-up, and edits or deletes the application.
- **CalendarView** shows a month grid. Choosing a day lists that day's events on the right.
- **EventForm** and **EventDetail** add events and update their status or notes.
- **SettingsView** changes the display name, reminder lead time, and whether rejected or withdrawn applications stay visible.
- **StatCard**, **StatusBadge**, **PageHeader**, and **Modal** are shared pieces used across those screens.

Sample records are defined in `application-tracker/src/data/mockData.js`. The API seeds the database from that module, using dates relative to the current day. The same module is the fallback when the API cannot be reached.

## Project Description

The Job Application Tracker is a web application that helps people organize their job and internship searches in one place. Applying to multiple positions can make it difficult to remember which companies have been contacted, when applications were submitted, what stage each application is in, and when to follow up. This application provides a central place to keep that information organized instead of relying on scattered notes, spreadsheets, or email searches.

Users will be able to add job applications, update their status as they move through the hiring process, record interview notes, and keep track of important dates. A dashboard will summarize their applications and highlight upcoming follow-ups or deadlines. The goal is to make the job search easier to manage and help users avoid missing important next steps.

## Target Users

The main target users are college students, recent graduates, and other job seekers who are applying to multiple positions at the same time. These users need a simple way to remember where they applied, prepare for interviews, and keep track of responses and follow-up dates. The application is designed for individual use rather than for recruiters or company hiring teams.

## Core Features

- **Add an application:** Users can save a company name, job title, location, job posting URL, application date, and notes.
- **View and search applications:** Users can see their saved applications in a list and search or filter them by company, job title, or status.
- **Update application status:** Users can move an application through stages such as Interested, Applied, Interviewing, Offer, Rejected, or Withdrawn.
- **Track interviews and follow-ups:** Users can record interview dates, follow-up reminders, and notes about conversations or next steps.
- **View a dashboard:** Users can see application totals by status and a list of upcoming follow-ups or interviews.
- **Edit or delete applications:** Users can update incorrect or outdated details and remove applications they no longer want to track.

## Project Scope

The essential scope is a working application that supports creating, viewing, editing, searching, filtering, and deleting job applications; updating application statuses; saving interview or follow-up information; and displaying a basic dashboard. The project will focus on a single user's application records and a clear, usable interface.

Optional features may include user account registration, email or browser notifications, resume-file uploads, importing applications from a spreadsheet, and integrations with job boards. These features are not required for the initial version and will only be considered if the core application is complete.

Potential challenges include designing a database structure that keeps application details and interview records organized, validating user input, handling dates correctly, and keeping dashboard totals consistent when an application changes status. The project is feasible within approximately eight weeks because its main workflows are limited and can be developed incrementally. The initial version will not automatically submit job applications or connect to external job-board services.

Milestone 3 connects the React interface to the Express API and the PostgreSQL database described above. Accounts are still out of scope. The interface is one person's application records.

## Initial UI Sketch

The wireframe below shows the planned dashboard and the main application form. It is a preliminary design and may change during development.

## Wireframe Link

Figma - https://www.figma.com/design/RZjgsdLLTHlxAmMKX9Oshq/Untitled?node-id=0-1&t=9bvO0QwvJHQtfnTd-1
<img width="606" height="450" alt="image" src="https://github.com/user-attachments/assets/0dd9ab48-442b-4de7-ad40-1e6fc2903a48" />
<img width="606" height="452" alt="image" src="https://github.com/user-attachments/assets/45ebe990-c7f0-4eab-be35-ecda5014e68a" />


The main navigation provides access to the dashboard, the full application list, the calendar, and settings. From the application list, users can open an application to view or edit its details. A form is used to add a new application or update an existing one. Interview and follow-up information is available from the application details and the calendar.

## Initial Data Requirements

- **Job applications:** Company name, job title, location, job posting URL, employment type, date applied, current status, notes, and created/updated timestamps.
- **Interviews and follow-ups:** Related application, event type, date and time, reminder or follow-up date, notes, and completion status.
- **Application status:** The current stage of an application, such as Interested, Applied, Interviewing, Offer, Rejected, or Withdrawn. These may be represented as predefined values rather than a separate database table.
- **Users (optional):** Account information if user authentication is added. If the initial version is limited to one local user, account management may be omitted.

The initial database design will likely use a job applications table and a related interviews/follow-ups table. A users table will only be necessary if authentication is included.
