import type { ComponentType } from 'react'
import type { BenchId } from '../tasks/types'
import type { BenchProps } from '../guide/Lesson'

/** Every bench brings its own engine, so it loads with the first lesson that is worked on it. */
export const BENCH: Record<BenchId, () => Promise<{ default: ComponentType<BenchProps> }>> = {
  python: () => import('./PythonBench').then((m) => ({ default: m.PythonBench })),
  git: () => import('./GitBench').then((m) => ({ default: m.GitBench })),
  cloud: () => import('./CloudBench').then((m) => ({ default: m.CloudBench })),
  flow: () => import('./FlowBench').then((m) => ({ default: m.FlowBench })),
  erp: () => import('./ErpBench').then((m) => ({ default: m.ErpBench })),
  landscape: () => import('./LandscapeBench').then((m) => ({ default: m.LandscapeBench })),
  auth: () => import('./AuthBench').then((m) => ({ default: m.AuthBench })),
  connect: () => import('./ConnectBench').then((m) => ({ default: m.ConnectBench })),
  style: () => import('./StyleBench').then((m) => ({ default: m.StyleBench })),
}
