import { AWS_SDK } from './aws'
import { AZURE_SDK } from './azure'
import { GCP_SDK } from './gcp'
import { SAP_SDK } from './sap'
import type { PlatformSdk } from './types'

/** The SDK guides for each explorer, keyed by its route. */
export const SDK_BY_PLATFORM: Record<string, PlatformSdk> = {
  gcp: GCP_SDK,
  aws: AWS_SDK,
  azure: AZURE_SDK,
  sap: SAP_SDK,
}
