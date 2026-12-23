import { Box, Building2, Cloud, Factory, Shapes, Triangle } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { PlatformChoice } from '../agentic/platforms'

/**
 * Generic Lucide shapes that tell the platforms apart, not the vendors' logos:
 * the trademarks page says why. SAP and Infor keep their sidebar icons.
 */
const ICONS: Record<PlatformChoice, LucideIcon> = { general: Shapes, gcp: Cloud, aws: Box, azure: Triangle, sap: Building2, infor: Factory }

/** The icon beside a platform's name in a toggle. Takes the colour of the text. */
export function PlatformIcon({ id, size = 15 }: { id: PlatformChoice; size?: number }) {
  const Icon = ICONS[id]
  return <Icon size={size} aria-hidden="true" />
}
