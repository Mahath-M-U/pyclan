import { useEffect, useState } from 'react'
import { GraduationCap } from 'lucide-react'
import { EXAMS } from '../path/tasks/certs/exams'
import type { CertArea, CertLessonDef } from '../path/tasks/certs/types'

const LOAD: Record<CertArea, () => Promise<{ LESSONS: CertLessonDef[] }>> = {
  aws: () => import('../path/tasks/certs/aws'),
  gcp: () => import('../path/tasks/certs/gcp'),
  azure: () => import('../path/tasks/certs/azure'),
  sap: () => import('../path/tasks/certs/sap'),
  infor: () => import('../path/tasks/certs/infor'),
}

/**
 * The certification labs of one platform, listed under each exam they prepare
 * for, on the platform's own Learn tab. The labs live in the learning path;
 * this only points to them. Loaded when the tab opens.
 */
export function CertLabs({ area }: { area: CertArea }) {
  const [lessons, setLessons] = useState<CertLessonDef[]>()
  useEffect(() => {
    let on = true
    void LOAD[area]().then((m) => on && setLessons(m.LESSONS))
    return () => {
      on = false
    }
  }, [area])
  // Opened from the list of every topic: bring the lab it named into view and mark it.
  const hash = typeof window === 'undefined' ? '' : window.location.hash.slice(1)
  const target = hash.startsWith(`cert-${area}-`) ? hash : ''
  useEffect(() => {
    if (lessons && target) requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView({ block: 'center' }))
  }, [lessons, target])
  if (!lessons) return null
  const codes = [...new Set(lessons.flatMap((l) => l.exams.map((e) => e.split(' ')[0])))].filter((c) => EXAMS[c])
  // A lab can stand under two exams; the anchor goes on its first place only.
  const inExam = (l: CertLessonDef, code: string) => l.exams.some((e) => e.startsWith(`${code} `) || e === code)
  const home = (l: CertLessonDef) => codes.find((c) => inExam(l, c))
  return (
    <section className="cert-labs" id={`cert-${area}`} aria-labelledby={`cert-labs-${area}`}>
      <h3 id={`cert-labs-${area}`} className="lib-group-title">
        <GraduationCap size={16} aria-hidden="true" /> Certification prep labs <span className="sim-count">{lessons.length}</span>
      </h3>
      <p className="cert-labs-note">Hands-on labs in the learning path, mapped to the official exam guides. They are practice, not a promise about the exam.</p>
      <div className="cert-labs-exams">
        {codes.map((code) => (
          <div key={code} className="cert-labs-exam">
            <p className="cert-labs-name">
              {EXAMS[code].name} <span>{code}</span>
            </p>
            {EXAMS[code].unverified && <p className="cert-labs-note">{EXAMS[code].unverified}</p>}
            <ul>
              {lessons
                .filter((l) => inExam(l, code))
                .map((l) => (
                  <li key={l.id} id={home(l) === code ? `cert-${area}-${l.id}` : undefined} className={home(l) === code && target === `cert-${area}-${l.id}` ? 'is-target' : undefined}>
                    <a href={`/learning-path/${l.module}/${l.area}-cert-${l.id}`}>
                      {l.title}
                    </a>
                    {home(l) === code && target === `cert-${area}-${l.id}` && <p className="cert-labs-sum">{l.summary}</p>}
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
