import type { Category, CategoryId, Level } from '../data/courses'
import { BrandMark } from './BrandMark'

interface SiteFooterProps {
  categories: Category[]
  onCategoryPick: (id: CategoryId) => void
  onLevelPick: (level: Level) => void
  onShowSaved: () => void
}

const REPO_URL = 'https://github.com/Mahath-M-U/pyclan'
const YEAR = new Date().getFullYear()

export function SiteFooter({ categories, onCategoryPick, onLevelPick, onShowSaved }: SiteFooterProps) {
  return (
    <footer className="footer" id="about">
      <div className="footer-main">
        <div className="footer-brand">
          <a className="footer-crest" href="#" aria-label="PyClan home">
            <BrandMark size={112} variant="crest" />
          </a>
          <p>
            Short, hands-on Python courses for people who are just starting out. Read a little,
            run a little, and build something of your own.
          </p>
          <pre className="footer-prompt" aria-hidden="true">
            <span className="tok-comment">&gt;&gt;&gt;</span> <span className="tok-keyword">import</span> this
          </pre>
        </div>

        <nav className="footer-col" aria-labelledby="footer-topics">
          <h2 id="footer-topics">Topics</h2>
          <ul>
            {categories.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => onCategoryPick(item.id)}>
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <nav className="footer-col" aria-labelledby="footer-levels">
          <h2 id="footer-levels">Levels</h2>
          <ul>
            {(['Beginner', 'Intermediate', 'Advanced'] as Level[]).map((item) => (
              <li key={item}>
                <button type="button" onClick={() => onLevelPick(item)}>
                  {item}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <nav className="footer-col" aria-labelledby="footer-pyclan">
          <h2 id="footer-pyclan">PyClan</h2>
          <ul>
            <li>
              <a href="#/learn/hello-python">Start the first course</a>
            </li>
            <li>
              <button type="button" onClick={onShowSaved}>
                Your saved courses
              </button>
            </li>
            <li>
              <a href={REPO_URL} target="_blank" rel="noreferrer">
                Source on GitHub
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <div className="footer-bar">
        <span>© {YEAR} PyClan</span>
        <span>Learn Python, one small win at a time.</span>
      </div>
    </footer>
  )
}
