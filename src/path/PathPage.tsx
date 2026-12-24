import { useEffect, useRef, useState } from 'react'
import { pathParts, usePath } from '../lib/router'
import { moduleSeo } from '../seo/itemSeo'
import { useItemSeo } from '../seo/useItemSeo'
import { lessonBySlug, platformOf, trackOf } from './course'
import { moduleById } from './modules'
import { Overview } from './Overview'
import { PlanDialog } from './PlanDialog'
import { Lesson } from './guide/Lesson'
import { dropOldKey, journeyOf, planAsked, setPlan, useProgress } from './progress'
import type { CloudId } from './tasks/types'
import { Unit } from './Unit'
import './path.css'

const CLOUDS: CloudId[] = ['gcp', 'aws', 'azure']

/** "Learning path": the reader's own route through Python, Git, cloud, AI and ERP, as lessons to work through. */
export function PathPage() {
  const path = usePath()
  const progress = useProgress()
  const [editing, setEditing] = useState(false)
  const [, part = '', slug] = pathParts()
  const module = moduleById(part)
  // An unknown lesson, such as an address from an earlier version, shows its module.
  const entry = module && lessonBySlug(module.id, slug)
  const journey = journeyOf(progress)
  // Lessons that suit every cloud use the names of the first one in the plan.
  const own = entry && platformOf(entry)
  const cloud = CLOUDS.find((c) => c === own) ?? CLOUDS.find((c) => journey.topics.includes(c)) ?? 'gcp'

  useItemSeo(module && moduleSeo(module, trackOf(module).label), slug)
  useEffect(dropOldKey, [])

  // A lesson opened from a link starts at its top. Back and Forward keep the place the browser remembers.
  // The time of the last Back or Forward: a flag could stay set after a popstate that changed nothing here, and the next link would keep the old place.
  const shown = useRef(path)
  const backAt = useRef(-Infinity)
  useEffect(() => {
    const onBack = () => {
      backAt.current = performance.now()
    }
    window.addEventListener('popstate', onBack, true)
    return () => window.removeEventListener('popstate', onBack, true)
  }, [])
  useEffect(() => {
    if (shown.current === path) return
    shown.current = path
    if (performance.now() - backAt.current > 500) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [path])

  return (
    <>
      {entry ? (
        <Lesson
          key={entry.id}
          entry={entry}
          module={module!}
          cloud={cloud}
          erp={journey.topics.includes('infor') && !journey.topics.includes('sap') ? 'infor' : 'sap'}
          score={journey.score}
        />
      ) : module ? (
        <Unit key={module.id} module={module} journey={journey} />
      ) : (
        <Overview journey={journey} onPlan={() => setEditing(true)} />
      )}
      <PlanDialog
        // Asked once, and only on the overview: someone who came for one module gets to read it.
        open={editing || (!progress.asked && !module)}
        plan={progress.plan}
        onClose={() => {
          setEditing(false)
          planAsked()
        }}
        onSave={(plan) => {
          setPlan(plan)
          setEditing(false)
        }}
      />
    </>
  )
}
