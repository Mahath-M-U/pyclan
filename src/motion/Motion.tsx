import { useState } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, LazyMotion, MotionConfig } from 'motion/react'
import * as m from 'motion/react-m'
import { DUR, EASE_OUT, from, loadFeatures } from './ready'

// Do not use AnimatePresence's "popLayout" mode on this site: it adds a
// <style> tag, which the Content-Security-Policy in vercel.json blocks.

/** Wraps the site. People who ask their system for less motion get fades only. */
export function MotionRoot({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: DUR.enter, ease: EASE_OUT }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  )
}

/**
 * A page's entrance. Pages only animate in: they read the address as they
 * render, so a page kept on screen to animate out would show the wrong content.
 */
export function PageEnter({ children }: { children: ReactNode }) {
  return (
    <m.div initial={from({ opacity: 0, y: 8 })} animate={{ opacity: 1, y: 0 }}>
      {children}
    </m.div>
  )
}

interface TabPanelProps {
  /** The open tab. */
  id: string
  /** Every tab id in the order shown, so the panel slides in from the side you moved towards. */
  order: readonly string[]
  children: ReactNode
}

export function TabPanel({ id, order, children }: TabPanelProps) {
  const index = order.indexOf(id)
  const [last, setLast] = useState({ index, side: 0 })
  if (index !== last.index) setLast({ index, side: index > last.index ? 1 : -1 })
  return (
    <m.div
      key={id}
      className="tab-panel"
      // The first panel arrives with its page, so it has no entrance of its own.
      initial={last.side === 0 ? false : from({ opacity: 0, x: last.side * 8 })}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: DUR.change, ease: EASE_OUT }}
    >
      {children}
    </m.div>
  )
}

/** The mark on the chosen item of a set; it glides from the old choice to the new one. */
export function ActiveMark({ on, group, className }: { on: boolean; group: string; className: string }) {
  if (!on) return null
  return (
    <m.span
      layoutId={group}
      className={className}
      initial={false}
      aria-hidden="true"
      transition={{ type: 'spring', stiffness: 520, damping: 42 }}
    />
  )
}

/** Content that appears after an action, such as an answer or a solution. */
export function Reveal({ children }: { children: ReactNode }) {
  return (
    <m.div initial={from({ opacity: 0, y: 8 })} animate={{ opacity: 1, y: 0 }}>
      {children}
    </m.div>
  )
}

/** One row of a list that comes in row by row. Later rows share the last delay, so long lists stay quick. */
export function StaggerItem({ index = 0, className, children, ...data }: { index?: number; className?: string; children: ReactNode; 'data-sd'?: string }) {
  return (
    <m.li
      {...data}
      className={className}
      initial={from({ opacity: 0, y: 8 })}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 6) * 0.025, duration: DUR.enter, ease: EASE_OUT }}
    >
      {children}
    </m.li>
  )
}

/** A panel that opens and closes by height. */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <m.div key="panel" style={{ overflow: 'hidden' }} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: DUR.change, ease: EASE_OUT }}>
          {children}
        </m.div>
      )}
    </AnimatePresence>
  )
}
