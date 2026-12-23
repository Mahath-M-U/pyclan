import { AWS } from '../platforms/aws'
import { AWS_SDK } from '../sdk/aws'
import { cloudLessons } from './cloud'

export const all = () => cloudLessons('aws', AWS, AWS_SDK)
