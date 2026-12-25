import { InfoTip } from '../components/InfoTip'
import { TOPICS } from './modules'
import type { Topic } from './modules'
import { journeyOf, spreadOf, useProgress } from './progress'

const CLOUDS: Topic[] = ['gcp', 'aws', 'azure']
const LABS: Topic[] = [...CLOUDS, 'sap', 'infor']
const labelOf = (id: Topic) => TOPICS.find((t) => t.id === id)!.label
const either = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} or ${words.at(-1)}` : words[0])

/** The steps the topics of a plan have, with their points. These are the weights of the tasks: see weightOf in tasks/types.ts. */
function stepsOf(topics: Topic[]): [step: string, points: string][] {
  const labs = topics.filter((t) => LABS.includes(t)).map(labelOf)
  return [
    ['Question', '1'],
    ...(topics.includes('git') ? ([['Git command', '1'], ['Finished Git ticket', '1 per step']] as [string, string][]) : []),
    ...(topics.includes('python') ? ([['Writing Python code', '3']] as [string, string][]) : []),
    ...(topics.some((t) => CLOUDS.includes(t)) ? ([['Access security lab', '3']] as [string, string][]) : []),
    ...(labs.length ? ([[`${either(labs)} lab`, '4']] as [string, string][]) : []),
    ['Reading, watching, practice', '0'],
  ]
}

function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <ul className="pyxp-tip-rows">
      {rows.map(([name, value]) => (
        <li key={name}>
          <span>{name}</span> <span>{value}</span>
        </li>
      ))}
    </ul>
  )
}

/** Worked out only while the note is open. */
function Points() {
  const journey = journeyOf(useProgress())
  return (
    <>
      <strong>{journey.progress.plan ? 'Your plan shares 100 PyXP' : 'All topics share 100 PyXP'}</strong>
      <Rows rows={spreadOf(journey).map(({ topic, earned, of }) => [labelOf(topic), `${earned} of ${of}`])} />
      <strong>What a solved step weighs</strong>
      <Rows rows={stepsOf(journey.topics)} />
      <span className="pyxp-tip-foot">Each step counts once, and a wrong answer costs nothing. The score is rounded down.</span>
    </>
  )
}

/** How the PyXP score goes up, for the topics in the reader's plan. */
export function PyxpTip({ small = false }: { small?: boolean }) {
  return (
    <div className={`pyxp-tip${small ? ' is-small' : ''}`}>
      <InfoTip label="How to raise your PyXP">
        <Points />
      </InfoTip>
    </div>
  )
}
