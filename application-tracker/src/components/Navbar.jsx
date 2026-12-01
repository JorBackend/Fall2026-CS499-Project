import { NavLink } from 'react-router-dom'
import Icon from './Icon'

const LINKS = [
  ['/', 'Dashboard', true],
  ['/applications', 'Applications', false],
  ['/calendar', 'Calendar', false],
  ['/settings', 'Settings', false],
]

export default function Navbar({ displayName }) {
  const name = displayName.trim() || 'You'

  return (
    <header className="navbar">
      <NavLink to="/" end className="brand">
        Job Application Tracker
      </NavLink>
      <div className="nav-right">
        <nav className="nav-links" aria-label="Primary">
          {LINKS.map(([to, label, end]) => (
            <NavLink key={to} to={to} end={end}>
              {label}
            </NavLink>
          ))}
        </nav>
        <NavLink to="/settings" className="profile-link" aria-label={`Profile settings for ${name}`} title={name}>
          <Icon name="user" />
        </NavLink>
      </div>
    </header>
  )
}
