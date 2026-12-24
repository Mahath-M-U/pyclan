import { useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowRight, Pause, Play, SlidersHorizontal } from 'lucide-react'
import { PageMeta } from '../components/PageMeta'
import { CountChip } from '../layout/ItemLayout'
import { hrefOf, lessonsFor, modulesFor, trackOf } from './course'
import { PyxpOrb } from './PyxpOrb'
import { ModuleCard } from './ModuleCard'
import { TOPICS, TRACKS, moduleById } from './modules'
import type { PathModule, Topic } from './modules'
import { PathMap } from './PathMap'
import type { Link } from './PathMap'
import { ALL_TOPICS, clearProgress, finished } from './progress'
import type { Journey } from './progress'
import { TopicIcon, TrackTile } from './TopicIcon'

/** Every topic, with the ones that count towards the score lit and the rest greyed out. */
function PlanChips({ topics }: { topics: Topic[] }) {
  return (
    <ul className="path-plan" aria-label="Topics that count towards your score">
      {ALL_TOPICS.map((t) => {
        const on = topics.includes(t)
        return (
          <li key={t} className={on ? 'is-on' : undefined}>
            <TopicIcon id={t} size={14} />
            {TOPICS.find((x) => x.id === t)!.label}
            {!on && <span className="visually-hidden">, not in your plan</span>}
          </li>
        )
      })}
    </ul>
  )
}

function Clear() {
  const [sure, setSure] = useState(false)
  return sure ? (
    <p className="lp-clear" role="group" aria-label="Clear my progress">
      <span role="status">This sets your score to 0 and cannot be undone. Your plan stays.</span>
      <button
        type="button"
        className="button button-outline"
        onClick={() => {
          clearProgress()
          setSure(false)
        }}
      >
        Yes, clear it
      </button>
      <button type="button" className="button button-outline" onClick={() => setSure(false)}>
        Keep it
      </button>
    </p>
  ) : (
    <button type="button" className="text-button" onClick={() => setSure(true)}>
      Clear my progress
    </button>
  )
}

function HeroAmbient() {
  const [paused, setPaused] = useState(false)
  const label = paused ? 'Resume background animation' : 'Pause background animation'
  return (
    <>
      <div className="path-hero-ambient" data-paused={paused || undefined} aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <button
        type="button"
        className="path-hero-motion"
        aria-label={label}
        title={label}
        onClick={() => setPaused((previous) => !previous)}
      >
        {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
      </button>
    </>
  )
}

/** The one thing to do next, and the PyXP score beside it. */
function Hero({ journey, onPlan }: { journey: Journey; onPlan: () => void }) {
  const { progress, topics, share, score, next } = journey
  const started = share > 0
  const unit = next && moduleById(next.module)
  const inside = next ? lessonsFor(next.module, topics) : []
  return (
    <section className="path-hero" aria-labelledby="path-hero-title">
      <div className="path-hero-body">
        <p className="path-hero-kicker">{next ? (started ? 'Next for you' : 'Start here') : 'Plan complete'}</p>
        <h2 id="path-hero-title">{next ? next.title : 'You finished everything in your plan'}</h2>
        <p className="path-hero-facts">
          {next && unit
            ? [trackOf(unit).label, unit.title, `lesson ${inside.indexOf(next) + 1} of ${inside.length}`].filter((fact, i, all) => fact !== next.title && all.indexOf(fact) === i).join(' · ')
            : 'Add another topic to keep going. Your score then counts its lessons too.'}
        </p>
        <div className="lp-actions">
          {next && (
            <a className="button button-accent" href={hrefOf(next)}>
              {started ? 'Continue' : 'Start'}
              <ArrowRight aria-hidden="true" />
            </a>
          )}
          <button type="button" className={next ? 'button button-outline' : 'button button-accent'} onClick={onPlan}>
            <SlidersHorizontal aria-hidden="true" />
            {progress.plan ? 'Change plan' : 'Choose what to learn'}
          </button>
        </div>
        <PlanChips topics={topics} />
      </div>
      <div className="path-hero-score">
        <PyxpOrb value={score} />
      </div>
      <HeroAmbient />
    </section>
  )
}

/** The line into each module after the first: green once the one before is finished, coral into the next one. */
function linksOf(modules: PathModule[], { progress, topics, next }: Journey): Link[] {
  return modules.slice(1).map((m, i) => (next?.module === m.id ? 'next' : lessonsFor(modules[i].id, topics).every((l) => finished(l, progress)) ? 'done' : 'ahead'))
}

/** The whole path for the reader's plan, how far they are, and the one thing to do next. */
export function Overview({ journey, onPlan }: { journey: Journey; onPlan: () => void }) {
  const { topics } = journey
  const modules = modulesFor(topics)
  const tracks = TRACKS.filter((t) => modules.some((m) => m.track === t.id))

  return (
    <article className="path-page path-overview" aria-labelledby="path-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Learning path</p>
          <h1 id="path-title">Your developer learning path</h1>
        </div>
        <PageMeta topic="This learning path">
          Lessons were written with AI and link to PyClan pages and official documentation. Python examples are run to check what they print.
        </PageMeta>
      </header>
      <p className="path-count">
        <CountChip count={modules.length} noun={modules.length === 1 ? 'module' : 'modules'} />
        <CountChip count={tracks.length} noun={tracks.length === 1 ? 'track' : 'tracks'} />
      </p>

      <Hero journey={journey} onPlan={onPlan} />

      {tracks.map((track) => {
        const inside = modules.filter((m) => m.track === track.id)
        return (
          <section
            key={track.id}
            className="lp-track"
            data-track={track.id}
            style={{ '--module-count': inside.length } as CSSProperties}
            aria-labelledby={`track-${track.id}`}
          >
            <header className="lp-track-head">
              <TrackTile id={track.id} />
              <h2 id={`track-${track.id}`}>{track.label}</h2>
              <span className="chip-count">
                {inside.length} {inside.length === 1 ? 'module' : 'modules'}
              </span>
              <p>{track.why}</p>
            </header>
            <PathMap className="lp-modules" links={linksOf(inside, journey)}>
              {inside.map((m, i) => (
                <li key={m.id}>
                  <ModuleCard module={m} n={i + 1} journey={journey} />
                </li>
              ))}
            </PathMap>
          </section>
        )
      })}

      <footer className="lp-about">
        <Clear />
      </footer>
    </article>
  )
}
