import { useState } from 'react'
import { PageLead } from '../components/PageLead'
import { PageTitle } from '../components/PageTitle'
import { PageMeta } from '../components/PageMeta'
import { CountChip, ItemLayout } from '../layout/ItemLayout'
import { ItemIcon } from '../layout/ItemIcon'
import { STORY_ICONS } from './icons'
import { GitCommitHorizontal } from 'lucide-react'
import { useSubRoute } from '../lib/useSubRoute'
import { storySeo } from '../seo/itemSeo'
import { storyLead } from '../seo/leads'
import { useItemSeo } from '../seo/useItemSeo'
import { GitLab } from './GitLab'
import type { StoryState } from './GitLab'
import { SIMPLIFICATIONS } from './model'
import { STORIES, TOPIC_ORDER } from './stories'

export function GitPage() {
  const [wanted, select] = useSubRoute('git')
  const story = STORIES.find((s) => s.id === wanted) ?? STORIES[0]
  const open = story.id === wanted
  useItemSeo(open ? storySeo(story) : undefined)
  const [states, setStates] = useState<Record<string, StoryState>>({})
  const keep = (state: StoryState | undefined) =>
    setStates((all) => {
      const { [story.id]: _old, ...rest } = all
      return state ? { ...rest, [story.id]: state } : rest
    })

  const groups = TOPIC_ORDER.map((t) => ({
    id: t,
    label: t,
    items: STORIES.filter((s) => s.topic === t).map((s) => {
      const st = states[s.id]
      const finished = st && st.index >= s.steps.length
      return { id: s.id, label: s.title, icon: <ItemIcon icon={STORY_ICONS[s.id] ?? GitCommitHorizontal} />, meta: `${s.level}${finished ? ' · done' : ''}` }
    }),
  }))

  return (
    <article className="gitp" aria-labelledby="gitp-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">Git practice</p>
          <PageTitle id="gitp-title" count={!open && <CountChip count={STORIES.length} noun="stories" />}>
            {(open ? story.title : undefined) ?? 'Git practice: ship real work'}
          </PageTitle>
        </div>
        <PageLead>
          {open
            ? storyLead(story)
            : 'Git is a version control system: it records every change to your files, so a team can work side by side and undo mistakes. These stories give you real tasks, from a first commit to a broken release. Type the commands in a terminal in your browser and watch the repository graph change.'}
        </PageLead>
        <PageMeta>
          <ul>
          {SIMPLIFICATIONS.map((s) => (
            <li key={s}>{s}</li>
          ))}
          <li>GitHub is simulated: reviews and teammates’ changes happen when the story reaches them.</li>
        </ul>
        </PageMeta>
      </header>


      <ItemLayout listLabel="Stories" groups={groups} selected={story.id} onSelect={select} hrefFor={(id) => `/git/${id}`}>
        <GitLab story={story} state={states[story.id]} onState={keep} />
      </ItemLayout>
    </article>
  )
}
