import { useEffect, useState } from 'react'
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
  // Lessons that suit every cloud use the names of the first one in the plan.
  const own = entry && platformOf(entry)
  const cloud = CLOUDS.find((c) => c === own) ?? CLOUDS.find((c) => journey.topics.includes(c)) ?? 'gcp'

  useItemSeo(module && moduleSeo(module, trackOf(module).label), slug)
  useEffect(dropOldKey, [])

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
