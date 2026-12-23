import { useState } from 'react'
import { GitLab } from '../../git/GitLab'
import type { StoryState } from '../../git/GitLab'
import { STORIES } from '../../git/stories'
import type { TaskProps } from './TaskProps'

/** A story in the real terminal. It is solved when the repository gets through every step. */
export function GitTask({ task, onSolved }: TaskProps<'git'>) {
  const story = STORIES.find((s) => s.id === task.story)!
  const [state, setState] = useState<StoryState>()
  return (
    <GitLab
      story={story}
      lesson={false}
      state={state}
      onState={(next) => {
        setState(next)
        if (next && next.index >= story.steps.length) onSolved()
      }}
    />
  )
}
