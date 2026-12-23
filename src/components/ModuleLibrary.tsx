import * as m from 'motion/react-m'
import { StaggerItem } from '../motion/Motion'
import type { CSSProperties } from 'react'
import { LessonLink } from './LessonLink'
import { moduleItemId } from './moduleData'
import type { PlatformModule } from './moduleData'

function firstSentence(text: string): string {
  const m = text.match(/^.*?[.!?](\s|$)/)
  return (m ? m[0] : text).trim()
}

function tint(colors: Record<string, string>, group: string): CSSProperties {
  return { ['--cat' as string]: colors[group] ?? 'var(--ink-soft)' }
}

interface GridProps {
  mods: PlatformModule[]
  colors: Record<string, string>
  onOpen: (itemId: string) => void
  note?: string
}

/** The landing grid: every module as a tile with its icon and first sentence. */
export function ModuleGrid({ mods, colors, onOpen, note }: GridProps) {
  const groups = [...new Set(mods.map((m) => m.group))]
  return (
    <div className="lib-grid-wrap">
      {note && <p className="sim-note">{note}</p>}
      {groups.map((g) => {
        const items = mods.filter((m) => m.group === g)
        return (
          <section key={g} className="lib-group" aria-label={g}>
            <h3 className="lib-group-title">
              {g} <span className="sim-count">{items.length}</span>
            </h3>
            <ul className="lib-grid">
              {items.map((mod, i) => {
                const Icon = mod.icon
                return (
                  <StaggerItem key={mod.id} index={i}>
                    <button type="button" className="lib-tile" style={tint(colors, g)} onClick={() => onOpen(moduleItemId(mod.id))}>
                      <m.span layoutId={`tile-${mod.id}`} className="lib-tile-icon" aria-hidden="true">
                        <Icon size={20} strokeWidth={1.75} />
                      </m.span>
                      <span className="lib-tile-text">
                        <span className="lib-tile-name">
                          {mod.name}
                          {mod.code && <span className="lib-tile-code">{mod.code}</span>}
                        </span>
                        <span className="lib-tile-sum">{firstSentence(mod.summary)}</span>
                      </span>
                    </button>
                  </StaggerItem>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

/** The detail view of one module. */
export function ModuleDetail({ mod, colors, area }: { mod: PlatformModule; colors: Record<string, string>; area: 'sap' | 'infor' }) {
  const Icon = mod.icon
  return (
    <article className="gcp-detail comp-detail" aria-labelledby={`mod-${mod.id}-title`}>
      <div className="comp-head">
        <m.span key={mod.id} layoutId={`tile-${mod.id}`} className="comp-icon lib-tile-icon" style={tint(colors, mod.group)} aria-hidden="true">
          <Icon size={20} strokeWidth={1.75} />
        </m.span>
        <div>
          <p className="sim-inspect-cat">{mod.group}</p>
          <h3 id={`mod-${mod.id}-title`}>
            {mod.name}
            {mod.code && <span className="lib-tile-code">{mod.code}</span>}
          </h3>
        </div>
      </div>
      <p className="gcp-detail-summary">{mod.summary}</p>
      <LessonLink href={`/learn/${area}/${mod.id}`} />
      <div className="mod-cols">
        <section>
          <h4 className="mod-h4">What it covers</h4>
          <ul className="sap-list">
            {mod.covers.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
        <section>
          <h4 className="mod-h4">Where you meet it</h4>
          <p className="comp-overview">{mod.meetIt}</p>
          <h4 className="mod-h4">How it connects</h4>
          <p className="comp-overview">{mod.connects}</p>
        </section>
      </div>
      <p className="sim-note">
        Source:{' '}
        <a className="sim-doc" href={mod.doc.url} target="_blank" rel="noreferrer">
          {mod.doc.label}
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
        . Written by AI from that page and general product knowledge, so check the page before you rely on a detail.
      </p>
    </article>
  )
}
