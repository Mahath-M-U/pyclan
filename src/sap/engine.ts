import type { ProcessDef, Values } from '../process/types'
import { MAKE_DEF, runMake } from './make'
import type { MakeSettings } from './make'
import type { ProcessId, ProcessResult } from './model'
import { O2C_DEF, runO2C } from './o2c'
import type { O2CSettings } from './o2c'
import { P2P_DEF, runP2P } from './p2p'
import type { P2PSettings } from './p2p'
import { R2R_DEF, runR2R } from './r2r'
import type { R2RSettings } from './r2r'
import { S2P_DEF, runS2P } from './s2p'
import type { S2PSettings } from './s2p'

/**
 * A small model of five SAP S/4HANA business processes. It follows SAP
 * Learning: which steps create documents, which post to accounting and how,
 * and what blocks a step. Amounts are invented, taxes are left out, and each
 * simplification is labelled.
 */

export const SAP_PROCESSES: ProcessDef[] = [O2C_DEF, P2P_DEF, S2P_DEF, MAKE_DEF, R2R_DEF]
export const sapProcess = (id: string) => SAP_PROCESSES.find((p) => p.id === id)!

export function runSap(id: ProcessId, s: Values): ProcessResult {
  const values: unknown = s
  switch (id) {
    case 'o2c':
      return runO2C(values as O2CSettings)
    case 'p2p':
      return runP2P(values as P2PSettings)
    case 's2p':
      return runS2P(values as S2PSettings)
    case 'r2r':
      return runR2R(values as R2RSettings)
    case 'plan':
      return runMake(values as MakeSettings)
  }
}

export { DEFAULT_O2C, runO2C } from './o2c'
export type { O2CSettings } from './o2c'
export { DEFAULT_P2P, runP2P } from './p2p'
export type { P2PSettings } from './p2p'
export { DEFAULT_S2P } from './s2p'
export type { S2PSettings } from './s2p'
export { DEFAULT_MAKE } from './make'
export type { MakeSettings } from './make'
export { DEFAULT_R2R } from './r2r'
export type { R2RSettings } from './r2r'
export type { Account, BusinessDocument, JournalEntry, ProcessId, ProcessResult, ProcessStep } from './model'
