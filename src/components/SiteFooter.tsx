import { ArrowRight } from 'lucide-react'
import { BrandMark } from './BrandMark'
import { FEATURES } from '../config/features'
import { NAV_GROUPS } from '../config/sections'
import { routeHref } from '../lib/router'

const YEAR = new Date().getFullYear()

const COLUMNS: { title: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  {
    title: 'Learn',
    links: [
      ...NAV_GROUPS.flatMap((g) =>
        g.items.map((i) => ({ label: i.badge ? `${i.label} (${i.badge.toLowerCase()})` : i.label, href: routeHref(i.route) })),
      ),
      { label: 'All courses', href: '/learn' },
      { label: 'Agent skills', href: '/skills' },
      { label: 'Agents', href: '/agents' },
      { label: 'Glossary', href: '/glossary' },
      { label: 'Compare platforms', href: '/compare' },
      ...(FEATURES.savedCourses ? [{ label: 'Saved courses', href: '/saved' }] : []),
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy policy', href: '/privacy' },
      { label: 'Cookies and storage', href: '/cookies' },
      { label: 'Terms of use', href: '/terms' },
      { label: 'Copyright and licence', href: '/copyright' },
      { label: 'Trademarks and affiliations', href: '/trademarks' },
      { label: 'Accessibility', href: '/accessibility' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="footer-main">
        <div className="footer-brand">
          <a className="footer-crest" href="/" aria-label="PyClan home">
            <BrandMark placement="footer" />
          </a>
          <div>
            <p className="footer-name brand-word">PyClan</p>
            <p>
              A free, open-source place to learn Python, Git, cloud and enterprise systems by doing. No
              account, no tracking, no ads.
            </p>
            <pre className="footer-prompt">
              <span aria-hidden="true">
                <span className="tok-comment">&gt;&gt;&gt;</span> <span className="tok-keyword">from</span>{' '}
                <span className="tok-number">pyclan</span> <span className="tok-keyword">import</span>{' '}
                <span className="tok-builtin">home</span>
                {'\n'}
                <span className="tok-comment">&gt;&gt;&gt;</span>{' '}
              </span>
              <a href="/" aria-label="home, go to the home page" title="Go to the home page">
                <span className="footer-prompt-call">home</span>
                <ArrowRight size={13} aria-hidden="true" />
              </a>
            </pre>
          </div>
        </div>

        {COLUMNS.map((column) => (
          <nav className={`footer-col footer-col-${column.title.toLowerCase()}`} key={column.title} aria-label={column.title}>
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
        <p>
          © {YEAR} PyClan. Content is AI-generated and may contain mistakes; check the official docs.{' '}
          <a className="footer-bar-link" href="/terms">
            About AI content
          </a>
        </p>
        <p>
          Code: MIT. Content: CC0 1.0. Icons: Lucide (ISC).{' '}
          <a className="footer-bar-link" href="/copyright">
            Licences
          </a>
        </p>
        <p>
          Python is a registered trademark of the Python Software Foundation. Other names and logos belong to their owners. No affiliation or endorsement.{' '}
          <a className="footer-bar-link" href="/trademarks">
            Trademarks
          </a>
        </p>
      </div>
    </footer>
  )
}
