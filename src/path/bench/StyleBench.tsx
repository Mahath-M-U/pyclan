import { useEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'
import { STYLES } from '../../integration/data'
import type { StyleId } from '../../integration/data'
import type { BenchProps } from '../guide/Lesson'
import { useCue, useGuide, usePlayer, useReplay } from '../guide/guide'
import { lower } from '../tasks/kit'
import type { Task } from '../tasks/types'

type Work = Extract<Task, { kind: 'styletry' | 'stylepick' }>
const KINDS: Task['kind'][] = ['styletry', 'stylepick']
const isWork = (t: Task): t is Work => KINDS.includes(t.kind)

/** One moment of a change on its way: the time, where it is, and what happens there. */
type Moment = [clock: string, where: 0 | 1 | 2, text: string, bad?: true]

interface Scene {
  /** What stands between the two systems. */
  middle: string
  up: Moment[]
  down: Moment[]
}

const SCENES: Record<StyleId, Scene> = {
  api: {
    middle: 'A direct call',
    up: [['10:00:00', 0, 'The shop asks for the stock and waits'], ['10:00:00', 1, 'The call is on its way'], ['10:00:01', 2, 'The ERP answers: 12 left'], ['10:00:01', 0, 'The shop shows it to the customer']],
    down: [['10:00:00', 0, 'The shop asks for the stock and waits'], ['10:00:00', 1, 'The call is on its way'], ['10:00:30', 1, 'Nobody answers', true], ['10:00:30', 0, 'The shop has to try again, or tell the customer that it does not know', true]],
  },
  events: {
    middle: 'A queue',
    up: [['10:00:00', 0, 'The shop says: order 2041 was placed. It goes on at once'], ['10:00:00', 1, 'The queue keeps the message'], ['10:00:02', 2, 'The ERP picks it up and books it']],
    down: [['10:00:00', 0, 'The shop says: order 2041 was placed. It goes on at once'], ['10:00:00', 1, 'The queue keeps the message'], ['10:20:00', 1, 'The ERP is still down. The message waits', true], ['10:41:00', 2, 'The ERP is back, picks it up and books it']],
  },
  cdc: {
    middle: 'A change log',
    up: [['10:00:00', 0, 'An order is saved in the shop’s table'], ['10:00:05', 1, 'The change is read from the log'], ['10:01:00', 2, 'The copy in the ERP has the same row']],
    down: [['10:00:00', 0, 'An order is saved in the shop’s table'], ['10:00:05', 1, 'The change is read from the log'], ['10:20:00', 1, 'It waits at the source, for as long as the log is kept', true], ['10:42:00', 2, 'The ERP is back, and the copy catches up']],
  },
  batch: {
    middle: 'A nightly file',
    up: [['10:00', 0, 'The order is saved, and nothing else happens'], ['02:00', 1, 'All orders of the day go into one file'], ['02:10', 2, 'The ERP loads the file']],
    down: [['10:00', 0, 'The order is saved, and nothing else happens'], ['02:00', 1, 'All orders of the day go into one file'], ['02:10', 1, 'The ERP is down, so the run fails', true], ['06:00', 2, 'The run starts again. The data is late, not lost']],
  },
  ipaas: {
    middle: 'An integration platform',
    up: [['10:00:00', 0, 'The shop sends the order in its own format'], ['10:00:01', 1, 'The platform turns it into the format of the ERP, and logs it'], ['10:00:02', 2, 'The ERP books it']],
    down: [['10:00:00', 0, 'The shop sends the order in its own format'], ['10:00:01', 1, 'The platform turns it into the format of the ERP, and logs it'], ['10:05:00', 1, 'It cannot deliver. It parks the message and tells someone', true], ['10:41:00', 2, 'The ERP is back, and the platform delivers it']],
  },
  identity: {
    middle: 'The identity provider',
    up: [['10:00:00', 0, 'Asha opens the ERP from the shop'], ['10:00:01', 1, 'The provider says who she is. No second password'], ['10:00:02', 2, 'The ERP lets her in with her own rights']],
    down: [['10:00:00', 0, 'Asha opens the ERP from the shop'], ['10:00:05', 1, 'The provider is down, so nobody can sign in', true], ['10:00:05', 2, 'Those who are in already can work until their sign-in runs out']],
  },
  query: {
    middle: 'A remote query',
    up: [['10:00:00', 0, 'An analyst asks for the sales of the week'], ['10:00:01', 1, 'The question travels, the data stays'], ['10:00:04', 2, 'The ERP’s storage is read where it is'], ['10:00:05', 0, 'Only the answer comes back']],
    down: [['10:00:00', 0, 'An analyst asks for the sales of the week'], ['10:00:01', 1, 'The question travels, the data stays'], ['10:00:30', 2, 'The storage does not answer, so the query fails', true], ['10:00:30', 0, 'Nothing was copied, so nothing is out of date either']],
  },
}
const styleOf = (id: StyleId) => STYLES.find((s) => s.id === id)!

/** Two systems, what stands between them, and one change that has to get across. */
function Journey({ work, choice }: { work: Work; choice: BenchProps['choice'] }) {
  const { task, before, done, solve, say } = useGuide()
  const reading = task.kind === 'look' || task !== work
  const on = task === work
  const picked = work.kind === 'stylepick' && choice ? work.options[choice.i] : undefined
  const answer = work.kind === 'stylepick' ? work.options[work.answer] : work.style
  const shown = work.kind === 'styletry' ? work.style : (picked ?? (before ? answer : undefined))
  const down = work.kind === 'styletry' && work.down
  const scene = shown && SCENES[shown]
  const moments = scene ? scene[down ? 'down' : 'up'] : []
  const player = usePlayer(moments.length, 1500, () => {
    if (!on || done || before || !shown) return
    const s = styleOf(shown)
    if (work.kind === 'styletry') return solve(down ? s.failure : s.freshness)
    if (shown === answer) solve(s.oneLine)
    else say(`${s.name}: ${lower(s.oneLine)} It is for this: ${lower(s.useWhen[0])}.`)
  })
  useReplay(() => player.play())
  const heard = useRef(choice?.n ?? 0)
  useEffect(() => {
    if (!on || !choice || choice.n === heard.current) return
    heard.current = choice.n
    player.play()
  })
  useCue(
    on && !(done && !before)
      ? work.kind === 'styletry'
        ? { target: 'run', hints: ['Watch the clock, and where the change is.'] }
        : { above: true, target: 'journey', options: work.options.map((x) => ({ label: styleOf(x).name })), hints: ['Ask first: does somebody wait for the answer?', `Think of this: ${lower(styleOf(answer).how)}`] }
      : undefined,
  )
  const now = moments[player.at]
  return (
    <div className="sb" data-guide="journey" data-guide-clear="">
      <div className="fb-bar">
        <h3>{shown ? styleOf(shown).name : 'Which style fits?'}</h3>
        {work.kind === 'styletry' && (
          <button type="button" className="console-run is-main" data-guide="run" onClick={() => player.play()} disabled={player.playing}>
            <Play size={15} aria-hidden="true" />
            {player.playing ? 'On its way…' : 'Send one change'}
          </button>
        )}
      </div>
      <ol className="sb-road">
        {[['The shop', 'Where the change happens'], [scene?.middle ?? '?', 'Between the two'], ['The ERP', down ? 'Down for 40 minutes' : 'Needs to know']].map(([name, what], i) => (
          <li key={i} className={`${now?.[1] === i ? 'is-here' : ''}${now?.[1] === i && now[3] ? ' is-bad' : ''}${down && i === 2 && shown !== 'identity' ? ' is-down' : ''}`}>
            <strong>{name}</strong>
            <span>{shown === 'identity' && down ? (i === 1 ? 'Down' : i === 2 ? 'Up' : what) : what}</span>
          </li>
        ))}
      </ol>
      <section className="bn-panel fb-trace" aria-label="What happens when">
        <div className="bn-head">
          <h3>What happens when</h3>
          <span>{now ? now[0] : 'Not started'}</span>
        </div>
        {!moments.length && (
          <div className="sb-wait">
            <p>Choose a style, and its way from the shop to the ERP shows here, moment by moment.</p>
            {work.kind === 'stylepick' && (
              <ul className="sb-options" aria-label="The styles to choose from">
                {work.options.map((x) => (
                  <li key={x}>
                    <strong>{styleOf(x).name}</strong>
                    <span>{styleOf(x).oneLine}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {moments.length > 0 && (
          <ol>
            {moments.map(([clock, , text, bad], i) => (
              <li key={clock + text} className={`sb-row${i <= player.at ? ' is-over' : ''}${i === player.at ? ' is-here' : ''}${i <= player.at && bad ? ' is-bad' : ''}`}>
                <span className="fb-n">{clock}</span>
                <span className={i <= player.at || reading ? undefined : 'sb-later'}>{i <= player.at || reading ? text : 'Shows when you send the change'}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

/** The bench for the ways two systems can share data: how long it takes, and what happens when one of them is down. */
export function StyleBench({ lesson, choice }: BenchProps) {
  const { task, visit } = useGuide()
  const [on, setOn] = useState<{ work: Work; visit: number }>(() => ({ work: isWork(task) ? task : lesson.tasks.find(isWork)!, visit }))
  if (isWork(task) && visit !== on.visit) setOn({ work: task, visit })
  return <Journey key={on.visit} work={on.work} choice={isWork(task) ? choice : undefined} />
}
