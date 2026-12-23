import { AWS } from '../../platforms/aws'
import { AWS_SDK } from '../../sdk/aws'
import { cloudTasks } from './cloud'

export const all = () => cloudTasks('aws', AWS, AWS_SDK)
