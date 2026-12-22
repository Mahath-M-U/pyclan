import { useState } from 'react'
import { ArrowRight, BookOpenCheck, Clock, Compass, Layers, ListChecks, Target } from 'lucide-react'
import { PageMeta } from '../components/PageMeta'
import { RunExample } from '../components/RunExample'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import type { LayoutGroup } from '../layout/items'
import { navigate, pathParts, usePath } from '../lib/router'
import { LEVELS, MODULES, TRACKS, moduleById } from './modules'
import type { PathModule, Track } from './modules'
import './path.css'

const inTrack = (track: Track) => MODULES.filter((m) => m.track === track.id)

function Check({ module }: { module: PathModule }) {
  const [picked, setPicked] = useState<number | null>(null)
  const q = module.check
  return (
    <fieldset className="lesson-quiz path-check">
      <legend>{q.question}</legend>
      {q.options.map((o, j) => {
        const state = picked === null ? '' : j === q.answer ? ' is-right' : picked === j ? ' is-wrong' : ''
        return (
          <button key={o} type="button" className={`lesson-option${state}`} aria-pressed={picked === j} onClick={() => setPicked(j)}>
            {o}
          </button>
        )
      })}
      {picked !== null && (
        <p className={`lesson-why${picked === q.answer ? ' is-right' : ' is-wrong'}`} role="status">
          {picked === q.answer ? 'Right. ' : 'Not quite. '}
          {q.why}
        </p>
      )}
    </fieldset>
  )
}

function ModuleView({ module, onOpen }: { module: PathModule; onOpen: (id: string) => void }) {
  const track = TRACKS.find((t) => t.id === module.track)!
  const list = inTrack(track)
  const n = list.indexOf(module)
  const next = list[n + 1] ?? MODULES[MODULES.indexOf(module) + 1]
  return (
    <article className="path-module" aria-labelledby="path-module-title">
      <p className="path-eyebrow">
        <span>{track.label}</span>
        <span>Module {n + 1} of {list.length}</span>
        <span className={`path-level path-level-${module.level.toLowerCase()}`}>{module.level}</span>
        <span><Clock size={13} aria-hidden="true" /> About {module.minutes} minutes</span>
      </p>
      <h3 id="path-module-title">{module.title}</h3>
      <p className="path-goal">
        <Target size={17} aria-hidden="true" />
        <span><strong>You will be able to:</strong> {module.goal}</span>
      </p>

      <section className="path-section" aria-labelledby="path-steps-title">
        <h4 id="path-steps-title"><ListChecks size={16} aria-hidden="true" /> Step by step</h4>
        <ol className="path-steps">
          {module.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <section className="path-section" aria-labelledby="path-terms-title">
        <h4 id="path-terms-title"><BookOpenCheck size={16} aria-hidden="true" /> Key terms</h4>
        <dl className="path-terms">
          {module.terms.map((t) => (
            <div key={t.term}>
              <dt>{t.term}</dt>
              <dd>{t.meaning}</dd>
            </div>
          ))}
        </dl>
      </section>

      {module.example && (
        <section className="path-section" aria-labelledby="path-example-title">
          <h4 id="path-example-title">Try the example</h4>
          <RunExample code={module.example.code} output={module.example.output} shell={module.example.kind === 'shell'} note={module.example.note} />
        </section>
      )}

      <section className="path-section" aria-labelledby="path-check-title">
        <h4 id="path-check-title">Check yourself</h4>
        <Check key={module.id} module={module} />
      </section>

      <section className="path-section" aria-labelledby="path-practice-title">
        <h4 id="path-practice-title">Practise it in PyClan</h4>
        <ul className="path-practice">
          {module.practice.map((p) => (
            <li key={p.href}>
              <a href={p.href}>
                <span className="path-practice-name">{p.label}</span>
                <span className="path-practice-what">{p.what}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      {next && (
        <button type="button" className="button button-accent path-next" onClick={() => onOpen(next.id)}>
          Next: {next.title}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      )}
    </article>
  )
}

function Overview({ onOpen }: { onOpen: (id: string) => void }) {
  const total = MODULES.reduce((sum, m) => sum + m.minutes, 0)
  return (
    <div className="path-overview">
      <p className="gcp-section-lede">
        One guided path through the developer basics, in five tracks. Each module says what you will be able to do, explains its terms, gives you an example to run and a question to check yourself, then sends you to the hands-on page in PyClan. Follow the tracks in order, or start with the one you need.
      </p>
      <section aria-labelledby="path-levels-title">
        <h3 id="path-levels-title" className="lib-group-title"><Layers size={16} aria-hidden="true" /> Three levels in every track</h3>
        <ol className="path-levels">
          {LEVELS.map((l) => (
            <li key={l.level}>
              <span className={`path-level path-level-${l.level.toLowerCase()}`}>{l.level}</span>
              <span>{l.meaning}</span>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="path-tracks-title">
        <h3 id="path-tracks-title" className="lib-group-title">
          <Compass size={16} aria-hidden="true" /> Tracks, in the suggested order <span className="sim-count">{MODULES.length} modules · about {Math.round(total / 60)} hours</span>
        </h3>
        <ol className="path-tracks">
          {TRACKS.map((t, i) => {
            const mods = inTrack(t)
            return (
              <li key={t.id} className="path-track">
                <span className="path-track-n" aria-hidden="true">{i + 1}</span>
                <div className="path-track-body">
                  <h4>{t.label}</h4>
                  <p>{t.why}</p>
                  <ol className="path-track-mods">
                    {mods.map((m) => (
                      <li key={m.id}>
                        <button type="button" onClick={() => onOpen(m.id)}>
                          <span className={`path-dot path-level-${m.level.toLowerCase()}`} aria-hidden="true" />
                          {m.title}
                          <span className="visually-hidden">, {m.level}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
                <button type="button" className="button button-outline path-track-start" onClick={() => onOpen(mods[0].id)}>
                  Start {t.label}
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}

/** "Start learning": the guided path across Python, Git, cloud, AI and ERP. */
export function PathPage() {
  usePath()
  const selected = moduleById(pathParts()[1] ?? '')
  const groups: LayoutGroup[] = [
    { id: 'start', label: 'Start here', items: [{ id: 'all', label: 'How the path works' }] },
    ...TRACKS.map((t) => ({
      id: t.id,
      label: t.label,
      items: inTrack(t).map((m, i) => ({ id: m.id, label: `${i + 1}. ${m.title}` })),
    })),
  ]
  const open = (id: string) => navigate(id === 'all' ? '/start' : `/start/${id}`)

  return (
    <article className="path-page" aria-labelledby="path-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Start learning</p>
          <h1 id="path-title">Your developer learning path</h1>
        </div>
        <PageMeta topic="This learning path">
          Modules were written with AI and link to PyClan pages and official documentation. Python examples are run to check what they print.
        </PageMeta>
      </header>
      <h2 className="gcp-h2 visually-hidden">Modules</h2>
      <p className="path-count">
        <CountChip count={MODULES.length} noun="modules" /> <CountChip count={TRACKS.length} noun="tracks" />
      </p>
      <ItemLayout listLabel="Modules" groups={groups} selected={selected?.id ?? 'all'} onSelect={open}>
        {selected ? <ModuleView module={selected} onOpen={open} /> : <Overview onOpen={open} />}
      </ItemLayout>
    </article>
  )
}
