import { STORIES } from '../git/stories'
import { question, termsIn, termsOfArea } from './kit'
import type { LessonDoc } from './types'

const TERMS = termsOfArea('Git')
const isCommand = (hint: string) => /^git /.test(hint)
/** "git commit -m …" and "git commit -am …" would both be right, so only the part after git is compared. */
const verb = (hint: string) => hint.split(' ')[1]

export const all = (): LessonDoc[] =>
  STORIES.map((s) => {
    const commands = s.steps.filter((x) => isCommand(x.hint))
    const seen = new Set<string>()
    const asked = commands.filter((x) => !seen.has(verb(x.hint)) && seen.add(verb(x.hint))).slice(0, 3)
    const text = [s.title, s.ticket.body, ...s.skills, ...s.steps.flatMap((x) => [x.title, x.detail])].join(' ')
    return {
      id: `git/${s.id}`,
      title: s.title,
      kicker: `Git · ${s.level}`,
      summary: s.ticket.body,
      idea: {
        text: [`The ticket is ${s.ticket.key}, “${s.ticket.title}”. ${s.ticket.body}`, 'Every story moves a change along the same line, from the files you edit to the branch your team shares.'],
        boxes: [
          { label: 'Your files', detail: 'what you edit' },
          { label: 'Staging area', detail: 'git add' },
          { label: 'Your branch', detail: 'git commit' },
          { label: 'Shared repository', detail: 'git push' },
        ],
        chain: true,
      },
      guide: s.steps.map((x) => ({ title: x.title, text: isCommand(x.hint) ? x.detail : `${x.detail} ${x.hint}`, ...(isCommand(x.hint) && { code: [x.hint], shell: true }) })),
      terms: termsIn(text, TERMS),
      examples: [],
      mistakes: [],
      quiz: asked.flatMap((x) =>
        question(`“${x.title}”: which command do you run?`, x.hint, commands.filter((o) => verb(o.hint) !== verb(x.hint)).map((o) => o.hint), x.detail),
      ),
      exercises: [],
      links: [{ label: 'Do it in the Git simulator', href: `/git/${s.id}`, what: 'Type the commands yourself and watch the branches move.' }],
      docs: [],
    }
  })
export const groupOf = (id: string) => STORIES.find((s) => s.id === id)?.topic ?? 'Everyday flow'
