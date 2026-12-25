import type { ProcessDef, Values } from '../process/types'
import { R2R_DEF, runR2R } from './ledger'
import type { R2RSettings } from './ledger'
import { MAKE_DEF, runMake } from './make'
import type { MakeSettings } from './make'
import type { ProcessId, ProcessResult } from './model'
import { P2P_DEF, runP2P } from './purchase'
import type { P2PSettings } from './purchase'
import { O2C_DEF, runO2C } from './sales'
import type { O2CSettings } from './sales'
import { S2P_DEF, runS2P } from './sourcing'
import type { S2PSettings } from './sourcing'

/**
 * A small model of five Infor LN processes. It follows Infor's LN
 * documentation: which steps are mandatory, which sessions run them, what
 * blocks an order, how purchase invoices are matched and approved, and where
 * Financials gets involved. Configuration that varies by company is
 * simplified, and each simplification is labelled.
 */

export const LN_PROCESSES: ProcessDef[] = [O2C_DEF, P2P_DEF, S2P_DEF, MAKE_DEF, R2R_DEF]
export const lnProcess = (id: string) => LN_PROCESSES.find((p) => p.id === id)!

export function runLn(id: ProcessId, s: Values): ProcessResult {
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

export { DEFAULT_O2C } from './sales'
export type { O2CSettings } from './sales'
export { DEFAULT_P2P } from './purchase'
export type { P2PSettings } from './purchase'
export { DEFAULT_S2P } from './sourcing'
export type { S2PSettings } from './sourcing'
export { DEFAULT_MAKE } from './make'
export type { MakeSettings } from './make'
export { DEFAULT_R2R } from './ledger'
export type { R2RSettings } from './ledger'
export type { Integration, ProcessId, ProcessResult, ProcessStep } from './model'
