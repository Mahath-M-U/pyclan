import type { DocLink, Kind } from '../explorer/types'

/** One step of a guide: what to do, why, and the code that does it. */
export interface SdkStep {
  title: string
  body: string
  code: string
  /** Shell commands get a terminal frame instead of Python highlighting. */
  shell?: boolean
}

/** How to use one component from Python, step by step. */
export interface SdkGuide {
  /** Which explorer component this guide belongs to: a cloud kind, or an SAP module id. */
  kind: Kind | string
  /** Shown in the list; defaults to the component's name in the catalog. */
  title?: string
  /** The libraries the guide installs, with their official pages. */
  packages: DocLink[]
  /** One sentence: what the library lets your code do with this component. */
  summary: string
  /** What the vendor's library does not cover, or a caution. Guides use only the vendor's own libraries. */
  note?: string
  steps: SdkStep[]
  /** The official pages the steps were written from. */
  docs: DocLink[]
  /**
   * What the build checks against the installed libraries: a dotted path to a
   * class or function with the keyword arguments the steps pass, such as
   * "google.cloud.storage.Bucket.blob(blob_name)", or a boto3 operation with
   * its parameters, such as "boto3:s3.put_object(Bucket,Key,Body)".
   */
  checks: string[]
}

/** Steps that every guide on a platform starts from: sign-in and a project. */
export interface SdkSetup {
  title: string
  body: string
  code: string
  shell?: boolean
}

/** A component without a guide, and why. */
export interface SdkGap {
  kinds: (Kind | string)[]
  /** Names to show, for platforms without a catalog. */
  names?: string[]
  reason: string
}

export interface PlatformSdk {
  /** Short lede for the tab. */
  intro: string
  setup: SdkSetup[]
  guides: SdkGuide[]
  gaps: SdkGap[]
  /** The library versions the checks ran against, and when. */
  checkedWith: string
}
