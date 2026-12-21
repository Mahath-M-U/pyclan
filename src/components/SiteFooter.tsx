import { BrandMark } from './BrandMark'
import { FEATURES } from '../config/features'
import { ISSUES_URL, REPO_URL } from '../data/legal'

const YEAR = new Date().getFullYear()

const COLUMNS: { title: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  {
    title: 'Learn',
    links: [
      { label: 'Python cheat sheet', href: '#/cheatsheet' },
      { label: 'All courses', href: '#/courses' },
      ...(FEATURES.savedCourses ? [{ label: 'Saved courses', href: '#/saved' }] : []),
      { label: 'Google Cloud (soon)', href: '#/gcp' },
      { label: 'SAP (soon)', href: '#/sap' },
    ],
  },
  {
    title: 'Community',
    links: [
      { label: 'Source code on GitHub', href: REPO_URL, external: true },
      { label: 'Report a problem', href: ISSUES_URL, external: true },
      { label: 'Suggest a topic', href: ISSUES_URL, external: true },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy policy', href: '#/privacy' },
      { label: 'Cookies and storage', href: '#/cookies' },
      { label: 'Terms of use', href: '#/terms' },
      { label: 'Copyright and trademarks', href: '#/copyright' },
      { label: 'Accessibility', href: '#/accessibility' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="footer-main">
        <div className="footer-brand">
          <a className="footer-crest" href="#/" aria-label="PyClan home">
            <BrandMark size={96} variant="large" />
          </a>
          <div>
            <p className="footer-name">PyClan</p>
            <p>
              A free, open-source place to learn Python, one small win at a time. No account, no
              tracking, no ads.
            </p>
            <pre className="footer-prompt" aria-hidden="true">
              <span className="tok-comment">&gt;&gt;&gt;</span> <span className="tok-keyword">import</span>{' '}
              this
            </pre>
          </div>
        </div>

        {COLUMNS.map((column) => (
          <nav className="footer-col" key={column.title} aria-label={column.title}>
            <h2>{column.title}</h2>
            <ul>
              {column.links.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    {...(link.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                  >
                    {link.label}
                    {link.external && (
                      <span className="footer-ext" aria-hidden="true">
                        ↗
                      </span>
                    )}
                    {link.external && <span className="visually-hidden"> (opens in a new tab)</span>}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="footer-bar">
        <p>© {YEAR} PyClan. Original lessons and examples.</p>
        <p>
          Python and the Python logos are trademarks of the Python Software Foundation. PyClan is an
          independent project, not affiliated with the PSF, Google or SAP.
        </p>
      </div>
    </footer>
  )
}
