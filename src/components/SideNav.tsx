import type { Route } from '../lib/useHashRoute'
import { cheatSections } from '../data/cheatsheet'

interface SideNavProps {
  route: Route
}

function NavIcon({ name }: { name: 'sheet' | 'cloud' | 'blocks' }) {
  const paths = {
    sheet: <path d="M5 2.5h7l3.5 3.5v11.5h-10.5zM12 2.5V6h3.5M7.5 10h5M7.5 13h5" />,
    cloud: <path d="M6 15.5a3.5 3.5 0 0 1-.4-7 4.5 4.5 0 0 1 8.7-.8 3.4 3.4 0 0 1 .2 7.8z" />,
    blocks: <path d="M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3zM14 11v6M11 14h6" />,
  }
  return (
    <svg className="sidenav-icon" viewBox="0 0 20 20" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

export function SideNav({ route }: SideNavProps) {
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

    </aside>
  )
}
