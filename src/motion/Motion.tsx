import { createContext, Suspense, useContext, useLayoutEffect, useRef } from 'react'
import type { ReactNode, RefObject } from 'react'
import { AnimatePresence, LazyMotion, MotionConfig } from 'motion/react'
import * as m from 'motion/react-m'
import { DUR, EASE_OUT, from, loadFeatures } from './ready'
import { TabSkeleton } from '../components/TabSkeleton'
import type { TabSkeletonLayout } from '../components/TabSkeleton'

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

const InTabPanel = createContext(false)

interface TabPanelProps {
  /** The open tab. */
  id: string
  skeleton?: TabSkeletonLayout
  children: ReactNode
}

function revealPanel(panel: HTMLElement | null, fromSkeleton = false) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  return panel?.animate?.(
    [{ opacity: fromSkeleton ? 0.72 : 0.86 }, { opacity: 1 }],
    { duration: fromSkeleton ? 210 : 180, easing: `cubic-bezier(${EASE_OUT.join(',')})` },
  )
}

/** Fades the active panel on a tab change, including panels that stay mounted. */
export function usePanelFade<T extends HTMLElement>(id: string) {
  const panel = useRef<T>(null)
  const previous = useRef(id)

  useLayoutEffect(() => {
    if (previous.current === id) return
    previous.current = id
    const fade = revealPanel(panel.current)
    return () => fade?.cancel()
  }, [id])

  return panel
}

function LoadingTab({ previous, skeleton }: { previous: RefObject<string | null>; skeleton?: TabSkeletonLayout }) {
  useLayoutEffect(() => {
    previous.current = null
  }, [previous])
  return <div className="tab-panel"><TabSkeleton layout={skeleton} /></div>
}

function ReadyTab({ id, previous, children }: TabPanelProps & { previous: RefObject<string | null> }) {
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (previous.current === id) return
    revealPanel(panel.current, previous.current === null)
    previous.current = id
  }, [id, previous])

  return (
    <div className="tab-panel" ref={panel}>
      <InTabPanel.Provider value>{children}</InTabPanel.Provider>
    </div>
  )
}

export function TabPanel({ id, skeleton, children }: TabPanelProps) {
  const previous = useRef<string | null>(id)
  return (
    <Suspense key={id} fallback={<LoadingTab previous={previous} skeleton={skeleton} />}>
      <ReadyTab id={id} previous={previous}>{children}</ReadyTab>
    </Suspense>
  )
}

/** The mark on the chosen item of a set; it glides from the old choice to the new one. */
export function ActiveMark({ on, group, className, elastic = false }: { on: boolean; group: string; className: string; elastic?: boolean }) {
  if (!on) return null
  return (
    <m.span
      layoutId={group}
      className={className}
      initial={false}
      aria-hidden="true"
      transition={elastic
        ? { type: 'spring', stiffness: 430, damping: 23, mass: 0.7 }
        : { type: 'spring', stiffness: 520, damping: 42 }}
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
  const inTabPanel = useContext(InTabPanel)
  return (
    <m.li
      {...data}
      className={className}
      initial={inTabPanel ? false : from({ opacity: 0, y: 8 })}
      animate={{ opacity: 1, y: 0 }}
      transition={inTabPanel ? { duration: 0 } : { delay: Math.min(index, 6) * 0.025, duration: DUR.enter, ease: EASE_OUT }}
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
