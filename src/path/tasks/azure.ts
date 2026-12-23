import { AZURE } from '../../platforms/azure'
import { AZURE_SDK } from '../../sdk/azure'
import { cloudTasks } from './cloud'

export const all = () => cloudTasks('azure', AZURE, AZURE_SDK)
