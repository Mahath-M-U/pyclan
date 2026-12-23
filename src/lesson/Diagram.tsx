import { TopicDemo } from '../agentic/demos'
import { Flow } from '../agentic/FlowView'
import { PRACTICE } from '../agentic/practice'
import '../agentic/agentic.css'

/** The moving diagram of an agentic AI topic. The guide below it puts the stages into words. */
export const TopicDiagram = ({ id, title }: { id: string; title: string }) => <Flow spec={PRACTICE[id].flow} title={title} platform="general" topic={id} diagramOnly />

/** Something to try in the page, for the topics in agentic/demoTopics.ts. */
export const Demo = ({ id }: { id: string }) => <TopicDemo id={id} />
