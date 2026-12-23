import { AZURE } from '../platforms/azure'
import { AZURE_SDK } from '../sdk/azure'
import { cloudLessons } from './cloud'

export const all = () => cloudLessons('azure', AZURE, AZURE_SDK)
