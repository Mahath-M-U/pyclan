import { Shapes } from 'lucide-react'
import type { PlatformChoice } from '../agentic/platforms'

const LOGOS: Partial<Record<PlatformChoice, string>> = {
  gcp: 'gcp.svg',
  aws: 'aws.svg',
  azure: 'azure.svg',
  sap: 'sap.svg',
  infor: 'infor.png',
}

/** The original brand mark beside a platform name. General keeps a colored generic icon. */
export function PlatformIcon({ id, size = 15 }: { id: PlatformChoice; size?: number }) {
  if (id === 'general') return <Shapes size={size} className="platform-general-icon" aria-hidden="true" />
  const logo = LOGOS[id]
  if (!logo) return null
  return (
    <>
      <img className={id === 'aws' ? 'platform-brand-icon platform-brand-icon-light' : 'platform-brand-icon'} src={`/brand/platforms/${logo}`} width={size} height={size} alt="" />
      {id === 'aws' && <img className="platform-brand-icon platform-brand-icon-dark" src="/brand/platforms/aws-dark.svg" width={size} height={size} alt="" />}
    </>
  )
}
