import { Fragment, useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { useInView, useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import counts from 'virtual:counts'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Braces, Clock, Cloud, GitBranch, Pause, Play, Route, Workflow } from 'lucide-react'
import { BrandCrest } from '../components/BrandMark'
import { CodeLine } from '../components/CodeLine'
import { HeroBubbles } from '../components/HeroAmbient'
import { REPO_URL } from '../config/site'
import { ActiveMark, Reveal } from '../motion/Motion'
import { DUR, from } from '../motion/ready'
import { useScrollIn } from '../motion/useScrollIn'
import '@fontsource/newsreader/latin-500-italic.css'
import { useBubbles } from './useBubbles'
import './home.css'

const NUMBERS = [1, 2, 3, 4]
const FILTERS = ['even', 'odd'] as const
/** Long enough to read a step's title and text. */
const STEP_MS = 3200

/** Numbers the CSS uses to start items one after another. */
const order = (index: number) => ({ '--i': index }) as CSSProperties

/**
 * The walkthrough plays by itself, round and round, while it is on screen. It waits while the reader
 * points at it or moves through it with the keyboard, and stops when they choose a step or press Pause.
 */
function useWalkthrough(count: number) {
  const card = useRef<HTMLElement>(null)
  const inView = useInView(card, { amount: 0.4 })
  const still = useReducedMotion()
  const [mode, setMode] = useState<'auto' | 'playing' | 'paused'>('auto')
  const [held, setHeld] = useState(false)
  const [step, setStep] = useState(0)
  const playing = mode === 'playing' || (mode === 'auto' && !still)
  const running = playing && inView && !(mode === 'auto' && held)

  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => setStep((step + 1) % count), STEP_MS)
    return () => window.clearTimeout(timer)
  }, [running, step, count])

  return {
    step,
    playing,
    running,
    restart: () => setStep(0),
    toggle: () => setMode(playing ? 'paused' : 'playing'),
    open: (next: number) => {
      setMode('paused')
      setStep(next)
    },
    cardProps: {
      ref: card,
      onPointerEnter: (event: PointerEvent) => event.pointerType === 'mouse' && setHeld(true),
      onPointerLeave: () => setHeld(false),
      onFocus: (event: { target: Element }) => event.target.matches(':focus-visible') && setHeld(true),
      onBlur: () => setHeld(false),
    },
  }
}

function LessonPreview() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('even')
  const mark = useId()
  const remainder = filter === 'even' ? 0 : 1
  const kept = NUMBERS.filter((number) => number % 2 === remainder)
  const lines = [
    `nums = [${NUMBERS.join(', ')}]`,
    'print([n * n for n in nums',
    `       if n % 2 == ${remainder}])`,
  ]
  const steps = [
    { label: 'Input', title: 'Start with a list', description: 'Python takes each number from the original list.', values: NUMBERS, line: 0 },
    { label: 'Filter', title: `Keep the ${filter} numbers`, description: `The remainder test keeps ${kept.join(' and ')} and skips the other numbers.`, values: kept, line: 2 },
    { label: 'Output', title: 'Square each number', description: 'Python multiplies each remaining number by itself and prints the new list.', values: kept.map((number) => number * number), line: 1 },
  ]
  const player = useWalkthrough(steps.length)
  const { step } = player
  const current = steps[step]
  const last = step === steps.length - 1

  return (
    <figure className="home-demo" aria-label="Interactive Python lesson preview" style={{ '--dur-step': `${STEP_MS}ms` } as CSSProperties} {...player.cardProps}>
      <figcaption className="home-demo-head">
        <span><Braces size={19} aria-hidden="true" /> List comprehensions</span>
        <a href="/learn/comprehensions">Full lesson <ArrowUpRight size={15} aria-hidden="true" /></a>
      </figcaption>
      <div className="home-demo-options">
        <span className="home-demo-filename">example.py</span>
        <div className="home-demo-filter" role="group" aria-label="Choose which numbers to keep">
          {FILTERS.map((option) => (
            <button key={option} type="button" aria-pressed={option === filter} onClick={() => {
              setFilter(option)
              player.restart()
            }}>
              <ActiveMark on={filter === option} group={`${mark}-filter`} className="home-filter-mark" />
              <span>{option === 'even' ? 'Keep even' : 'Keep odd'}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="home-demo-editor">
        <div className="home-demo-code" aria-label="Example code">
          {lines.map((line, index) => (
            <div key={line}>
              <ActiveMark on={index === current.line} group={`${mark}-line`} className="home-code-mark" />
              <span className="home-line-number" aria-hidden="true">{index + 1}</span><CodeLine line={line} />
            </div>
          ))}
        </div>
      </div>
      <div className="home-demo-trace">
        <div className="home-demo-step-label"><span>Walk through the code</span><span>Step {step + 1} of {steps.length}</span></div>
        <div className="home-demo-flow" role="group" aria-label="Data flow steps">
          {steps.map((item, index) => (
            <button key={item.label} type="button" aria-label={`Step ${index + 1}, ${item.label}: ${item.values.join(', ')}`} aria-current={index === step ? 'step' : undefined} onClick={() => player.open(index)}>
              <ActiveMark on={index === step} group={`${mark}-flow`} className="home-flow-mark">
                {player.running && <span className="home-flow-time" />}
              </ActiveMark>
              <span className="home-flow-label">{item.label}</span>
              <code key={filter}>
                [{item.values.map((value, i) => (
                  <Fragment key={value}>
                    {i > 0 && ', '}
                    <span className="home-value" data-dropped={(index === 0 && step > 0 && !kept.includes(value)) || undefined} style={order(i)}>{value}</span>
                  </Fragment>
                ))}]
              </code>
              {index < steps.length - 1 && <ArrowRight className="home-flow-connector" data-passed={index === step - 1 || undefined} size={22} aria-hidden="true" />}
            </button>
          ))}
        </div>
        <div className="home-demo-explanation" aria-live={player.playing ? 'off' : 'polite'} aria-atomic="true">
          <m.div className="home-demo-step-content" key={`${filter}-${step}`} initial={from({ opacity: 0, y: 5 })} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.change }}>
            <p className="home-demo-title">{current.title}</p>
            <p>{current.description}</p>
          </m.div>
        </div>
      </div>
      <div className="home-demo-controls">
        <button type="button" className="home-demo-play" aria-label={player.playing ? 'Pause walkthrough' : 'Play walkthrough'} onClick={player.toggle}>{player.playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />} {player.playing ? 'Pause' : 'Play'}</button>
        <div className="home-demo-actions">
          <button type="button" className="home-demo-back" disabled={step === 0} aria-label="Previous step" onClick={() => player.open(step - 1)}><ArrowLeft size={18} aria-hidden="true" /></button>
          <button type="button" className="home-demo-next" onClick={() => player.open(last ? 0 : step + 1)}>{last ? 'Start again' : 'Next step'} <ArrowRight size={17} aria-hidden="true" /></button>
        </div>
      </div>
    </figure>
  )
}

const SUBJECTS = [
  {
    title: 'Python & Git',
    icon: GitBranch,
    description: 'Write code and manage its versions.',
    links: [['Python cheat sheet', '/cheatsheet'], ['Python courses', '/learn?subject=python&type=course'], ['Idiomatic Python', '/idioms'], ['Git practice', '/git'], ['Auth explorer', '/auth']],
  },
  {
    title: 'Cloud platforms',
    icon: Cloud,
    description: 'Design and compare cloud systems.',
    links: [['Google Cloud', '/gcp'], ['Amazon Web Services', '/aws'], ['Microsoft Azure', '/azure'], ['Compare platforms', '/compare'], ['Glossary', '/glossary']],
  },
  {
    title: 'AI engineering',
    icon: Braces,
    description: 'Build with models, agents and tools.',
    links: [['Agentic AI', '/agentic'], ['AI agents', '/agents'], ['Agent skills', '/skills']],
  },
  {
    title: 'Enterprise systems',
    icon: Workflow,
    description: 'Follow and connect business processes.',
    links: [['SAP S/4HANA', '/sap'], ['Infor LN', '/infor'], ['Integration', '/integration'], ['Blueprints', '/blueprints']],
  },
]

const PROOF: [number, string][] = [
  [counts.topics, 'topics'],
  [counts.pythonCourses, 'Python courses'],
  [counts.gitExercises, 'Git exercises'],
  [counts.modules, 'guided missions'],
]

/** One Python lesson per level. The title, minutes, goal and terms are copied from src/path/modules.ts, which is too big to load here. */
const PATH_LEVELS = [
  {
    title: 'Foundation',
    icon: BookOpen,
    description: 'Understand the ideas and terminology.',
    lesson: {
      title: 'Run your first program',
      minutes: 30,
      goal: 'Write a short script that stores values in variables and prints a readable message.',
      terms: ['Variable', 'String', 'f-string'],
      href: '/learning-path/py-first-program',
    },
  },
  {
    title: 'Practitioner',
    icon: Braces,
    description: 'Work through code and interactive exercises.',
    lesson: {
      title: 'Write functions and handle errors',
      minutes: 50,
      goal: 'Split a script into functions and handle bad input without crashing.',
      terms: ['Function', 'Exception', 'try and except'],
      href: '/learning-path/py-functions-errors',
    },
  },
  {
    title: 'Advanced',
    icon: Workflow,
    description: 'Design systems and explore trade-offs.',
    lesson: {
      title: 'Model data with classes and build a project',
      minutes: 90,
      goal: 'Use dataclasses and small functions to build a tested, readable command-line project.',
      terms: ['Class', 'Dataclass', 'Decorator'],
      href: '/learning-path/py-classes-project',
    },
  },
]

function LearningPath() {
  const [level, setLevel] = useState(0)
  const mark = useId()
  const { lesson } = PATH_LEVELS[level]

  return (
    <section className="home-path home-width" aria-labelledby="home-path-title">
      <div className="home-path-intro" data-in="">
        <p className="home-kicker"><Route size={18} aria-hidden="true" /> Guided learning path</p>
        <h2 id="home-path-title">Learn at your own pace.</h2>
        <p>Choose what you want to learn, practise with hands-on lessons and track your progress on your device.</p>
        <a className="home-primary" href="/learning-path">Choose your path <ArrowRight size={18} aria-hidden="true" /></a>
      </div>
      <div className="home-path-picker" data-in="" style={order(1)}>
        <div className="home-path-levels" role="group" aria-label="Choose your experience level">
          {PATH_LEVELS.map(({ title, icon: Icon, description }, index) => (
            <button type="button" key={title} aria-pressed={index === level} onClick={() => setLevel(index)}>
              <ActiveMark on={index === level} group={`${mark}-level`} className="home-level-mark" />
              <span className="home-path-marker"><Icon size={20} aria-hidden="true" /></span>
              <span className="home-path-level-text"><strong>{title}</strong><span>{description}</span></span>
            </button>
          ))}
        </div>
        <div className="home-path-lesson" aria-live="polite">
          <Reveal key={level}>
            <p className="home-lesson-meta"><span>Python lesson</span><span><Clock size={14} aria-hidden="true" /> {lesson.minutes} min</span></p>
            <h3>{lesson.title}</h3>
            <p>{lesson.goal}</p>
            <ul aria-label="Terms you will learn">
              {lesson.terms.map((term, i) => <li key={term} style={order(i)}>{term}</li>)}
            </ul>
            <a href={lesson.href} aria-label={`Open lesson: ${lesson.title}`}>Open lesson <ArrowRight size={17} aria-hidden="true" /></a>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

export function HomePage() {
  const page = useScrollIn<HTMLDivElement>()
  const [paused, setPaused] = useState(false)
  const still = useReducedMotion()
  const label = paused ? 'Resume background animation' : 'Pause background animation'

  useBubbles(page, paused)

  /** The crest turns towards the pointer. */
  const lean = (event: PointerEvent<HTMLElement>) => {
    if (paused || still || event.pointerType !== 'mouse') return
    event.currentTarget.style.setProperty('--lean-x', ((event.clientX / window.innerWidth) * 2 - 1).toFixed(3))
    event.currentTarget.style.setProperty('--lean-y', ((event.clientY / window.innerHeight) * 2 - 1).toFixed(3))
  }
  const settle = (event: PointerEvent<HTMLElement>) => {
    event.currentTarget.style.removeProperty('--lean-x')
    event.currentTarget.style.removeProperty('--lean-y')
  }

  return (
    <div className="home-page" ref={page} onPointerMove={lean} onPointerLeave={settle}>
      <HeroBubbles paused={paused} count={12} />
      <div className="home-first">
        <section className="home-hero home-width" aria-labelledby="home-title">
          <div className="home-intro">
            <p className="home-tagline">Free &amp; open-source learning</p>
            <div className="home-title-row">
              <BrandCrest size={144} />
              <h1 id="home-title">Learn <em>Python</em>, Git, cloud and AI by doing</h1>
            </div>
            <p className="home-lede">See how software works, step by step. Run Python in your browser, practise Git, and explore Google Cloud, AWS, Azure, AI agents and SAP.</p>
            <div className="home-hero-actions">
              <a className="home-primary" href="/learning-path">Start learning <ArrowRight size={18} aria-hidden="true" /></a>
              <a className="home-secondary" href="/learn">Browse all topics <ArrowUpRight size={17} aria-hidden="true" /></a>
            </div>
            <div className="home-note">
              <p>No account. No ads. No tracking.</p>
              <button type="button" className="hero-motion" aria-label={label} title={label} onClick={() => setPaused(!paused)}>
                {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
              </button>
            </div>
          </div>
          <LessonPreview />
        </section>

        <section className="home-subjects home-width" aria-labelledby="home-subjects-title">
          <div className="home-section-head" data-in="">
            <h2 id="home-subjects-title">What do you want to learn?</h2>
            <ul className="home-proof" aria-label="What is on PyClan">
              {PROOF.map(([number, label]) => <li key={label}><strong>{number}</strong> {label}</li>)}
            </ul>
          </div>
          <div className="home-subject-grid">
            {SUBJECTS.map(({ title, icon: Icon, description, links }, index) => (
              <article className="home-subject" key={title} data-in="" style={order(index)}>
                <Icon size={26} strokeWidth={1.6} aria-hidden="true" />
                <h3>{title}</h3>
                <p>{description}</p>
                <ul>
                  {links.map(([label, href]) => <li key={href}><a href={href}>{label}<ArrowRight size={15} aria-hidden="true" /></a></li>)}
                </ul>
              </article>
            ))}
          </div>
        </section>
      </div>

      <LearningPath />

      <div className="home-open-source home-width" data-in="">
        <p>PyClan is open source. Learn from it, reuse lessons, or help improve it.</p>
        <a href={REPO_URL}>View on GitHub <ArrowUpRight size={17} aria-hidden="true" /></a>
      </div>
    </div>
  )
}
