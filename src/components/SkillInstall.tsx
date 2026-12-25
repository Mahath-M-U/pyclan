import { useState } from 'react'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { command, prompt, savedAs, setupFor, toolsFor } from '../lib/agentInstall'
import type { InstallItem, Scope, Tool } from '../lib/agentInstall'
import { CodeBlock } from './CodeBlock'
import { ToggleGroup } from './ToggleGroup'
import './skill-install.css'

type Way = 'prompt' | 'terminal'

const NO_COMMAND = 'Codex keeps agents in another format, so the prompt also asks it to convert the file.'

interface SkillInstallProps {
  item: InstallItem
  /** The publisher's own installation guide. */
  guide?: string
}

/** How to add one skill or agent to a coding agent: pick the tool and the place, then paste a prompt or a command. */
export function SkillInstall({ item, guide }: SkillInstallProps) {
  const tools = toolsFor(item.kind)
  const [tool, setTool] = useState<Tool>(tools[0])
  const [scope, setScope] = useState<Scope>('project')
  const [wanted, setWay] = useState<Way>('prompt')
  const [open, setOpen] = useState(false)
  const setup = setupFor(item.kind, tool)
  const run = command(item, tool, scope)
  const way = run ? wanted : 'prompt'

  // A few lines need no folding.
  const folds = way === 'prompt' || run!.split('\n').length > 5
  const text = way === 'terminal' && run ? [run] : prompt(item, tool, scope)

  return (
    <section className="skill-install" aria-labelledby="skill-install-title">
      <div className="skill-install-head">
        <h3 id="skill-install-title">Add it to your agent</h3>
        {guide && (
          <a href={guide} target="_blank" rel="noreferrer">
            {item.by}’s install guide
            <ArrowUpRight size={14} aria-hidden="true" />
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        )}
      </div>

      <div className="skill-install-choices">
        <ToggleGroup label="Tool" options={tools.map((id) => ({ id, label: setupFor(item.kind, id).label }))} on={[tool]} onToggle={setTool} animateSelection="rubber" />
        <ToggleGroup
          label="Where to use it"
          options={[
            { id: 'project', label: 'This project' },
            { id: 'global', label: 'All my projects' },
          ]}
          on={[scope]}
          onToggle={setScope}
          animateSelection="rubber"
        />
      </div>

      <div className={folds ? `skill-install-code can-fold${open ? ' is-open' : ''}` : 'skill-install-code'}>
        <CodeBlock
          code={text}
          shell={way === 'terminal'}
          plain={way === 'prompt'}
          label={way === 'prompt' ? 'Prompt' : 'Terminal'}
          copyLabel={way === 'prompt' ? 'Copy prompt' : 'Copy command'}
          bar={
            <ToggleGroup
              label="Add it with"
              options={[
                { id: 'prompt', label: 'Prompt' },
                { id: 'terminal', label: 'Terminal' },
              ]}
              on={[way]}
              onToggle={setWay}
              locked={(id) => (id === 'terminal' && !run ? NO_COMMAND : undefined)}
              animateSelection="rubber"
            />
          }
        />
        {folds && <button type="button" className="skill-install-more" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Show less' : `Show the whole ${way === 'prompt' ? 'prompt' : 'command'}`}
          <ChevronDown size={15} aria-hidden="true" />
        </button>}
      </div>

      <ol className="skill-install-steps">
        <li>
          {way === 'terminal'
            ? `Run it in a macOS, Linux or Git Bash terminal${scope === 'project' ? ', in your project’s top folder' : ''}. It replaces ${item.kind === 'skill' ? 'a skill' : 'an agent'} of the same name.`
            : `Paste it into ${tool === 'all' ? 'Claude Code, Codex or Copilot' : setup.label}. ${run ? `It copies the published ${item.kind} and changes nothing in it.` : NO_COMMAND}`}
        </li>
        <li>
          It is saved as <code>{savedAs(item, tool, scope)}</code>
          {tool === 'all' && ', with a link to it for Claude Code'}.
        </li>
        <li>
          {setup.use(item.name)}{' '}
          <a href={setup.docs[1]} target="_blank" rel="noreferrer">
            {setup.docs[0]}
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </li>
      </ol>
    </section>
  )
}
