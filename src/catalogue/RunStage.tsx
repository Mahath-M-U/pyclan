import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { stagger, steps } from 'motion'
import { animate } from 'motion/mini'
import { HeroBubbles } from '../components/HeroAmbient'
import './run-stage.css'

/** The steps of one round, how long each stays, and the words under the code. */
const STEPS = [
  { name: 'type', stays: 3000, caption: 'You write two lines of Python.' },
  { name: 'store', stays: 2600, caption: 'Line 1 stores "friend" in name.' },
  { name: 'read', stays: 2200, caption: 'Line 2 looks up what name holds.' },
  { name: 'show', stays: 2200, caption: 'Then print() shows the finished text.' },
  { name: 'rest', stays: 6000, caption: 'Two lines, and it is a real program.' },
]
const REST = STEPS.length - 1
const FLIGHT = 700
/** Typing, in seconds: each letter, the wait before the first line and the one before the second. */
const LETTER = 0.055
const LINE_STARTS = [0.2, 1.25]

const moves = () => window.matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)').matches

/** One element for each letter, so they can be typed. */
const letters = (text: string) => [...text].map((letter, i) => <span className="run-letter" key={i}>{letter}</span>)

/**
 * A two line program, typed and then run one step at a time: the value goes from
 * the code to Python's memory, from there into the text, and out on the screen.
 * It pauses and rests on the finished run, which is also all there is without motion.
 */
export function RunStage() {
  const [step, setStep] = useState(() => (moves() ? 0 : REST))
  const [paused, setPaused] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const ghost = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (paused || !moves()) return
    const timer = window.setTimeout(() => setStep((step + 1) % STEPS.length), STEPS[step].stays)
    return () => window.clearTimeout(timer)
  }, [step, paused])

  useEffect(() => {
    if (step !== 0 || !stage.current || !moves()) return
    const typing = [...stage.current.querySelectorAll('.run-text')].flatMap((line, i) => {
      const typed = line.querySelectorAll('.run-letter')
      const seconds = typed.length * LETTER
      return [
        animate(typed, { opacity: [0, 1] }, { duration: 0.01, delay: stagger(LETTER, { startDelay: LINE_STARTS[i] + LETTER }) }),
        animate(
          line.querySelector('.run-caret')!,
          { opacity: [0, 1, 1, 0], transform: ['translateX(0ch)', `translateX(${typed.length}ch)`] },
          {
            opacity: { duration: seconds + 0.3, delay: LINE_STARTS[i], times: [0, 0.01, 0.99, 1] },
            transform: { duration: seconds, delay: LINE_STARTS[i], ease: steps(typed.length, 'end') },
          },
        ),
      ]
    })
    return () => typing.forEach((t) => t.cancel())
  }, [step])

  // The value travels from where it was to where this step puts it.
  useEffect(() => {
    const box = stage.current
    const chip = ghost.current
    if (step === 0 || step === REST || !box || !chip || !moves()) return
    const origin = box.getBoundingClientRect()
    const place = (stop: number) => {
      const spot = box.querySelector(`[data-stop="${stop}"]`)!.getBoundingClientRect()
      const x = spot.left + spot.width / 2 - origin.left - chip.offsetWidth / 2
      const y = spot.top + spot.height / 2 - origin.top - chip.offsetHeight / 2
      return { x, y }
    }
    const from = place(step - 1)
    const to = place(step)
    const at = (x: number, y: number) => `translate(${x}px, ${y}px)`
    const flight = chip.animate(
      [
        { transform: at(from.x, from.y), opacity: 0 },
        { transform: at(from.x, from.y), opacity: 1, offset: 0.15 },
        { transform: at(to.x, to.y), opacity: 1, offset: 0.9 },
        { transform: at(to.x, to.y), opacity: 0 },
      ],
      { duration: FLIGHT, delay: 350, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' },
    )
    return () => flight.cancel()
  }, [step])

  const toggle = () => {
    setPaused(!paused)
    setStep(paused ? 0 : REST)
  }
  const label = paused ? 'Play the animation' : 'Pause the animation'

  return (
    <>
      <HeroBubbles paused={paused} />
      <div className="run-stage">
        <div className="run-window" data-step={STEPS[step].name} ref={stage}>
          <p className="run-file" aria-hidden="true">
            <i />
            hello.py
          </p>
          <div className="run-body" aria-hidden="true">
            <pre className="run-code">
              <code className="run-line">
                <span className="run-text">
                  {letters('name = ')}
                  <span className="tok-string" data-stop="0">{letters('"friend"')}</span>
                  <i className="run-caret" />
                </span>
              </code>
              <code className="run-line">
                <span className="run-text">
                  <span className="tok-builtin">{letters('print')}</span>
                  {letters('(')}
                  <span className="tok-string">{letters('f"Hello, ')}</span>
                  <span className="run-slot" data-stop="2">{letters('{name}')}</span>
                  <span className="tok-string">{letters('!"')}</span>
                  {letters(')')}
                  <i className="run-caret" />
                </span>
              </code>
            </pre>
            <div className="run-panels">
              <p className="run-panel run-memory">
                <span className="run-title">Python remembers</span>
                <span className="run-value">
                  name <span className="run-arrow">→</span> <b data-stop="1">"friend"</b>
                </span>
              </p>
              <p className="run-panel run-output">
                <span className="run-title">You see</span>
                <span className="run-value">
                  Hello, <b data-stop="3">friend</b>!
                </span>
              </p>
            </div>
          </div>
          <p className="run-caption" aria-hidden="true">
            <span key={step}>{STEPS[step].caption}</span>
          </p>
          <span className="run-ghost" ref={ghost} aria-hidden="true">
            {STEPS[step].name === 'show' ? 'friend' : '"friend"'}
          </span>
          <button type="button" className="run-toggle" aria-label={label} title={label} onClick={toggle}>
            {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </>
  )
}
