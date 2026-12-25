import type { ReactNode } from 'react'
import { pathParts, usePath } from '../lib/router'
import type { Route } from '../lib/router'
import { LessonSkeleton, ModuleSkeleton } from './PathSkeletons'
import './page-skeleton.css'

function Bar({ className = '' }: { className?: string }) {
  return <span className={`page-skeleton-bar ${className}`} aria-hidden="true" />
}

function SearchAndFilters() {
  return (
    <>
      <div className="page-skeleton-search-field">
        <Bar className="page-skeleton-search-label" />
        <Bar className="page-skeleton-search" />
      </div>
      <div className="page-skeleton-filter-row">
        <Bar className="page-skeleton-label" />
        {[74, 112, 126, 86, 100, 118].map((width) => <Bar key={width} className={`page-skeleton-chip page-skeleton-width-${width}`} />)}
      </div>
      <div className="page-skeleton-filter-row">
        <Bar className="page-skeleton-label" />
        {[82, 144, 108, 124, 90, 114].map((width) => <Bar key={width} className={`page-skeleton-chip page-skeleton-width-${width}`} />)}
      </div>
    </>
  )
}

function BlueprintSkeleton() {
  return (
    <>
      <header className="page-skeleton-head">
        <Bar className="page-skeleton-eyebrow" />
        <Bar className="page-skeleton-title" />
      </header>
      <SearchAndFilters />
      <section className="page-skeleton-blueprint-group" aria-hidden="true">
        <div className="page-skeleton-blueprint-heading">
          <Bar className="page-skeleton-section-title" />
          <Bar className="page-skeleton-blueprint-count" />
        </div>
        <div className="page-skeleton-blueprint-grid">
          {[0, 1, 2, 3, 4, 5].map((card) => (
            <div className="page-skeleton-blueprint-card" key={card}>
              <Bar className="page-skeleton-blueprint-icon" />
              <span className="page-skeleton-blueprint-text">
                <Bar className="page-skeleton-blueprint-tag" />
                <Bar className="page-skeleton-blueprint-name" />
                <Bar className="page-skeleton-blueprint-summary" />
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

function ExplorerSkeleton() {
  return (
    <>
      <header className="page-skeleton-head">
        <Bar className="page-skeleton-eyebrow" />
        <Bar className="page-skeleton-title" />
        <Bar className="page-skeleton-copy" />
      </header>
      <div className="page-skeleton-tabs">{[86, 124, 96, 104, 88].map((width) => <Bar className={`page-skeleton-tab page-skeleton-width-${width}`} key={width} />)}</div>
      <div className="page-skeleton-card-grid">
        {[0, 1, 2, 3].map((card) => (
          <section className="page-skeleton-card" key={card} aria-hidden="true">
            <Bar className="page-skeleton-icon" />
            <Bar className="page-skeleton-card-title" />
            <Bar className="page-skeleton-copy" />
            <Bar className="page-skeleton-copy" />
          </section>
        ))}
      </div>
    </>
  )
}

function LearningPathSkeleton() {
  return (
    <>
      <header className="page-skeleton-head page-skeleton-path-head">
        <Bar className="page-skeleton-eyebrow" />
        <Bar className="page-skeleton-title" />
      </header>
      <div className="page-skeleton-path-count">
        {[92, 82].map((width) => <Bar className={`page-skeleton-chip page-skeleton-width-${width}`} key={width} />)}
      </div>
      <section className="page-skeleton-path-hero" aria-hidden="true">
        <div className="page-skeleton-path-copy">
          <Bar className="page-skeleton-eyebrow" />
          <Bar className="page-skeleton-detail-title" />
          <Bar className="page-skeleton-copy" />
          <div className="page-skeleton-path-actions"><Bar /><Bar /></div>
          <div className="page-skeleton-path-count"><Bar className="page-skeleton-width-86" /><Bar className="page-skeleton-width-104" /></div>
        </div>
        <div className="page-skeleton-path-score">
          <div className="page-skeleton-path-orb" />
        </div>
      </section>
      <section className="page-skeleton-path-track" aria-hidden="true">
        <div className="page-skeleton-path-track-head"><Bar className="page-skeleton-icon" /><Bar className="page-skeleton-section-title" /></div>
        <div className="page-skeleton-card-grid">
          {[0, 1, 2].map((card) => <div className="page-skeleton-card" key={card}><Bar className="page-skeleton-card-title" /><Bar className="page-skeleton-copy" /><Bar className="page-skeleton-copy" /></div>)}
        </div>
      </section>
    </>
  )
}

function GenericSkeleton() {
  return (
    <>
      <header className="page-skeleton-head">
        <Bar className="page-skeleton-eyebrow" />
        <Bar className="page-skeleton-title" />
        <Bar className="page-skeleton-copy" />
      </header>
      <div className="page-skeleton-tabs">{[90, 120, 104, 88].map((width) => <Bar className={`page-skeleton-tab page-skeleton-width-${width}`} key={width} />)}</div>
      <div className="page-skeleton-block">
        <Bar className="page-skeleton-section-title" />
        <Bar className="page-skeleton-copy" />
        <Bar className="page-skeleton-copy" />
        <Bar className="page-skeleton-copy page-skeleton-short" />
      </div>
    </>
  )
}

function LibrarySkeleton() {
  return (
    <>
      <header className="page-skeleton-head">
        <Bar className="page-skeleton-eyebrow" />
        <Bar className="page-skeleton-title" />
        <Bar className="page-skeleton-copy" />
      </header>
      <SearchAndFilters />
      <div className="page-skeleton-card-grid">
        {[0, 1, 2, 3, 4, 5].map((card) => (
          <section className="page-skeleton-card" key={card} aria-hidden="true">
            <Bar className="page-skeleton-icon" />
            <Bar className="page-skeleton-card-title" />
            <Bar className="page-skeleton-copy" />
            <Bar className="page-skeleton-copy" />
          </section>
        ))}
      </div>
    </>
  )
}

const EXPLORERS = new Set<Route>(['gcp', 'aws', 'azure', 'sap', 'infor'])
const LIBRARIES = new Set<Route>(['learn', 'saved', 'glossary', 'agents', 'skills'])

export function PageSkeleton({ route }: { route: Route }) {
  // The address can change while the page is still loading.
  usePath()
  const [, module, lesson] = route === 'learning-path' ? pathParts() : []
  let content: ReactNode
  if (lesson) content = <LessonSkeleton />
  else if (module) content = <ModuleSkeleton id={module} />
  else if (route === 'learning-path') content = <LearningPathSkeleton />
  else if (route === 'blueprints') content = <BlueprintSkeleton />
  else if (EXPLORERS.has(route)) content = <ExplorerSkeleton />
  else if (LIBRARIES.has(route)) content = <LibrarySkeleton />
  else content = <GenericSkeleton />

  return <div className={module ? 'page-skeleton is-inner' : 'page-skeleton'} data-route={route} role="status" aria-label="Loading page" aria-busy="true">{content}</div>
}
