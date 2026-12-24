import { ancestors, currentBranch, headCommit, treeOf } from '../../git/model'
import type { Commit, Repo } from '../../git/model'
import { only } from '../../git/state'
import { markChanges } from './changes'
import type { InspectGroup, InspectRow } from './types'

/**
 * The inside of the repository, read from the model the terminal works on:
 * what HEAD names, what is staged, what is in the files, the refs, the commits
 * and the reflog. A row is marked when the last step changed it.
 */

/** Stands in for a blob id: the same text always gives the same mark. Real Git hashes the content. */
function mark(text: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 6)
}

const short = (text: string, size = 44) => (text.length > size ? `${text.slice(0, size - 1)}…` : text)

/** The first line that went and the first that came, so a change is more than the word "changed". */
function differs(before: string, after: string): string | undefined {
  const a = before.split('\n')
  const b = after.split('\n')
  const gone = a.find((l) => l.trim() && !b.includes(l))
  const came = b.find((l) => l.trim() && !a.includes(l))
  const parts = [gone !== undefined && `- ${short(gone.trim(), 36)}`, came !== undefined && `+ ${short(came.trim(), 36)}`].filter(Boolean)
  return parts.join('   ') || undefined
}

function headRows(repo: Repo): InspectRow[] {
  const branch = currentBranch(repo)
  const head = headCommit(repo)
  const rows: InspectRow[] = [
    branch
      ? { key: 'HEAD', value: `ref: refs/heads/${branch}`, code: true, note: 'HEAD names a branch. The branch names a commit.' }
      : { key: 'HEAD', value: head ?? '', code: true, tone: 'bad', note: 'Detached: HEAD names a commit, so a new commit is on no branch.' },
  ]
  if (branch && head) {
    rows.push({ key: 'Branch of HEAD', value: `${branch} at ${head}`, code: true, tone: 'main', note: repo.commits[head].message })
    const up = repo.upstream[branch]
    const tip = up ? repo.tracking[up] : undefined
    rows.push({
      key: 'Compared with origin',
      value: !up ? 'No upstream yet' : !tip ? `origin/${up} is gone` : `${only(repo, head, tip)} ahead, ${only(repo, tip, head)} behind origin/${up}`,
      note: 'Counted against what your last fetch saw.',
    })
  }
  if (repo.merging) {
    const { other, conflicts } = repo.merging
    rows.push({ key: 'MERGE_HEAD', value: other, code: true, tone: conflicts.length ? 'bad' : 'main', note: conflicts.length ? `Conflict in ${conflicts.join(', ')}` : 'No conflicts left. Commit to finish the merge.' })
  }
  if (repo.stash.length) rows.push({ key: 'Stash', value: `${repo.stash.length} saved`, note: repo.stash[0].message })
  return rows
}

/** The index beside HEAD: what the next commit would take. */
function indexRows(repo: Repo): InspectRow[] {
  const head = treeOf(repo, headCommit(repo))
  const files = [...new Set([...Object.keys(head), ...Object.keys(repo.index)])].sort()
  return files.map((f): InspectRow => {
    const text = repo.index[f]
    if (text === undefined) return { key: f, value: 'removed, staged for the next commit', tone: 'bad' }
    const blob = `blob ${mark(text)}`
    if (repo.merging?.conflicts.includes(f)) return { key: f, value: `${blob}, conflict not resolved`, tone: 'bad', note: 'Git keeps base, yours and theirs here. This model keeps yours.' }
    if (!(f in head)) return { key: f, value: `${blob}, staged new file`, tone: 'main' }
    if (head[f] !== text) return { key: f, value: `${blob}, staged change`, tone: 'main', note: differs(head[f], text) }
    return { key: f, value: `${blob}, same as HEAD` }
  })
}

/** The files beside the index: what is not staged yet. */
function workRows(repo: Repo): InspectRow[] {
  const files = [...new Set([...Object.keys(repo.index), ...Object.keys(repo.work)])].sort()
  return files.map((f): InspectRow => {
    const text = repo.work[f]
    if (text === undefined) return { key: f, value: 'deleted, not staged', tone: 'bad' }
    if (text.includes('<<<<<<<')) return { key: f, value: `${mark(text)}, has conflict markers`, tone: 'bad', note: 'Pick the lines to keep, delete the markers, then git add.' }
    if (!(f in repo.index)) return { key: f, value: `${mark(text)}, untracked`, tone: 'main' }
    if (repo.index[f] !== text) return { key: f, value: `${mark(text)}, changed since the index`, tone: 'main', note: differs(repo.index[f], text) }
    return { key: f, value: `${mark(text)}, same as the index` }
  })
}

/** Names for commits: yours, the copies of the server's, and the server's own. */
function refRows(repo: Repo): InspectRow[] {
  const sorted = <T>(o: Record<string, T>) => Object.entries(o).sort(([a], [b]) => a.localeCompare(b))
  const branch = currentBranch(repo)
  return [
    ...sorted(repo.branches).map(([b, id]): InspectRow => ({ key: `refs/heads/${b}`, value: id, code: true, tone: b === branch ? 'main' : undefined, note: b === branch ? 'HEAD is here.' : undefined })),
    ...sorted(repo.tracking).map(([b, id]): InspectRow => ({ key: `refs/remotes/origin/${b}`, value: id, code: true, note: 'What your last fetch or push saw.' })),
    ...sorted(repo.tags).map(([t, tag]): InspectRow => ({ key: `refs/tags/${t}`, value: tag.id, code: true, note: tag.message ? `Annotated: ${tag.message}` : 'Lightweight tag' })),
    ...(repo.stash.length ? [{ key: 'refs/stash', value: `${repo.stash.length} saved`, note: 'The newest one is on top.' }] : []),
    ...sorted(repo.remote).map(([b, id]): InspectRow => {
      const behind = repo.tracking[b] !== id
      return { key: `On GitHub: ${b}`, value: id, code: true, tone: behind ? 'bad' : undefined, note: behind ? `Not in origin/${b} yet. git fetch brings it.` : `Same as origin/${b}.` }
    }),
  ]
}

const reach = (repo: Repo, ids: (string | null | undefined)[]) => {
  const out = new Set<string>()
  for (const id of ids) if (id) ancestors(repo, id).forEach((c) => out.add(c))
  return out
}

/** Every commit your clone holds, newest first. One that only GitHub has is not listed until a fetch. */
function commitRows(repo: Repo): InspectRow[] {
  const named = [...Object.values(repo.branches), ...Object.values(repo.tracking), ...Object.values(repo.tags).map((t) => t.id), headCommit(repo), repo.merging?.other]
  const onRef = reach(repo, named)
  const local = reach(repo, [...named, ...repo.reflog.map((e) => e.id)])
  const away = reach(repo, Object.values(repo.remote))
  const head = headCommit(repo)
  const changes = (c: Commit) => {
    const was = treeOf(repo, c.parents[0] ?? null)
    return [...new Set([...Object.keys(was), ...Object.keys(c.tree)])]
      .filter((f) => was[f] !== c.tree[f])
      .map((f) => (c.tree[f] === undefined ? `${f} removed` : `${f} blob ${mark(c.tree[f])}`))
      .join(', ')
  }
  return Object.values(repo.commits)
    .filter((c) => local.has(c.id) || !away.has(c.id))
    .sort((a, b) => b.seq - a.seq)
    .map((c): InspectRow => {
      const lost = !onRef.has(c.id)
      return {
        key: c.id,
        value: lost ? `${c.message} (on no branch)` : c.message,
        tone: lost ? 'bad' : c.id === head ? 'main' : undefined,
        note: `parent ${c.parents.join(' and ') || 'none'}, by ${c.author}. New: ${changes(c) || 'nothing'}.`,
      }
    })
}

/** Where HEAD has been, newest first. The key counts from the oldest, so an entry keeps it when others arrive. */
const reflogRows = (repo: Repo): InspectRow[] => repo.reflog.map((e, i): InspectRow => ({ key: String(i), value: `${e.id} ${e.note.replace(/^commit: -(?:am|m|a -m) /, 'commit: ')}`, code: true })).reverse()

export function gitGroups(repo: Repo): InspectGroup[] {
  return [
    { id: 'head', title: 'HEAD', empty: 'No HEAD yet.', rows: headRows(repo) },
    { id: 'index', title: 'Index', empty: 'The index is empty.', rows: indexRows(repo) },
    { id: 'work', title: 'Working tree', empty: 'There are no files.', rows: workRows(repo) },
    { id: 'refs', title: 'Refs', empty: 'There are no refs.', rows: refRows(repo) },
    { id: 'commits', title: 'Commits', empty: 'No commits yet.', rows: commitRows(repo) },
    { id: 'reflog', title: 'Reflog', empty: 'HEAD has not moved yet.', rows: reflogRows(repo) },
  ]
}

/** What the last step changed. Without an earlier repository nothing is marked. */
export function inspectGit(before: Repo | undefined, after: Repo): InspectGroup[] {
  return markChanges(before && gitGroups(before), gitGroups(after)).map((group) =>
    group.id === 'reflog' ? { ...group, rows: group.rows.map((row) => ({ ...row, key: `HEAD@{${after.reflog.length - 1 - Number(row.key)}}` })) } : group,
  )
}
