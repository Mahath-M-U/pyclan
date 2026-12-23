import { GCP } from '../../platforms/gcp'
import { GCP_SDK } from '../../sdk/gcp'
import { cloudTasks } from './cloud'

export const all = () => cloudTasks('gcp', GCP, GCP_SDK)
