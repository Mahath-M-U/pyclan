import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, BookOpenCheck, Check as Tick, Clock, Dumbbell, FlaskConical, Gauge, HelpCircle, Layers, Library, ListChecks, Plus, Route, SlidersHorizontal, Target, Trophy } from 'lucide-react'
import { PageMeta } from '../components/PageMeta'
import { NotchBar } from '../components/NotchBar'
import { ProgressRing } from '../components/ProgressRing'
import { QuizQuestion } from '../components/QuizQuestion'
import { RunExample } from '../components/RunExample'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import type { LayoutGroup } from '../layout/items'
import { FlowPart } from '../lesson/FlowPart'
import { LinkList, TermList } from '../lesson/Lists'
import { lessonShare } from '../lesson/progress'
import { navigate, pathParts, usePath } from '../lib/router'
import { Reveal } from '../motion/Motion'
import { Chapters, MoreLessons } from './Chapters'
import { PyxpGauge } from './Gauge'
import { lessonsFor, moreLessonsFor } from './lessons'
import { LEVELS, TOPICS, TRACKS, moduleById } from './modules'
import type { PathModule, Topic, Track } from './modules'
import { PlanDialog } from './PlanDialog'
import {
  ALL_TOPICS,
  PARTS,
  clearProgress,
  doneShare,
  duration,
  minutesOf,
  modulesFor,
  openPractice,
  passCheck,
  planAsked,
  points,
  practiceFor,
  progressOf,
  pyxp,
  setPlan,
  shareOf,
  toggleStep,
  trackOf,
  useSaved,
} from './progress'
import type { Progress } from './progress'
import { TopicIcon } from './TopicIcon'
import { TrackRings } from './TrackRings'
import { moduleSeo } from '../seo/itemSeo'
import { useItemSeo } from '../seo/useItemSeo'
import './path.css'

const topicLabel = (id: Topic) => TOPICS.find((t) => t.id === id)!.label
const inWords = new Intl.ListFormat('en-GB', { type: 'conjunction' })

/** What the reader chose and did, worked out once for the whole page. */
interface Journey {
  saved: Progress
  /** The topics that count: the plan, or everything before there is one. */
  topics: Topic[]
  modules: PathModule[]
  minutes: number
  score: number
  editPlan: () => void
}

const inTrack = (journey: Journey, track: Track) => journey.modules.filter((m) => m.track === track.id)
/** What finishing a module adds to the score. */
const worth = (journey: Journey, m: PathModule) => (m.minutes / journey.minutes) * 100

function ModuleView({ module, journey }: { module: PathModule; journey: Journey }) {
  const { saved, topics } = journey
  const track = trackOf(module)
  const list = inTrack(journey, track)
  const n = list.indexOf(module)
  const counts = n >= 0
  const progress = progressOf(saved, module.id)
  const share = doneShare(module, topics, saved)
  const links = practiceFor(module, topics)
  const lessons = lessonsFor(module, topics)
  const more = moreLessonsFor(module, topics)
  const learned = lessons.filter((l) => lessonShare(saved.lessons, l.id, l.sections) === 1).length
  const opened = links.filter((p) => progress.practice.includes(p.href)).length
  const full = worth(journey, module)
  return (
    <article className="path-module" aria-labelledby="path-module-title">
      <a className="flow-back" href="/start">
        <ArrowLeft size={16} aria-hidden="true" /> Back to learning home
      </a>
      <p className="path-eyebrow">
        <span>{track.label}</span>
        {counts && <span>Module {n + 1} of {list.length}</span>}
        <span className={`path-level path-level-${module.level.toLowerCase()}`}>{module.level}</span>
        <span><Clock size={13} aria-hidden="true" /> About {module.minutes} minutes</span>
      </p>
      <h3 id="path-module-title">{module.title}</h3>

      {counts ? (
        <div className="path-module-score">
          <NotchBar key={module.id} share={share} label="Progress in this module" />
          <p>
            <strong>{points(full * share)}</strong> of {points(full)} PyXP
          </p>
        </div>
      ) : (
        <div className="path-outside">
          <p>
            <strong>Not in your plan.</strong>{' '}
            {module.needs ? `It counts towards your score when your plan has ${inWords.format(module.needs.map(topicLabel))}.` : 'You can still study it, but it does not count towards your score.'}
          </p>
          <button type="button" className="button button-outline" onClick={journey.editPlan}>
            <SlidersHorizontal aria-hidden="true" /> Change plan
          </button>
        </div>
      )}

      <p className="path-goal">
        <Target size={17} aria-hidden="true" />
        <span><strong>You will be able to:</strong> {module.goal}</span>
      </p>

      <div className="flow path-flow">
        <FlowPart id="module-guide" title="Step-by-step guide" icon={ListChecks} done={progress.steps.length === module.steps.length} note={`${progress.steps.length} of ${module.steps.length} done`} level={4}>
          <ol className="path-steps">
            {module.steps.map((s, i) => (
              <li key={s}>
                <label>
                  <input type="checkbox" className="visually-hidden" checked={progress.steps.includes(i)} onChange={() => toggleStep(module.id, i)} />
                  <span className="path-step-n" aria-hidden="true">
                    {progress.steps.includes(i) ? <Tick size={14} strokeWidth={3} /> : i + 1}
                  </span>
                  <span>{s}</span>
                </label>
              </li>
            ))}
          </ol>
        </FlowPart>

        {/* Reading the terms and the example is not scored, so their marks follow the whole module. */}
        <FlowPart id="module-terms" title="Key terms" icon={BookOpenCheck} done={share === 1} level={4}>
          <TermList terms={module.terms.map((t) => [t.term, t.meaning] as const)} />
        </FlowPart>

        {module.example && (
          <FlowPart id="module-example" title="Try the example" icon={FlaskConical} done={share === 1} level={4}>
            <RunExample key={module.id} code={module.example.code} output={module.example.output} shell={module.example.kind === 'shell'} note={module.example.note} />
          </FlowPart>
        )}

        <FlowPart id="module-lessons" title={lessons.length === 1 ? 'Take the lesson' : 'Take the lessons'} icon={BookOpen} done={learned === lessons.length} note={`${learned} of ${lessons.length} finished`} level={4}>
          <Chapters key={module.id} lessons={lessons} done={saved.lessons} level={5} />
        </FlowPart>

        <FlowPart id="module-check" title="Check yourself" icon={HelpCircle} done={progress.check} note={progress.check ? 'Answered right' : 'Not answered yet'} level={4}>
          <QuizQuestion key={module.id} item={module.check} passed={progress.check} onRight={() => passCheck(module.id)} />
        </FlowPart>

        <FlowPart id="module-practice" title="Practise it" icon={Dumbbell} done={opened === links.length} note={`${opened} of ${links.length} opened`} level={4}>
          <LinkList
            links={links.map((p) => ({ ...p, icon: p.topic && <TopicIcon id={p.topic} />, opened: progress.practice.includes(p.href) }))}
            onOpen={(href) => openPractice(module.id, href)}
          />
        </FlowPart>
      </div>

      <div role="status">
        {share === 1 && (
          <Reveal>
            <p className="path-complete">
              <Trophy size={18} aria-hidden="true" />
              <span>
                <strong>Module complete.</strong> {counts && `It added ${points(full)} PyXP. Your score is ${journey.score} of 100.`}
              </span>
            </p>
          </Reveal>
        )}
      </div>

      {more.length > 0 && (
        <section aria-labelledby="path-more-title">
          <h4 id="path-more-title" className="lib-group-title">
            <Library size={16} aria-hidden="true" /> More lessons on this topic <span className="sim-count">{more.length}</span>
          </h4>
          <p className="path-hint">Take the ones you need. Your progress in them is kept, but they are not part of your score.</p>
          <MoreLessons lessons={more} done={saved.lessons} />
        </section>
      )}
    </article>
  )
}

/** Every topic, with the ones that count towards the score lit and the rest greyed out. */
function PlanChips({ topics }: { topics: Topic[] }) {
  return (
    <ul className="path-plan" aria-label="Topics that count towards your score">
      {ALL_TOPICS.map((t) => {
        const on = topics.includes(t)
        return (
          <li key={t} className={on ? 'is-on' : undefined}>
            <TopicIcon id={t} size={14} />
            {topicLabel(t)}
            {!on && <span className="visually-hidden">, not in your plan</span>}
          </li>
        )
      })}
    </ul>
  )
}

function Hero({ journey }: { journey: Journey }) {
  const { saved, topics, modules, score } = journey
  const next = modules.find((m) => doneShare(m, topics, saved) < 1)
  const started = modules.some((m) => doneShare(m, topics, saved) > 0)
  const track = next && trackOf(next)
  return (
    <section className="path-hero" aria-labelledby="path-hero-title">
      <PyxpGauge value={score} />
      <div className="path-hero-body">
        <p className="path-hero-kicker">{next ? (started ? 'Next for you' : 'Start here') : 'Plan complete'}</p>
        <h3 id="path-hero-title">{next ? next.title : 'You finished everything in your plan'}</h3>
        <p className="path-hero-facts">
          {next && track
            ? `${track.label} · module ${inTrack(journey, track).indexOf(next) + 1} of ${inTrack(journey, track).length} · about ${next.minutes} minutes · up to ${points(worth(journey, next) * (1 - doneShare(next, topics, saved)))} PyXP`
            : 'Add another topic to keep going. Your score then counts the new modules too.'}
        </p>
        <div className="path-hero-actions">
          {next && (
            <a className="button button-accent" href={`/start/${next.id}`}>
              {started ? 'Continue' : 'Start'}
              <ArrowRight aria-hidden="true" />
            </a>
          )}
          <button type="button" className={next ? 'button button-outline' : 'button button-accent'} onClick={journey.editPlan}>
            <SlidersHorizontal aria-hidden="true" />
            {saved.plan ? 'Change plan' : 'Choose what to learn'}
          </button>
        </div>
        <PlanChips topics={topics} />
      </div>
    </section>
  )
}

function TrackCard({ track, position, journey }: { track: Track; position: number; journey: Journey }) {
  const { saved, topics } = journey
  const mods = inTrack(journey, track)
  const share = shareOf(mods, topics, saved)
  const next = mods.find((m) => doneShare(m, topics, saved) < 1) ?? mods[0]
  const verb = share === 1 ? 'Review' : share > 0 ? 'Continue' : 'Start'
  return (
    <li className="path-track">
      <div className="path-track-head">
        <ProgressRing share={share} size={44} label={String(position)} />
        <div className="path-track-body">
          <h4>
            {track.label}
            {track.topics.length > 1 && <span className="path-track-for">{inWords.format(track.topics.filter((t) => topics.includes(t)).map(topicLabel))}</span>}
          </h4>
          <p>{track.why}</p>
        </div>
        <div className="path-track-go">
          <span>{mods.filter((m) => doneShare(m, topics, saved) === 1).length} of {mods.length} done</span>
          <a className="button button-outline" href={`/start/${next.id}`}>
            {verb} {track.label}
            <ArrowRight aria-hidden="true" />
          </a>
        </div>
      </div>
      <ol className="path-track-mods">
        {mods.map((m) => {
          const done = doneShare(m, topics, saved)
          return (
            <li key={m.id}>
              <a href={`/start/${m.id}`} className={done === 1 ? 'is-done' : undefined}>
                <span className="path-mod-top">
                  <span className="path-mod-level">
                    <span className={`path-dot path-level-${m.level.toLowerCase()}`} aria-hidden="true" />
                    {m.level}
                  </span>
                  <span>{m.minutes} min</span>
                </span>
                <span className="path-mod-title">{m.title}</span>
                <span className="path-mod-foot">
                  <ProgressRing share={done} size={16} />
                  {done === 1 ? 'Done' : done > 0 ? `${Math.floor(done * 100)}% done` : 'Not started'}
                </span>
              </a>
            </li>
          )
        })}
      </ol>
    </li>
  )
}

function Tracks({ journey }: { journey: Journey }) {
  const { topics, modules, minutes } = journey
  const left = ALL_TOPICS.filter((t) => !topics.includes(t))
  const tracks = TRACKS.filter((t) => inTrack(journey, t).length)
  return (
    <>
      <section id="tracks" className="path-part" aria-labelledby="path-tracks-title">
        <h3 id="path-tracks-title" className="lib-group-title">
          <Route size={16} aria-hidden="true" /> Tracks, in the suggested order <span className="sim-count">{modules.length} modules · about {duration(minutes)}</span>
        </h3>
        <ol className="path-tracks">
          {tracks.map((t, i) => (
            <TrackCard key={t.id} track={t} position={i + 1} journey={journey} />
          ))}
        </ol>
      </section>
      {left.length > 0 && (
        <section aria-labelledby="path-left-title">
          <h3 id="path-left-title" className="lib-group-title"><Plus size={16} aria-hidden="true" /> Not in your plan</h3>
          <p className="path-hint">Add one when you need it. Your score then counts its modules too, so it can go down until you study them.</p>
          <ul className="path-add">
            {left.map((t) => (
              <li key={t}>
                <button type="button" onClick={() => setPlan([...topics, t])} aria-label={`Add ${topicLabel(t)} to your plan`}>
                  <TopicIcon id={t} />
                  {topicLabel(t)}
                  <Plus size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

const SCORING = [
  { part: PARTS.lessons, title: 'Take the lessons', text: 'Each part you finish adds its share.' },
  { part: PARTS.steps, title: 'Tick the steps', text: 'The step-by-step guide of the module.' },
  { part: PARTS.check, title: 'Answer the question', text: 'You can try again until you get it right.' },
  { part: PARTS.practice, title: 'Open the practice pages', text: 'Only the pages for your plan count.' },
]

function Score({ journey }: { journey: Journey }) {
  const { saved, topics, modules } = journey
  const [sure, setSure] = useState(false)
  const done = modules.filter((m) => doneShare(m, topics, saved) === 1).length
  const tracks = TRACKS.map((t) => ({ track: t, mods: inTrack(journey, t) })).filter((t) => t.mods.length)
  return (
    <section id="score" className="path-part" aria-labelledby="path-score-title">
      <h3 id="path-score-title" className="lib-group-title">
        <Gauge size={16} aria-hidden="true" /> Your PyXP score <span className="sim-count">{done} of {modules.length} modules complete</span>
      </h3>
      <div className="path-score">
        <div className="path-card">
          <h4>Progress by track</h4>
          <TrackRings
            tracks={tracks.map(({ track, mods }) => ({
              id: track.id,
              label: track.label,
              share: shareOf(mods, topics, saved),
              note: `${mods.filter((m) => doneShare(m, topics, saved) === 1).length} of ${mods.length} modules`,
            }))}
          />
        </div>
        <div className="path-card">
          <h4>What a module’s points come from</h4>
          <ul className="path-scoring">
            {SCORING.map((s) => (
              <li key={s.title}>
                <strong>{Math.round(s.part * 100)}%</strong>
                <span>
                  {s.title}
                  <small>{s.text}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="path-hint">
        PyXP goes from 0 to 100, and 100 means everything in your plan is done. Longer modules count for more. The score shows how far you are in your plan. It is not a test result or a certificate, and it is kept only in this browser.
      </p>
      <div className="path-reset">
        <button
          type="button"
          className="button button-outline"
          onClick={() => {
            if (sure) clearProgress()
            setSure(!sure)
          }}
        >
          {sure ? 'Yes, clear it' : 'Clear my progress'}
        </button>
        {sure && (
          <>
            <button type="button" className="button button-outline" onClick={() => setSure(false)}>
              Keep it
            </button>
            <p role="status">This sets your score to 0, clears your progress in every lesson and cannot be undone. Your plan stays.</p>
          </>
        )}
      </div>
    </section>
  )
}

function HowItWorks() {
  return (
    <section id="levels" className="path-part" aria-labelledby="path-levels-title">
      <h3 id="path-levels-title" className="lib-group-title">
        <Layers size={16} aria-hidden="true" /> How it works
      </h3>
      <p className="path-hint">
        Each module is one page you read from top to bottom: a step-by-step guide, the key terms, an example to run, the lessons, a question to check yourself and hands-on practice. Follow the tracks in order, or start with the module you need. Every track has three levels.
      </p>
      <ol className="path-levels">
        {LEVELS.map((l) => (
          <li key={l.level}>
            <span className={`path-level path-level-${l.level.toLowerCase()}`}>{l.level}</span>
            <span>{l.meaning}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** "Learning path": the reader's own route through Python, Git, cloud, AI and ERP, and their score. */
export function PathPage() {
  usePath()
  const saved = useSaved()
  const [editing, setEditing] = useState(false)
  const part = pathParts()[1] ?? ''
  const selected = moduleById(part)

  const topics = saved.plan ?? ALL_TOPICS
  const modules = modulesFor(topics)
  const journey: Journey = { saved, topics, modules, minutes: minutesOf(modules), score: pyxp(shareOf(modules, topics, saved)), editPlan: () => setEditing(true) }
  const tracks = TRACKS.filter((t) => inTrack(journey, t).length)

  const groups: LayoutGroup[] = [
    { id: 'start', label: 'Start here', items: [{ id: 'all', label: 'Your path and score' }] },
    ...tracks.map((t) => ({
      id: t.id,
      label: t.label,
      items: inTrack(journey, t).map((m, i) => ({ id: m.id, label: `${i + 1}. ${m.title}`, progress: doneShare(m, topics, saved) })),
    })),
    // A module opened from a link stays in the list, so the reader can see where they are.
    ...(selected && !modules.includes(selected) ? [{ id: 'outside', label: 'Not in your plan', items: [{ id: selected.id, label: selected.title }] }] : []),
  ]
  const hrefFor = (id: string) => (id === 'all' ? '/start' : `/start/${id}`)
  // The score and the levels had pages of their own. Their addresses now go to that part of this one.
  useEffect(() => {
    if (part === 'score' || part === 'levels') document.getElementById(part)?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [part])

  useItemSeo(selected && moduleSeo(selected, trackOf(selected).label))

  // Asked once, and only here: someone who came for one module gets to read it.
  const asking = !saved.asked && !selected
  const closePlan = () => {
    setEditing(false)
    planAsked()
  }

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
        <CountChip count={modules.length} noun="modules" /> <CountChip count={tracks.length} noun={tracks.length === 1 ? 'track' : 'tracks'} />
      </p>
      <ItemLayout listLabel="Modules" groups={groups} selected={selected?.id ?? 'all'} onSelect={(id) => navigate(hrefFor(id))} hrefFor={hrefFor}>
        {selected ? (
          <ModuleView module={selected} journey={journey} />
        ) : (
          <div className="path-overview">
            <Hero journey={journey} />
            <nav className="path-jump" aria-label="On this page">
              <a href="#tracks"><Route size={15} aria-hidden="true" /> Tracks</a>
              <a href="#score"><Gauge size={15} aria-hidden="true" /> PyXP score</a>
              <a href="#levels"><Layers size={15} aria-hidden="true" /> How it works</a>
            </nav>
            <Tracks journey={journey} />
            <Score journey={journey} />
            <HowItWorks />
          </div>
        )}
      </ItemLayout>
      <PlanDialog
        open={editing || asking}
        plan={saved.plan}
        onClose={closePlan}
        onSave={(plan) => {
          setPlan(plan)
          setEditing(false)
        }}
      />
    </article>
  )
}
