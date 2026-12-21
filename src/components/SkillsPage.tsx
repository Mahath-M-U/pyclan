import { useState } from 'react'
import { SKILL_AREAS } from '../data/skills'
import type { SkillLevel } from '../data/skills'
import { AiNotice } from './AiNotice'

const LEVELS: SkillLevel[] = ['Foundation', 'Working', 'Advanced']

/** The common skills of a working Python developer, with practice to do without AI. */
export function SkillsPage({ query }: { query: string }) {
  const [levels, setLevels] = useState<Set<SkillLevel>>(new Set(LEVELS))
  const [confident, setConfident] = useState<Set<string>>(new Set())
  const q = query.trim().toLowerCase()
  const total = SKILL_AREAS.reduce((n, a) => n + a.skills.length, 0)

  const toggleLevel = (l: SkillLevel) =>
    setLevels((s) => {
      const next = new Set(s)
      if (next.has(l) && next.size > 1) next.delete(l)
      else next.add(l)
      return next
    })

  const areas = SKILL_AREAS.map((a) => ({
    ...a,
    skills: a.skills.filter((s) => levels.has(s.level) && (!q || [s.title, ...s.canDo, s.practice].join(' ').toLowerCase().includes(q))),
  })).filter((a) => a.skills.length)

  return (
    <article className="skills" aria-labelledby="skills-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Skills</p>
          <h1 id="skills-title">Skills of a working Python developer</h1>
          <p className="page-lede">
            The common skills, from the language itself to shipping and running services. Each says what having it looks like, gives an exercise to do on your own without an AI assistant, and links to practice on this site and to the official documentation.
          </p>
        </div>
      </header>
      <AiNotice topic="This list" />

      <div className="skills-bar">
        <div className="chip-row" role="group" aria-label="Levels shown">
          {LEVELS.map((l) => (
            <button key={l} type="button" className="chip" aria-pressed={levels.has(l)} onClick={() => toggleLevel(l)}>
              {l}
            </button>
          ))}
        </div>
        <p className="sim-note" aria-live="polite">
          You marked {confident.size} of {total} as confident. This is not saved: it clears when you leave the page.
        </p>
      </div>

      {areas.length === 0 && <p className="empty-state">No skills match “{query}”.</p>}

      {areas.map((a) => (
        <section key={a.id} aria-labelledby={`sk-${a.id}`} className="skills-area">
          <h2 id={`sk-${a.id}`} className="gcp-h2">
            {a.title}
          </h2>
          <p className="gcp-section-lede">{a.summary}</p>
          <div className="sap-ideas">
            {a.skills.map((s) => (
              <article key={s.id} className="gcp-pattern skill-card">
                <p className="sim-inspect-cat">{s.level}</p>
                <h3>{s.title}</h3>
                <p className="skill-sub">You can:</p>
                <ul className="sap-list">
                  {s.canDo.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
                <div className="skill-practice">
                  <p className="skill-sub">Practise without AI</p>
                  <p>{s.practice}</p>
                </div>
                {(s.onSite.length > 0 || s.docs.length > 0) && (
                  <ul className="skill-links">
                    {s.onSite.map((l) => (
                      <li key={l.href + l.label}>
                        <a href={l.href}>{l.label}</a>
                      </li>
                    ))}
                    {s.docs.map((d) => (
                      <li key={d.url}>
                        <a href={d.url} target="_blank" rel="noreferrer">
                          {d.label}
                          <span className="visually-hidden"> (opens in a new tab)</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
                <label className="skill-confident">
                  <input
                    type="checkbox"
                    checked={confident.has(s.id)}
                    onChange={() =>
                      setConfident((c) => {
                        const next = new Set(c)
                        if (next.has(s.id)) next.delete(s.id)
                        else next.add(s.id)
                        return next
                      })
                    }
                  />
                  I can do this without help
                </label>
              </article>
            ))}
          </div>
        </section>
      ))}
    </article>
  )
}
