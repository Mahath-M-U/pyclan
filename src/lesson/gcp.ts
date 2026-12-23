import { GCP } from '../platforms/gcp'
import { GCP_SDK } from '../sdk/gcp'
import { cloudLessons } from './cloud'

export const all = () => cloudLessons('gcp', GCP, GCP_SDK)
