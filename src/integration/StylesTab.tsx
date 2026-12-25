import { useState } from 'react'
import { ArrowRight, Check, Columns3, PlugZap, Puzzle, RotateCcw, Workflow, X } from 'lucide-react'
import { TabIcon } from '../layout/TabIcon'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { ItemIcon } from '../layout/ItemIcon'
import { STYLE_ICONS } from './icons'
import { Reveal } from '../motion/Motion'
import { navigate } from '../lib/router'
import { APPROACHES, STYLES, styleOf } from './data'
import type { Style, StyleId } from './data'
import { DEFAULT_FLOW, runFlow } from './engine'
import type { FlowSettings } from './engine'
import { secured } from './fields'
import { FlowScene } from './FlowScene'
import { QUESTIONS } from './quiz'
import { openSimulator } from './session'
import { Caution, Source } from './shared'
import { CompareStyles, GuidePart, GuideViews, KindsAndLayers } from './StyleGuide'
import type { GuideView } from './StyleGuide'

const QUIZ = 'match'
const COMPARE = 'compare'

const canPlay = (id: StyleId): id is FlowSettings['style'] => id === 'api' || id === 'events' || id === 'cdc' || id === 'batch'

/** The style as a picture, with one thing to try: taking the target down. */
function StylePicture({ id }: { id: FlowSettings['style'] }) {
  const [outage, setOutage] = useState(false)
  const s = secured(DEFAULT_FLOW, { style: id, schedule: 'hourly', idempotent: true, deadLetter: true, outage })
  return (
    <div className="style-picture">
      <FlowScene
        s={s}
        r={runFlow(s)}
        plain
        lead={
          <button type="button" className="button button-accent style-down" onClick={() => setOutage(!outage)}>
            <PlugZap size={16} aria-hidden="true" />
            {outage ? 'Bring the target back' : 'Take the target down'}
          </button>
        }
      />
      <button
        type="button"
        className="button button-outline"
        onClick={() => openSimulator(secured(DEFAULT_FLOW, { style: id }), { title: styleOf(id).name, tryThis: 'take the target down, then fix what the review finds.' })}
      >
        <TabIcon id="simulator" />
        Change it in the simulator
      </button>
    </div>
  )
}

function StyleDetail({ s, intro, view, onView }: { s: Style; /** The page heading does not say what it is yet. */ intro: boolean; view: GuideView; onView: (v: GuideView) => void }) {
  const examples = APPROACHES.filter((x) => x.style === s.id)
  return (
    <article className="gcp-detail comp-detail">
      <p className="sim-inspect-cat">Integration style</p>
      <h3>{s.name}</h3>
      {intro && <p className="gcp-detail-summary">{s.oneLine}</p>}
      <GuideViews view={view} onView={onView} />
      <div key={view} className="style-part">
        {view === 'about' ? (
          <>
          {canPlay(s.id) && <StylePicture key={s.id} id={s.id} />}
          <p className="comp-overview">{s.how}</p>
          <dl className="gcp-facts">
            <div>
              <dt>How fresh the data is</dt>
              <dd>{s.freshness}</dd>
            </div>
            <div>
              <dt>How tightly systems depend on each other</dt>
              <dd>{s.coupling}</dd>
            </div>
          </dl>
          <KindsAndLayers id={s.id} />
          <h4>When something fails</h4>
          <p>{s.failure}</p>
          <div className="comp-cols">
            <div>
              <h4>Use it when</h4>
              <ul>
                {s.useWhen.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4>Choose something else when</h4>
              <ul>
                {s.avoidWhen.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
          <h4>What drives the cost</h4>
          <ul>
            {s.costDrivers.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          {examples.length > 0 && (
            <>
              <h4>Vendor services that use this style</h4>
              <ul>
                {examples.map((x) => (
                  <li key={x.id}>
                    {x.name} ({x.direction}) <Source a={x.source} />
                    {x.caution && <Caution c={x.caution} />}
                  </li>
                ))}
              </ul>
            </>
          )}
          </>
        ) : (
          <GuidePart id={s.id} view={view} />
        )}
      </div>
    </article>
  )
}

/** Situations to match with a style. Missed ones can be tried again on their own. */
function MatchQuiz() {
  const [round, setRound] = useState(() => QUESTIONS.map((_, i) => i))
  const [at, setAt] = useState(0)
  const [picked, setPicked] = useState<StyleId>()
  const [missed, setMissed] = useState<number[]>([])

  const start = (questions: number[]) => {
    setRound(questions)
    setAt(0)
    setPicked(undefined)
    setMissed([])
  }

  if (at >= round.length) {
    const right = round.length - missed.length
    return (
      <article className="gcp-detail comp-detail quiz">
        <p className="sim-inspect-cat">Practice</p>
        <h3>
          {right} of {round.length} right
        </h3>
        {missed.length > 0 ? (
          <>
            <p>Worth another look:</p>
            <ul>
              {[...new Set(missed.map((i) => QUESTIONS[i].answer))].map((id) => (
                <li key={id}>
                  <a href={`/integration/styles/${id}`}>{styleOf(id).name}</a>: {styleOf(id).oneLine}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>You matched every situation. The stories put the same choices to work on a whole flow.</p>
        )}
        <div className="gcp-ch-actions">
          {missed.length > 0 && (
            <button type="button" className="button button-accent" onClick={() => start(missed)}>
              Try the {missed.length} you missed
            </button>
          )}
          <button type="button" className="button button-outline" onClick={() => start(QUESTIONS.map((_, i) => i))}>
            <RotateCcw size={16} aria-hidden="true" />
            Start again
          </button>
          <a className="button button-outline" href="/integration/challenges">
            Go to the stories
          </a>
        </div>
      </article>
    )
  }

  const q = QUESTIONS[round[at]]
  const right = picked === q.answer
  return (
    <article className="gcp-detail comp-detail quiz">
      <p className="sim-inspect-cat">
        Practice · {at + 1} of {round.length}
      </p>
      <progress max={round.length} value={at + (picked ? 1 : 0)} aria-label="Questions answered" />
      <h3>Which style fits best?</h3>
      <p className="quiz-situation" key={round[at]}>
        {q.situation}
      </p>
      <div className="quiz-options" role="group" aria-label="Styles">
        {q.options.map((id) => {
          const state = !picked ? '' : id === q.answer ? ' is-right' : id === picked ? ' is-wrong' : ' is-off'
          return (
            <button
              key={id}
              type="button"
              className={`quiz-option${state}`}
              aria-disabled={!!picked}
              onClick={() => {
                if (picked) return
                setPicked(id)
                if (id !== q.answer) setMissed((m) => [...m, round[at]])
              }}
            >
              {styleOf(id).name}
              {picked && id === q.answer && <Check size={18} aria-hidden="true" />}
              {picked === id && id !== q.answer && <X size={18} aria-hidden="true" />}
            </button>
          )
        })}
      </div>
      <div aria-live="polite">
        {picked && (
          <Reveal>
            <div className="quiz-why">
              <p>
                <strong>{right ? 'Right.' : `The better fit is ${styleOf(q.answer).name.toLowerCase().replace('ipaas', 'iPaaS').replace('api', 'API')}.`}</strong> {styleOf(q.answer).oneLine}
              </p>
              {!right && (
                <p>
                  You chose {styleOf(picked).name.toLowerCase().replace('ipaas', 'iPaaS').replace('api', 'API')}: {styleOf(picked).oneLine}
                </p>
              )}
              <button
                type="button"
                className="button button-accent"
                onClick={() => {
                  setAt(at + 1)
                  setPicked(undefined)
                }}
              >
                {at + 1 < round.length ? 'Next' : 'See the result'}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </Reveal>
        )}
      </div>
    </article>
  )
}

/** /integration/styles/cdc opens a style, /integration/styles/compare all of them; /integration/styles/match opens the practice. */
export function StylesTab({ open }: { open?: string }) {
  const [view, setView] = useState<GuideView>('about')
  const sel = open === QUIZ || open === COMPARE ? open : (STYLES.find((x) => x.id === open) ?? STYLES[0]).id
  return (
    <div>
      <h2 className="gcp-h2">
        Integration styles <CountChip count={STYLES.length} noun="styles" />
      </h2>
      <ItemLayout
        listLabel="Styles"
        groups={[
          { id: 'all', label: 'Side by side', lead: true, items: [{ id: COMPARE, label: 'Compare all seven', icon: <ItemIcon icon={Columns3} /> }] },
          { id: 'styles', label: 'Styles', items: STYLES.map((x) => ({ id: x.id, label: x.name, icon: <ItemIcon icon={STYLE_ICONS[x.id] ?? Workflow} /> })) },
          { id: 'practice', label: 'Practice', items: [{ id: QUIZ, label: 'Match the style', icon: <ItemIcon icon={Puzzle} />, meta: `${QUESTIONS.length} situations` }] },
        ]}
        selected={sel}
        onSelect={(id) => navigate(`/integration/styles/${id}`)}
      >
        {sel === QUIZ ? <MatchQuiz /> : sel === COMPARE ? <CompareStyles /> : <StyleDetail s={styleOf(sel as StyleId)} intro={open !== sel} view={view} onView={setView} />}
      </ItemLayout>
    </div>
  )
}
