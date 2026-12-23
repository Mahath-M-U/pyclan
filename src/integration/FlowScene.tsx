import { useEffect, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'
import { Files, Globe, Inbox, KeyRound, ListOrdered, Lock, MailX, Pause, Play, Plus, RadioTower, Repeat2, RotateCcw, ShieldCheck } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { FlowSpeed } from '../components/FlowSpeed'
import { COMPOSITE_SPEED, useFlowSpeed } from '../lib/flowSpeed'
import type { SystemId } from './data'
import { endName } from './ends'
import { isQueued } from './engine'
import type { FlowResult, FlowSettings } from './engine'
import { PHASES, captionOf, middleOf } from './scene'
import type { Phase } from './scene'
import { ServiceIcon } from './ServiceParts'
import { serviceOf } from './services'
import { SystemIcon } from './shared'

const TILE_NAME: Record<SystemId | 'other', string> = { gcp: 'Google Cloud', aws: 'AWS', azure: 'Azure', sap: 'SAP', infor: 'Infor LN', other: 'Another system' }
const MIDDLE_ICON: Record<FlowSettings['style'], LucideIcon> = { api: Inbox, events: RadioTower, cdc: ListOrdered, batch: Files }
/** How many records are on a link at once: files travel alone, changes in a stream. */
const DOTS: Record<FlowSettings['style'], number> = { api: 2, events: 3, cdc: 5, batch: 1 }
/** How long each phase stays at normal speed. */
const PHASE_MS = 5200

const n = (x: number) => x.toLocaleString('en-US')
const nextPhase = (p: Phase) => PHASES[(PHASES.findIndex((x) => x.id === p) + 1) % PHASES.length].id

function EndIcon({ s, end }: { s: FlowSettings; end: 'from' | 'to' }) {
  const service = serviceOf(s[`${end}Id`])
  return service ? <ServiceIcon s={service} size={20} /> : <SystemIcon id={s[end]} size={20} />
}

type WireMode = 'flow' | 'lost' | 'blocked' | 'drain'

function Wire({ mode, dots, answers, className = '' }: { mode: WireMode; dots: number; answers?: boolean; className?: string }) {
  const count = mode === 'blocked' ? 0 : mode === 'drain' ? dots * 2 : dots
  const at = (i: number) => ({ '--at': i / count }) as CSSProperties
  return (
    <span className={`scene-wire is-${mode} ${className}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i key={`${mode}${i}`} className="scene-dot" style={at(i)} />
      ))}
      {answers && mode === 'flow' && Array.from({ length: count }, (_, i) => <i key={`a${i}`} className="scene-dot is-answer" style={at(i)} />)}
    </span>
  )
}

interface PartProps {
  className: string
  /** What a click does. Without it, the part is only a picture. */
  action?: string
  pressed?: boolean
  onClick?: () => void
  children: ReactNode
}

/** A part of the picture: a button where the reader may change it, plain otherwise. */
function Part({ className, action, pressed, onClick, children }: PartProps) {
  if (!onClick) return <span className={className}>{children}</span>
  return (
    <button type="button" className={`${className} is-live`} aria-label={action} aria-pressed={pressed} title={action} onClick={onClick}>
      {children}
    </button>
  )
}

interface FlowSceneProps {
  s: FlowSettings
  r: FlowResult
  /** Lets the reader change the flow by clicking its parts. */
  onChange?: (patch: Partial<FlowSettings>) => void
  /** Which settings may be changed; all of them if left out. */
  editable?: (keyof FlowSettings)[]
  /** Leaves out the identity, network and receiver labels, for pictures about the style alone. */
  plain?: boolean
  /** A control of the page's own, first in the bar. */
  lead?: ReactNode
}

/**
 * One integration flow as a moving picture. With an outage it plays three
 * phases, so a loss, a queue filling up and a late delivery can be watched
 * instead of read about. The caption says the same in words.
 */
export function FlowScene({ s, r, onChange, editable, plain, lead }: FlowSceneProps) {
  const still = useReducedMotion() ?? false
  const [speed, setSpeed] = useFlowSpeed(COMPOSITE_SPEED)
  const [paused, setPaused] = useState(false)
  const [phase, setPhase] = useState<Phase>(s.outage ? 'down' : 'normal')
  // Choosing a phase stays on it; "Replay" goes back to playing all three.
  const [held, setHeld] = useState(false)
  const [outage, setOutage] = useState(s.outage)
  if (outage !== s.outage) {
    setOutage(s.outage)
    setPhase(s.outage ? 'down' : 'normal')
    setHeld(false)
  }

  const playing = s.outage && !paused && !held && !still
  useEffect(() => {
    if (!playing) return
    const t = window.setTimeout(() => setPhase(nextPhase), PHASE_MS / speed)
    return () => window.clearTimeout(t)
  }, [playing, phase, speed])

  const can = (key: keyof FlowSettings) => !!onChange && (!editable || editable.includes(key))
  /** Click behaviour for a setting that may be changed, and nothing otherwise. */
  const set = (key: keyof FlowSettings, patch: Partial<FlowSettings>) => (can(key) ? () => onChange!(patch) : undefined)

  const to = endName(s, 'to')
  const middle = middleOf(s)
  const queued = isQueued(s)
  const down = phase === 'down'
  const after = phase === 'after'
  const dots = DOTS[s.style]
  const MiddleIcon = MIDDLE_ICON[s.style]
  // A daily run mostly misses the hour, so no count is claimed for it.
  const waiting = s.style !== 'batch'

  return (
    <figure className={`scene${paused ? ' is-paused' : ''}`} data-style={s.style} data-phase={phase} style={{ '--flow-speed': speed } as CSSProperties}>
      <div className="scene-bar">
        {lead}
        {s.outage && (
          <div className="scene-phases" role="group" aria-label="Moment to show">
            {PHASES.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={phase === p.id}
                onClick={() => {
                  setPhase(p.id)
                  setHeld(true)
                }}
              >
                {p.label}
                {playing && phase === p.id && <span key={`${p.id}${speed}`} className="scene-progress" aria-hidden="true" />}
              </button>
            ))}
          </div>
        )}
        <span className="scene-tools">
          {held && !still && (
            <button type="button" className="button button-outline sim-tool" onClick={() => { setHeld(false); setPaused(false); setPhase('normal') }}>
              <RotateCcw size={16} aria-hidden="true" />
              Replay
            </button>
          )}
          <button type="button" className="button button-outline sim-tool flow-pause" onClick={() => setPaused(!paused)}>
            {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
            {paused ? 'Play' : 'Pause'}
          </button>
          <FlowSpeed className="flow-speed" value={speed} onChange={setSpeed} />
        </span>
      </div>

      <div className={`scene-stage${middle ? '' : ' is-direct'}`} role="group" aria-label={`Picture of the flow from ${endName(s, 'from')} to ${to}. The text below describes it.`}>
        {!plain && (
          <Part
            className={`scene-chip scene-net ${s.network === 'private' ? 'is-good' : 'is-weak'}`}
            action={s.network === 'private' ? 'Private link. Change to the public internet' : 'Public internet. Change to a private link'}
            onClick={set('network', { network: s.network === 'private' ? 'internet' : 'private' })}
          >
            {s.network === 'private' ? <Lock size={13} aria-hidden="true" /> : <Globe size={13} aria-hidden="true" />}
            {s.network === 'private' ? 'Private link' : 'Public internet'}
          </Part>
        )}

        <span className="scene-tile scene-from">
          <span className="scene-icon">
            <EndIcon s={s} end="from" />
          </span>
          {serviceOf(s.fromId)?.name ?? TILE_NAME[s.from]}
        </span>

        {middle ? (
          <>
            <Wire className="scene-wire-in" mode="flow" dots={dots} />
            <Part className="scene-tile scene-middle" action={s.style === 'api' ? 'Queue. Remove it' : undefined} onClick={s.style === 'api' ? set('buffer', { buffer: false }) : undefined}>
              <span className="scene-icon">
                <MiddleIcon size={20} strokeWidth={1.75} aria-hidden="true" />
              </span>
              {middle.name}
              <span className="scene-pile" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <i key={i} style={{ '--at': i } as CSSProperties} />
                ))}
              </span>
              {down && waiting && <span className="scene-count is-wait">{n(r.perHour)} waiting</span>}
            </Part>
            <Wire className="scene-wire-out" mode={down ? 'blocked' : after ? 'drain' : 'flow'} dots={dots} />
          </>
        ) : (
          <Wire className="scene-wire-direct" mode={down ? 'lost' : 'flow'} dots={dots} answers />
        )}

        <Part
          className={`scene-tile scene-to${down ? ' is-down' : ''}`}
          action={s.outage ? `${to} is set to go down for an hour. Keep it up` : `Take ${to} down for an hour`}
          pressed={s.outage}
          onClick={set('outage', { outage: !s.outage })}
        >
          <span className="scene-icon">
            <EndIcon s={s} end="to" />
          </span>
          {serviceOf(s.toId)?.name ?? TILE_NAME[s.to]}
          {down && <span className="scene-count is-bad">Down</span>}
          {after && r.duplicates > 0 && <span className="scene-count is-wait">{n(r.duplicates)} twice</span>}
        </Part>

        {!plain && (
          <Part
            className={`scene-chip scene-auth ${s.auth === 'federated' ? 'is-good' : 'is-weak'}`}
            action={s.auth === 'federated' ? 'Federated identity. Change to stored keys' : 'Stored key. Change to federated identity'}
            onClick={set('auth', { auth: s.auth === 'federated' ? 'keys' : 'federated' })}
          >
            {s.auth === 'federated' ? <ShieldCheck size={13} aria-hidden="true" /> : <KeyRound size={13} aria-hidden="true" />}
            {s.auth === 'federated' ? 'Federated' : 'Stored key'}
          </Part>
        )}

        <span className="scene-under">
          {!middle && s.outage && phase !== 'normal' && (
            <span key={r.lost} className="scene-count is-bad is-lost">
              {n(r.lost)} lost
            </span>
          )}
          {!middle && can('buffer') && (
            <button type="button" className="scene-add" onClick={() => onChange!({ buffer: true })}>
              <Plus size={14} aria-hidden="true" />
              Add a queue
            </button>
          )}
          {queued && s.deadLetter && (
            <>
              <span className="scene-drop" aria-hidden="true">
                <i className="scene-dot is-bad" />
              </span>
              <Part className="scene-dlq" action="Dead-letter queue. Remove it" onClick={set('deadLetter', { deadLetter: false })}>
                <MailX size={14} aria-hidden="true" />
                Dead letters
              </Part>
            </>
          )}
          {queued && !s.deadLetter && can('deadLetter') && (
            <button type="button" className="scene-add" onClick={() => onChange!({ deadLetter: true })}>
              <Plus size={14} aria-hidden="true" />
              Dead letters
            </button>
          )}
        </span>

        {!plain && (
          <Part
            className={`scene-chip scene-idem ${s.idempotent ? 'is-good' : 'is-weak'}`}
            action={s.idempotent ? 'Idempotent receiver: repeats are harmless. Turn it off' : 'Repeats are applied twice. Make the receiver idempotent'}
            onClick={set('idempotent', { idempotent: !s.idempotent })}
          >
            <Repeat2 size={13} aria-hidden="true" />
            {s.idempotent ? 'Idempotent' : 'No repeat check'}
          </Part>
        )}
      </div>

      <figcaption className="scene-note" aria-live={held || !s.outage ? 'polite' : 'off'}>
        <span key={phase} className="scene-note-text">
          {captionOf(s, r, phase)}
        </span>
        {onChange && <span className="scene-hint">Click a part of the picture to change it.</span>}
      </figcaption>
    </figure>
  )
}
