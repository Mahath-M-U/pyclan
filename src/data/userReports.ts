/**
 * What users report about cloud platforms and services, shown on the Compare
 * page apart from documented facts. Add a report only with a named source, a
 * link and a date. `about` lists what it covers: "<platform>" for a whole
 * platform, or "<platform>:<kind>" for one service, for example "gcp:run".
 */
export interface UserReport {
  id: string
  about: string[]
  title: string
  /** Who was asked, and what the figures measure and don't measure. */
  summary: string
  /** Figures as the source gives them, platform by platform. */
  figures?: { label: string; gcp?: string; aws?: string; azure?: string }[]
  source: string
  url: string
  /** When the source was published, as YYYY-MM-DD. */
  date: string
}

const ALL = ['gcp', 'aws', 'azure']

export const USER_REPORTS: UserReport[] = [
  {
    id: 'so-2026',
    about: ALL,
    title: 'Developers who used each cloud in the past year (2026)',
    summary:
      'Stack Overflow’s 2026 Developer Survey, as reported by Virtualization Review: 10,889 people answered the cloud question. Used means they did work on the platform in the past year; admired means users who want to keep using it. It measures what developers report, not spending or how much each company runs there.',
    figures: [
      { label: 'Used in the past year', aws: '41.8%', azure: '25.1%', gcp: '24.5%' },
      { label: 'Want to use next year', aws: '24.1%', azure: '13.7%', gcp: '13.9%' },
      { label: 'Admired by current users', aws: '45.8%', azure: '43.2%', gcp: '42.6%' },
    ],
    source: 'Virtualization Review, on the Stack Overflow 2026 Developer Survey',
    url: 'https://virtualizationreview.com/articles/2026/10/06/stack-overflow-survey-aws-leads-cloud-usage-azure-and-google-nearly-tied.aspx',
    date: '2026-10-06',
  },
  {
    id: 'so-2025',
    about: ALL,
    title: 'Developers who used each cloud in the past year (2025)',
    summary:
      'Stack Overflow’s 2025 Developer Survey, read from its own results page. Used is all respondents who did work on the platform in the past year; admired is users who want to keep using it. Compare it with 2026 to see the trend.',
    figures: [
      { label: 'Used in the past year', aws: '43.3%', azure: '26.3%', gcp: '24.6%' },
      { label: 'Want to use next year', aws: '29.5%', azure: '17%', gcp: '16.7%' },
      { label: 'Admired by current users', aws: '51.9%', azure: '49.6%', gcp: '46.1%' },
    ],
    source: 'Stack Overflow Developer Survey 2025, Technology',
    url: 'https://survey.stackoverflow.co/2025/technology/',
    date: '2025-07-29',
  },
  {
    id: 'cncf-2025',
    about: ['gcp:gke', 'aws:gke', 'azure:gke'],
    title: 'Kubernetes in production (2025)',
    summary:
      'The CNCF Annual Cloud Native Survey: 82% of container users run Kubernetes in production, up from 66% in 2023, and 66% of organizations that host generative AI models use Kubernetes for some or all of their inference. It covers Kubernetes in general, not one provider’s managed service.',
    source: 'CNCF announcement of its Annual Cloud Native Survey',
    url: 'https://www.cncf.io/announcements/2026/01/20/kubernetes-established-as-the-de-facto-operating-system-for-ai-as-production-use-hits-82-in-2025-cncf-annual-cloud-native-survey/',
    date: '2026-01-20',
  },
]
