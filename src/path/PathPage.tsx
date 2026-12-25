import { useEffect, useState } from 'react'
import { pathParts, usePath } from '../lib/router'
import { lessonSeo, moduleSeo } from '../seo/itemSeo'
import { useItemSeo } from '../seo/useItemSeo'
import { hrefOf, kindOf, lessonBySlug, trackOf } from './course'
import { moduleById } from './modules'
import { Overview } from './Overview'
import { PlanDialog } from './PlanDialog'
import { Lesson } from './guide/Lesson'
import { dropOldKey, journeyOf, planAsked, setPlan, useProgress } from './progress'
import { platformsFor } from './preload'
import { Unit } from './Unit'
import './path.css'

/** "Learning path": the reader's own route through Python, Git, cloud, AI and ERP, as lessons to work through. */
export function PathPage() {
  usePath()
  const progress = useProgress()
  const [editing, setEditing] = useState(false)
  const [, part = '', slug] = pathParts()
  const asked = moduleById(part)
  // An unknown lesson, such as an address from an earlier version, shows its module.
  const entry = asked && lessonBySlug(asked.id, slug)
  // A lesson that has moved is shown in the module it belongs to now.
  const module = entry ? moduleById(entry.module) : asked
  const journey = journeyOf(progress)
  const { cloud, erp } = platformsFor(entry, journey.topics)

  // The other lessons are steps through a topic that has a page elsewhere, so they count as part of their module.
  const own = entry?.own ? entry : undefined
  useItemSeo(own ? lessonSeo(own, kindOf(own)) : module && moduleSeo(module, trackOf(module).label), slug, own && hrefOf(own))
  useEffect(dropOldKey, [])

  return (
    <>
      {entry ? (
        <Lesson
          key={entry.id}
          entry={entry}
          module={module!}
          cloud={cloud}
          erp={erp}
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
