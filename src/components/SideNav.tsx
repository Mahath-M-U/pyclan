import type { Route } from '../lib/useHashRoute'
import { cheatSections } from '../data/cheatsheet'

interface SideNavProps {
  route: Route
  courseCount: number
  savedCount: number
}

function NavIcon({ name }: { name: 'sheet' | 'cloud' | 'blocks' | 'grid' | 'bookmark' }) {
  const paths = {
    sheet: <path d="M5 2.5h7l3.5 3.5v11.5h-10.5zM12 2.5V6h3.5M7.5 10h5M7.5 13h5" />,
    cloud: <path d="M6 15.5a3.5 3.5 0 0 1-.4-7 4.5 4.5 0 0 1 8.7-.8 3.4 3.4 0 0 1 .2 7.8z" />,
    blocks: <path d="M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3zM14 11v6M11 14h6" />,
    grid: (
      <path d="M3.5 3.5h5v5h-5zM11.5 3.5h5v5h-5zM3.5 11.5h5v5h-5zM11.5 11.5h5v5h-5z" />
    ),
    bookmark: <path d="M5.5 3.5h9a1 1 0 0 1 1 1v12l-5.5-3.6-5.5 3.6v-12a1 1 0 0 1 1-1Z" />,
  }
  return (
    <svg className="sidenav-icon" viewBox="0 0 20 20" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

export function SideNav({ route, courseCount, savedCount }: SideNavProps) {
  const current = (target: Route) => (route === target ? 'page' : undefined)

  return (
    <aside className="sidenav" aria-label="Sections">
      <nav aria-labelledby="sidenav-learn">
        <p className="sidenav-label" id="sidenav-learn">
          Learn
        </p>
        <ul className="sidenav-list">
          <li>
            <a className="sidenav-link" href="#/cheatsheet" aria-current={current('cheatsheet')}>
              <NavIcon name="sheet" />
              Python cheat sheet
            </a>
            {route === 'cheatsheet' && (
              <ol className="sidenav-toc" aria-label="On this page">
                {cheatSections.map((section) => (
                  <li key={section.id}>
                    <a href={`#cs-${section.id}`}>{section.title}</a>
                  </li>
                ))}
              </ol>
            )}
          </li>
          <li>
            <a className="sidenav-link" href="#/gcp" aria-current={current('gcp')}>
              <NavIcon name="cloud" />
              Google Cloud
              <span className="sidenav-badge">Soon</span>
            </a>
          </li>
          <li>
            <a className="sidenav-link" href="#/sap" aria-current={current('sap')}>
              <NavIcon name="blocks" />
              SAP
              <span className="sidenav-badge">Soon</span>
            </a>
          </li>
        </ul>
      </nav>

      <nav aria-labelledby="sidenav-courses">
        <p className="sidenav-label" id="sidenav-courses">
          Courses
        </p>
        <ul className="sidenav-list">
          <li>
            <a className="sidenav-link" href="#/courses" aria-current={current('courses')}>
              <NavIcon name="grid" />
              All courses
              <span className="sidenav-count">{courseCount}</span>
            </a>
          </li>
          <li>
            <a className="sidenav-link" href="#/saved" aria-current={current('saved')}>
              <NavIcon name="bookmark" />
              Saved
              <span className="sidenav-count" key={savedCount}>
                {savedCount}
              </span>
            </a>
          </li>
        </ul>
      </nav>
    </aside>
  )
}
