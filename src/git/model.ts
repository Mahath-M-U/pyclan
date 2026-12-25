/**
 * A small in-memory model of Git for practice: commits with full file
 * snapshots, local branches, a remote called origin with its own branches,
 * remote-tracking refs, an index, a working tree and a stash. Commands
 * behave like real Git for the cases the stories use; simplifications are
 * listed in SIMPLIFICATIONS and shown on the page.
 */

import { applyHunks, diffOps, hunksOf, showHunk, splitHunk } from './patch'
import type { Hunk } from './patch'

export type Files = Record<string, string>

export interface Commit {
  id: string
  parents: string[]
  message: string
  tree: Files
  author: string
  seq: number
}

export interface PullRequest {
  number: number
  branch: string
  title: string
  state: 'open' | 'merged'
  approved: boolean
  changesRequested: boolean
}

export interface Repo {
  commits: Record<string, Commit>
  branches: Record<string, string>
  /** Branches on the remote (GitHub). */
  remote: Record<string, string>
  /** What this clone last saw of the remote: origin/<name>. */
  tracking: Record<string, string>
  upstream: Record<string, string>
  head: { branch: string } | { detached: string }
  work: Files
  index: Files
  stash: { work: Files; index: Files; message: string }[]
  merging: { other: string; label: string; conflicts: string[] } | null
  prs: PullRequest[]
  seq: number
  history: string[]
  /** GitHub branch protection: main only changes through pull requests. */
  protectMain: boolean
  /** Local tags: a name for one commit, with a message when annotated. */
  tags: Record<string, { id: string; message?: string }>
  /** Tags on GitHub. */
  remoteTags: Record<string, string>
  /** Where HEAD has been, oldest first; git reflog lists it newest first. */
  reflog: { id: string; note: string }[]
  /** git add -p is asking about hunks: the next lines typed are answers. */
  asking?: { hunks: Hunk[]; at: number; taken: Hunk[] }
  /** git rebase -i has its list open in the editor. */
  todo?: { onto: string; text: string }
  /** A search with git bisect, and where it started. */
  bisect?: { from: Repo['head']; good: string[]; bad: string | null; found: string | null }
  /** The folder the terminal is in, when git worktree has made more than one. */
  folder?: string
  /** The other folders of this clone, by name. */
  folders?: Record<string, Pick<Repo, 'head' | 'work' | 'index' | 'merging'>>
  /** What happened outside Git, such as a key that was made invalid. */
  facts?: string[]
}

/** The folder a clone starts in. */
export const MAIN_FOLDER = 'shop'

export interface CommandResult {
  repo: Repo
  output: string[]
  ok: boolean
}

export const SIMPLIFICATIONS = [
  'Commit IDs are short and invented; real Git uses SHA-1 or SHA-256 hashes of the content.',
  'Merges work line by line on files whose line counts match, and file by file otherwise.',
  'A rebase that hits a conflict stops and is undone, so practise conflicts with merge.',
  'git diff shows changed lines without hunk headers.',
  'In git rebase -i, write a new message on its reword line. squash keeps the upper message, as fixup does, and edit is left out.',
  '.gitignore takes plain names, folders and patterns such as *.log.',
]

// ---------------------------------------------------------------- helpers

function hexId(seq: number, message: string): string {
  let h = 2166136261 ^ seq
  for (const ch of message + seq) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return ((h >>> 0).toString(16) + '0000000').slice(0, 7)
}

const same = (a: Files, b: Files) => {
  const ka = Object.keys(a)
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k])
}

export function clone(r: Repo): Repo {
  return structuredClone(r)
}

export function headCommit(r: Repo): string | null {
  return 'branch' in r.head ? (r.branches[r.head.branch] ?? null) : r.head.detached
}

export function currentBranch(r: Repo): string | null {
  return 'branch' in r.head ? r.head.branch : null
}

export function treeOf(r: Repo, id: string | null): Files {
  return id ? r.commits[id].tree : {}
}

export function ancestors(r: Repo, id: string | null): Set<string> {
  const out = new Set<string>()
  const stack = id ? [id] : []
  while (stack.length) {
    const c = stack.pop()!
    if (out.has(c)) continue
    out.add(c)
    stack.push(...r.commits[c].parents)
  }
  return out
}

export function isAncestor(r: Repo, a: string | null, b: string | null): boolean {
  if (!a) return true
  return ancestors(r, b).has(a)
}

function mergeBase(r: Repo, a: string, b: string): string | null {
  const aa = ancestors(r, a)
  let best: Commit | null = null
  for (const c of ancestors(r, b)) if (aa.has(c) && (!best || r.commits[c].seq > best.seq)) best = r.commits[c]
  return best?.id ?? null
}

/** Count of commits in a not reachable from b. */
function countOnly(r: Repo, a: string | null, b: string | null): number {
  if (!a) return 0
  const bb = ancestors(r, b)
  return [...ancestors(r, a)].filter((c) => !bb.has(c)).length
}

export function makeCommit(r: Repo, parents: string[], message: string, tree: Files, author = 'you'): string {
  r.seq += 1
  const id = hexId(r.seq, message)
  r.commits[id] = { id, parents, message, tree: { ...tree }, author, seq: r.seq }
  return id
}

/** Three-way merge of one file. Returns merged text, or null text plus conflict text. */
function mergeFile(base: string | undefined, ours: string | undefined, theirs: string | undefined, label: string): { text: string | undefined; conflict: boolean } {
  if (ours === theirs) return { text: ours, conflict: false }
  if (ours === base) return { text: theirs, conflict: false }
  if (theirs === base) return { text: ours, conflict: false }
  const o = (ours ?? '').split('\n')
  const t = (theirs ?? '').split('\n')
  const b = (base ?? '').split('\n')
  if (ours !== undefined && theirs !== undefined && base !== undefined && o.length === t.length && t.length === b.length) {
    const out: string[] = []
    let conflict = false
    for (let i = 0; i < o.length; i++) {
      if (o[i] === t[i]) out.push(o[i])
      else if (o[i] === b[i]) out.push(t[i])
      else if (t[i] === b[i]) out.push(o[i])
      else {
        conflict = true
        out.push('<<<<<<< HEAD', o[i], '=======', t[i], `>>>>>>> ${label}`)
      }
    }
    return { text: out.join('\n'), conflict }
  }
  return { text: ['<<<<<<< HEAD', ours ?? '', '=======', theirs ?? '', `>>>>>>> ${label}`].join('\n'), conflict: true }
}

function mergeTrees(base: Files, ours: Files, theirs: Files, label: string): { tree: Files; conflicts: string[] } {
  const tree: Files = {}
  const conflicts: string[] = []
  for (const f of new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)])) {
    const m = mergeFile(base[f], ours[f], theirs[f], label)
    if (m.conflict) conflicts.push(f)
    if (m.text !== undefined) tree[f] = m.text
  }
  return { tree, conflicts }
}

/** Changes a commit made relative to its first parent. */
function changesOf(r: Repo, id: string): { file: string; before: string | undefined; after: string | undefined }[] {
  const c = r.commits[id]
  const p = treeOf(r, c.parents[0] ?? null)
  return [...new Set([...Object.keys(p), ...Object.keys(c.tree)])].filter((f) => p[f] !== c.tree[f]).map((f) => ({ file: f, before: p[f], after: c.tree[f] }))
}

/** Apply a commit's changes onto a tree; null if they do not apply cleanly. */
function applyChanges(tree: Files, changes: ReturnType<typeof changesOf>, invert = false): Files | null {
  const out = { ...tree }
  for (const ch of changes) {
    const from = invert ? ch.after : ch.before
    const to = invert ? ch.before : ch.after
    if (out[ch.file] === to) continue
    if (out[ch.file] !== from) {
      const m = mergeFile(from, out[ch.file], to, 'x')
      if (m.conflict) return null
      if (m.text === undefined) delete out[ch.file]
      else out[ch.file] = m.text
      continue
    }
    if (to === undefined) delete out[ch.file]
    else out[ch.file] = to
  }
  return out
}

function lineDiff(a: string, b: string): string[] {
  return diffOps(a, b).flatMap((o) => (o.kind === ' ' ? [] : [o.kind + o.text]))
}

function diffFiles(from: Files, to: Files): string[] {
  const out: string[] = []
  for (const f of [...new Set([...Object.keys(from), ...Object.keys(to)])].sort()) {
    if (from[f] === to[f]) continue
    out.push(`diff --git a/${f} b/${f}`)
    if (from[f] === undefined) out.push('new file')
    if (to[f] === undefined) out.push('deleted file')
    out.push(`--- ${from[f] === undefined ? '/dev/null' : `a/${f}`}`, `+++ ${to[f] === undefined ? '/dev/null' : `b/${f}`}`)
    out.push(...lineDiff(from[f] ?? '', to[f] ?? '').filter((l) => l !== '-' && l !== '+'))
  }
  return out
}

export function resolveRef(r: Repo, ref: string): string | null {
  const m = /^(.*?)((?:~\d*|\^)*)$/.exec(ref)!
  let base = m[1]
  const suffix = m[2]
  let id: string | null
  const at = /^HEAD@\{(\d+)\}$/.exec(base)
  if (at) id = r.reflog[r.reflog.length - 1 - Number(at[1])]?.id ?? null
  else if (base === 'HEAD' || base === '@') id = headCommit(r)
  else if (r.branches[base]) id = r.branches[base]
  else if (r.tags[base]) id = r.tags[base].id
  else if (base.startsWith('origin/') && r.tracking[base.slice(7)]) id = r.tracking[base.slice(7)]
  else {
    base = base.toLowerCase()
    const hits = Object.keys(r.commits).filter((c) => base.length >= 4 && c.startsWith(base))
    id = hits.length === 1 ? hits[0] : null
  }
  for (const part of suffix.match(/~\d*|\^/g) ?? []) {
    const n = part === '^' || part === '~' ? 1 : Number(part.slice(1))
    for (let k = 0; k < n && id; k++) id = r.commits[id].parents[0] ?? null
  }
  return id
}

export function tokenize(line: string): string[] {
  const out: string[] = []
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(line))) out.push(m[1] ?? m[2] ?? m[3])
  return out
}

/** Whether .gitignore keeps an untracked file out. Files Git already tracks are never ignored. */
export function isIgnored(r: Repo, file: string): boolean {
  if (file in r.index) return false
  return (r.work['.gitignore'] ?? '').split('\n').some((raw) => {
    const rule = raw.trim().replace(/^\//, '')
    if (!rule || rule.startsWith('#')) return false
    if (rule.endsWith('/')) return file.startsWith(rule) || file.includes(`/${rule}`)
    const name = rule.includes('/') ? file : file.split('/').pop()!
    return new RegExp(`^${rule.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`).test(name)
  })
}

/** The other folder that has this branch checked out. */
const folderWith = (r: Repo, name: string) => Object.entries(r.folders ?? {}).find(([, f]) => 'branch' in f.head && f.head.branch === name)?.[0]

function statusLists(r: Repo) {
  const head = treeOf(r, headCommit(r))
  const files = [...new Set([...Object.keys(head), ...Object.keys(r.index), ...Object.keys(r.work)])].sort()
  const staged = files.filter((f) => head[f] !== r.index[f])
  const unstaged = files.filter((f) => f in r.index && r.index[f] !== r.work[f])
  const untracked = files.filter((f) => !(f in r.index) && f in r.work && !isIgnored(r, f))
  return { head, staged, unstaged, untracked }
}

export function isClean(r: Repo): boolean {
  const s = statusLists(r)
  return !s.staged.length && !s.unstaged.length
}

function aheadBehind(r: Repo, branch: string): string[] {
  const up = r.upstream[branch]
  if (!up) return []
  const t = r.tracking[up]
  if (!t) return [`Your branch is based on 'origin/${up}', but the upstream is gone.`]
  const local = r.branches[branch]
  const ahead = countOnly(r, local, t)
  const behind = countOnly(r, t, local)
  if (!ahead && !behind) return [`Your branch is up to date with 'origin/${up}'.`]
  if (ahead && !behind) return [`Your branch is ahead of 'origin/${up}' by ${ahead} commit${ahead > 1 ? 's' : ''}.`, '  (use "git push" to publish your local commits)']
  if (behind && !ahead) return [`Your branch is behind 'origin/${up}' by ${behind} commit${behind > 1 ? 's' : ''}, and can be fast-forwarded.`, '  (use "git pull" to update your local branch)']
  return [`Your branch and 'origin/${up}' have diverged,`, `and have ${ahead} and ${behind} different commits each, respectively.`]
}

function checkoutTree(r: Repo, id: string | null) {
  r.work = { ...treeOf(r, id) }
  r.index = { ...treeOf(r, id) }
}

/** Switching keeps local changes when the files they touch are the same in both commits. */
function canCarry(r: Repo, to: string | null): string[] {
  const { staged, unstaged } = statusLists(r)
  const from = treeOf(r, headCommit(r))
  const target = treeOf(r, to)
  return [...new Set([...staged, ...unstaged])].filter((f) => from[f] !== target[f])
}

function moveHead(r: Repo, to: string | null) {
  const from = treeOf(r, headCommit(r))
  const target = treeOf(r, to)
  for (const f of new Set([...Object.keys(from), ...Object.keys(target)])) {
    if (from[f] === target[f]) continue
    if (target[f] === undefined) {
      delete r.work[f]
      delete r.index[f]
    } else {
      r.work[f] = target[f]
      r.index[f] = target[f]
    }
  }
}

function decorate(r: Repo, id: string): string {
  const refs: string[] = []
  const cur = currentBranch(r)
  if (!cur && headCommit(r) === id) refs.push('HEAD')
  for (const [b, c] of Object.entries(r.branches)) if (c === id) refs.push(b === cur ? `HEAD -> ${b}` : b)
  for (const [b, c] of Object.entries(r.tracking)) if (c === id) refs.push(`origin/${b}`)
  for (const [t, c] of Object.entries(r.tags ?? {})) if (c.id === id) refs.push(`tag: ${t}`)
  refs.sort((a, b) => (a.startsWith('HEAD') ? -1 : b.startsWith('HEAD') ? 1 : 0))
  return refs.length ? ` (${refs.join(', ')})` : ''
}

// ---------------------------------------------------------------- commands

function fail(repo: Repo, ...output: string[]): CommandResult {
  return { repo, output, ok: false }
}

/** Runs one command and records in the reflog any move of HEAD. */
export function run(input: Repo, line: string): CommandResult {
  const before = headCommit(input)
  const beforeBranch = currentBranch(input)
  const res = runOne(input, line)
  const after = headCommit(res.repo)
  if (res.ok && after && (after !== before || currentBranch(res.repo) !== beforeBranch)) {
    const words = tokenize(line.trim())
    const note = words[0] === 'git' ? `${words[1]}: ${words.slice(2).join(' ') || (res.repo.commits[after]?.message ?? '')}` : line.trim()
    res.repo.reflog.push({ id: after, note })
  }
  return res
}

function runOne(input: Repo, line: string): CommandResult {
  const r = clone(input)
  if (r.asking) return answerHunk(r, line.trim())
  if (r.todo) return closeTodo(r, line)
  const words = tokenize(line.trim())
  if (!words.length) return { repo: input, output: [], ok: true }
  r.history.push(line.trim())
  // Up-arrow history keeps the last 200 commands, as a shell's does.
  if (r.history.length > 200) r.history.splice(0, r.history.length - 200)
  const [cmd, sub, ...rest] = words

  if (cmd === 'ls') return { repo: r, output: [Object.keys(r.work).sort().join('  ')], ok: true }
  if (cmd === 'cat') {
    const f = sub
    if (!f || !(f in r.work)) return fail(r, `cat: ${f ?? ''}: No such file or directory`)
    return { repo: r, output: r.work[f].split('\n'), ok: true }
  }
  if (cmd === 'grep') {
    const [text, file] = [sub, ...rest].filter((w) => w && !w.startsWith('-'))
    if (!text || !file) return fail(r, 'usage: grep [-q] <text> <file>')
    if (!(file in r.work)) return fail(r, `grep: ${file}: No such file or directory`)
    const hits = r.work[file].split('\n').filter((l) => l.includes(text))
    return { repo: r, output: [sub, ...rest].includes('-q') ? [] : hits, ok: hits.length > 0 }
  }
  if (cmd === 'cd') {
    const here = r.folder ?? MAIN_FOLDER
    const to = (sub ?? '').replace(/^\.\.\//, '').replace(/\/$/, '')
    if (to === here || sub === '.') return { repo: r, output: [], ok: true }
    const next = r.folders?.[to]
    if (!next) return fail(r, `cd: ${sub ?? ''}: No such file or directory`)
    const { [to]: _next, ...others } = r.folders!
    r.folders = { ...others, [here]: { head: r.head, work: r.work, index: r.index, merging: r.merging } }
    Object.assign(r, next)
    r.folder = to
    return { repo: r, output: [], ok: true }
  }
  if (cmd === 'help') return { repo: r, output: HELP, ok: true }
  if (cmd !== 'git') return fail(r, `${cmd}: command not found. Type help for the commands this terminal knows.`)
  if (!sub) return { repo: r, output: ['usage: git <command> [<args>]', 'Type help for the commands this terminal knows.'], ok: true }

  const flags = new Set(rest.filter((w) => w.startsWith('-')))
  const args = rest.filter((w) => !w.startsWith('-'))
  const branch = currentBranch(r)

  switch (sub) {
    case 'status': {
      const s = statusLists(r)
      const out = [branch ? `On branch ${branch}` : `HEAD detached at ${headCommit(r)}`]
      if (branch) out.push(...aheadBehind(r, branch))
      if (r.bisect) out.push('You are currently bisecting.', '  (use "git bisect reset" to get back to the original branch)')
      if (r.merging) {
        out.push(r.merging.conflicts.length ? 'You have unmerged paths.' : 'All conflicts fixed but you are still merging.')
        out.push(r.merging.conflicts.length ? '  (fix conflicts and run "git commit")' : '  (use "git commit" to conclude merge)')
      }
      if (r.merging?.conflicts.length) out.push('', 'Unmerged paths:', '  (use "git add <file>..." to mark resolution)', ...r.merging.conflicts.map((f) => `\tboth modified:   ${f}`))
      const staged = s.staged.filter((f) => !r.merging?.conflicts.includes(f))
      if (staged.length) out.push('', 'Changes to be committed:', '  (use "git restore --staged <file>..." to unstage)', ...staged.map((f) => `\t${!(f in s.head) ? 'new file' : !(f in r.index) ? 'deleted' : 'modified'}:   ${f}`))
      const unstaged = s.unstaged.filter((f) => !r.merging?.conflicts.includes(f))
      if (unstaged.length) out.push('', 'Changes not staged for commit:', '  (use "git add <file>..." to update what will be committed)', ...unstaged.map((f) => `\t${f in r.work ? 'modified' : 'deleted'}:   ${f}`))
      if (s.untracked.length) out.push('', 'Untracked files:', '  (use "git add <file>..." to include in what will be committed)', ...s.untracked.map((f) => `\t${f}`))
      if (!staged.length && !unstaged.length && !s.untracked.length && !r.merging?.conflicts.length) out.push('', 'nothing to commit, working tree clean')
      return { repo: r, output: out, ok: true }
    }

    case 'add': {
      if (flags.has('-p') || flags.has('--patch')) return startPatch(r, args.filter((f) => f !== '.'))
      if (!args.length && !flags.has('-A') && !flags.has('--all')) return fail(r, 'Nothing specified, nothing added.', 'hint: Maybe you wanted to say \'git add .\'?')
      const all = args.includes('.') || flags.has('-A') || flags.has('--all')
      const targets = all ? [...new Set([...Object.keys(r.work), ...Object.keys(r.index)])] : args
      for (const f of targets) {
        if (!(f in r.work) && !(f in r.index)) return fail(r, `fatal: pathspec '${f}' did not match any files`)
        if (isIgnored(r, f)) {
          if (all) continue
          if (!flags.has('-f') && !flags.has('--force')) return fail(r, 'The following paths are ignored by one of your .gitignore files:', f, 'hint: Use -f if you really want to add them.')
        }
        if (f in r.work) r.index[f] = r.work[f]
        else delete r.index[f]
        if (r.merging) r.merging.conflicts = r.merging.conflicts.filter((c) => c !== f)
      }
      return { repo: r, output: [], ok: true }
    }

    case 'restore': {
      if (!args.length) return fail(r, 'fatal: you must specify path(s) to restore')
      const head = treeOf(r, headCommit(r))
      for (const f of args) {
        if (flags.has('--staged')) {
          if (f in head) r.index[f] = head[f]
          else delete r.index[f]
        } else {
          if (!(f in r.index)) return fail(r, `error: pathspec '${f}' did not match any file(s) known to git`)
          r.work[f] = r.index[f]
        }
      }
      return { repo: r, output: [], ok: true }
    }

    case 'commit': {
      const mi = rest.findIndex((w) => w === '-m' || w === '-am')
      const fix = rest.findIndex((w) => /^--fixup(=|$)/.test(w))
      const fixes = fix >= 0 ? resolveRef(r, rest[fix].split('=')[1] ?? rest[fix + 1] ?? '') : null
      if (fix >= 0 && !fixes) return fail(r, 'fatal: could not lookup the commit to fix up')
      const message = fixes ? `fixup! ${r.commits[fixes].message}` : mi >= 0 ? rest[mi + 1] : undefined
      if (rest.includes('-am') || flags.has('-a')) for (const f of Object.keys(r.index)) {
        if (f in r.work) r.index[f] = r.work[f]
        else delete r.index[f]
      }
      if (r.merging?.conflicts.length) return fail(r, 'error: Committing is not possible because you have unmerged files.', 'hint: Fix them up in the work tree, and then use \'git add <file>\'', 'fatal: Exiting because of an unresolved conflict.')
      if (!message && !r.merging && !(flags.has('--amend') && flags.has('--no-edit'))) return fail(r, 'This terminal has no text editor. Give the message with -m "Your message", or use --amend --no-edit to keep the last one.')
      const parent = headCommit(r)
      if (flags.has('--amend')) {
        if (!parent) return fail(r, 'fatal: You have nothing to amend.')
        const old = r.commits[parent]
        const id = makeCommit(r, old.parents, message ?? old.message, r.index)
        if (branch) r.branches[branch] = id
        else r.head = { detached: id }
        return { repo: r, output: [`[${branch ?? 'detached HEAD'} ${id}] ${message ?? old.message}`, ' (amended)'], ok: true }
      }
      if (!r.merging && same(r.index, treeOf(r, parent))) {
        const out = [branch ? `On branch ${branch}` : 'HEAD detached']
        const s = statusLists(r)
        if (s.unstaged.length || s.untracked.length) out.push('Changes not staged for commit or untracked files are present.', 'no changes added to commit (use "git add" and/or "git commit -a")')
        else out.push('nothing to commit, working tree clean')
        return fail(r, ...out)
      }
      const parents = parent ? [parent] : []
      if (r.merging) parents.push(r.merging.other)
      const msg = message ?? `Merge branch '${r.merging!.label}'${branch && branch !== 'main' ? ` into ${branch}` : ''}`
      const id = makeCommit(r, parents, msg, r.index)
      if (branch) r.branches[branch] = id
      else r.head = { detached: id }
      r.merging = null
      const changed = Object.keys({ ...treeOf(r, parent), ...r.index }).filter((f) => treeOf(r, parent)[f] !== r.index[f]).length
      return { repo: r, output: [`[${branch ?? 'detached HEAD'} ${id}] ${msg}`, ` ${changed} file${changed === 1 ? '' : 's'} changed`], ok: true }
    }

    case 'log': {
      const all = flags.has('--all')
      const starts = all ? [...Object.values(r.branches), ...Object.values(r.tracking), headCommit(r)] : [headCommit(r)]
      const ids = new Set<string>()
      for (const s of starts) for (const a of ancestors(r, s ?? null)) ids.add(a)
      const list = [...ids].map((i) => r.commits[i]).sort((a, b) => b.seq - a.seq)
      if (!list.length) return fail(r, `fatal: your current branch '${branch}' does not have any commits yet`)
      const n = rest.find((w) => /^-\d+$/.test(w))
      const shown = n ? list.slice(0, Number(n.slice(1))) : list.slice(0, 20)
      if (flags.has('--oneline')) return { repo: r, output: shown.map((c) => `${c.id}${decorate(r, c.id)} ${c.message}`), ok: true }
      return { repo: r, output: shown.flatMap((c) => [`commit ${c.id}${decorate(r, c.id)}`, `Author: ${c.author}`, '', `    ${c.message}`, '']), ok: true }
    }

    case 'diff': {
      if (flags.has('--staged') || flags.has('--cached')) return { repo: r, output: diffFiles(treeOf(r, headCommit(r)), r.index), ok: true }
      if (args.length) {
        const a = resolveRef(r, args[0].split('..')[0])
        const bRef = args[0].includes('..') ? args[0].split('..')[1] : args[1]
        const b = bRef ? resolveRef(r, bRef) : null
        if (!a) return fail(r, `fatal: ambiguous argument '${args[0]}': unknown revision`)
        return { repo: r, output: diffFiles(treeOf(r, a), b ? treeOf(r, b) : r.work), ok: true }
      }
      const tracked: Files = {}
      for (const f of Object.keys(r.index)) if (f in r.work) tracked[f] = r.work[f]
      return { repo: r, output: diffFiles(r.index, tracked), ok: true }
    }

    case 'branch': {
      if (flags.has('-d') || flags.has('-D')) {
        const name = args[0]
        if (!name || !r.branches[name]) return fail(r, `error: branch '${name ?? ''}' not found.`)
        if (name === branch) return fail(r, `error: cannot delete branch '${name}' used by worktree`)
        const inFolder = folderWith(r, name)
        if (inFolder) return fail(r, `error: cannot delete branch '${name}' used by worktree at '../${inFolder}'`)
        const up = r.upstream[name]
        const ref = up && r.tracking[up] ? r.tracking[up] : headCommit(r)
        if (flags.has('-d') && !isAncestor(r, r.branches[name], ref) && !isAncestor(r, r.branches[name], headCommit(r)))
          return fail(r, `error: the branch '${name}' is not fully merged.`, `hint: If you are sure you want to delete it, run 'git branch -D ${name}'`)
        const id = r.branches[name]
        delete r.branches[name]
        delete r.upstream[name]
        return { repo: r, output: [`Deleted branch ${name} (was ${id}).`], ok: true }
      }
      if (flags.has('-a') || flags.has('-r') || !args.length) {
        const local = flags.has('-r') ? [] : Object.keys(r.branches).sort().map((b) => (b === branch ? `* ${b}` : `  ${b}`))
        const remote = flags.has('-a') || flags.has('-r') ? Object.keys(r.tracking).sort().map((b) => `  remotes/origin/${b}`) : []
        return { repo: r, output: [...local, ...remote], ok: true }
      }
      const name = args[0]
      if (r.branches[name]) return fail(r, `fatal: a branch named '${name}' already exists`)
      const at = args[1] ? resolveRef(r, args[1]) : headCommit(r)
      if (!at) return fail(r, `fatal: not a valid object name: '${args[1] ?? 'HEAD'}'`)
      r.branches[name] = at
      return { repo: r, output: [], ok: true }
    }

    case 'switch':
    case 'checkout': {
      const create = flags.has('-c') || flags.has('-b')
      const target = args[0]
      if (!target) return fail(r, sub === 'switch' ? 'fatal: missing branch or commit argument' : 'error: specify a branch or file')
      if (sub === 'checkout' && !create && rest.includes('--')) {
        const f = rest[rest.indexOf('--') + 1]
        if (!(f in r.index)) return fail(r, `error: pathspec '${f}' did not match any file(s) known to git`)
        r.work[f] = r.index[f]
        return { repo: r, output: [`Updated 1 path from the index`], ok: true }
      }
      if (r.merging) return fail(r, 'error: you need to resolve your current index first')
      if (create) {
        if (r.branches[target]) return fail(r, `fatal: a branch named '${target}' already exists`)
        const at = args[1] ? resolveRef(r, args[1]) : headCommit(r)
        if (!at) return fail(r, `fatal: '${args[1]}' is not a commit`)
        const blocked = canCarry(r, at)
        if (blocked.length) return fail(r, 'error: Your local changes to the following files would be overwritten by checkout:', ...blocked.map((f) => `\t${f}`), 'Please commit your changes or stash them before you switch branches.', 'Aborting')
        moveHead(r, at)
        r.branches[target] = at
        if (args[1]?.startsWith('origin/')) r.upstream[target] = args[1].slice(7)
        r.head = { branch: target }
        return { repo: r, output: [`Switched to a new branch '${target}'`], ok: true }
      }
      let to: string | null
      let newHead: Repo['head']
      if (r.branches[target]) {
        to = r.branches[target]
        newHead = { branch: target }
      } else if (r.tracking[target]) {
        to = r.tracking[target]
        r.branches[target] = to
        r.upstream[target] = target
        newHead = { branch: target }
      } else {
        to = resolveRef(r, target)
        if (!to) return fail(r, sub === 'switch' ? `fatal: invalid reference: ${target}` : `error: pathspec '${target}' did not match any file(s) known to git`)
        if (sub === 'switch' && !flags.has('--detach')) return fail(r, 'fatal: a branch is expected, got commit', 'hint: If you want to detach HEAD at the commit, try again with the --detach option.')
        newHead = { detached: to }
      }
      if ('branch' in newHead && newHead.branch === branch) return { repo: r, output: [`Already on '${branch}'`], ok: true }
      const usedIn = 'branch' in newHead ? folderWith(r, newHead.branch) : undefined
      if (usedIn) return fail(r, `fatal: '${target}' is already used by worktree at '../${usedIn}'`)
      const blocked = canCarry(r, to)
      if (blocked.length) return fail(r, 'error: Your local changes to the following files would be overwritten by checkout:', ...blocked.map((f) => `\t${f}`), 'Please commit your changes or stash them before you switch branches.', 'Aborting')
      moveHead(r, to)
      r.head = newHead
      const out = 'branch' in newHead ? [`Switched to branch '${newHead.branch}'`, ...aheadBehind(r, newHead.branch)] : [`HEAD is now at ${to}`]
      return { repo: r, output: out, ok: true }
    }

    case 'merge': {
      if (flags.has('--abort')) {
        if (!r.merging) return fail(r, 'fatal: There is no merge to abort (MERGE_HEAD missing).')
        checkoutTree(r, headCommit(r))
        r.merging = null
        return { repo: r, output: [], ok: true }
      }
      const label = args[0]
      const other = label ? resolveRef(r, label) : branch && r.upstream[branch] ? (r.tracking[r.upstream[branch]] ?? null) : null
      if (!other) return fail(r, `merge: ${label ?? ''} - not something we can merge`)
      return doMerge(r, other, label ?? `origin/${r.upstream[branch!]}`, flags.has('--no-ff'), flags.has('--ff-only'))
    }

    case 'rebase': {
      if (flags.has('--abort') || flags.has('--continue')) return fail(r, 'fatal: no rebase in progress')
      if (!branch) return fail(r, 'fatal: rebasing a detached HEAD is not supported in this terminal')
      const ontoRef = args[0] ?? (r.upstream[branch] ? `origin/${r.upstream[branch]}` : undefined)
      const onto = ontoRef ? resolveRef(r, ontoRef) : null
      if (!onto) return fail(r, `fatal: invalid upstream '${ontoRef ?? ''}'`)
      if (!isClean(r)) return fail(r, 'error: cannot rebase: You have unstaged changes.', 'error: Please commit or stash them.')
      const head = headCommit(r)!
      if (flags.has('-i') || flags.has('--interactive')) return openTodo(r, onto, flags.has('--autosquash'))
      if (isAncestor(r, head, onto)) {
        r.branches[branch] = onto
        checkoutTree(r, onto)
        return { repo: r, output: [`Successfully rebased and updated refs/heads/${branch}.`], ok: true }
      }
      if (isAncestor(r, onto, head)) return { repo: r, output: [`Current branch ${branch} is up to date.`], ok: true }
      const base = ancestors(r, onto)
      const mine = [...ancestors(r, head)].filter((c) => !base.has(c)).map((c) => r.commits[c]).sort((a, b) => a.seq - b.seq)
      let tip = onto
      for (const c of mine) {
        if (c.parents.length > 1) continue
        const tree = applyChanges(treeOf(r, tip), changesOf(r, c.id))
        if (!tree) return fail(input, `error: could not apply ${c.id}... ${c.message}`, 'This terminal undoes a rebase that hits a conflict. Practise conflicts with git merge instead.')
        tip = makeCommit(r, [tip], c.message, tree, c.author)
      }
      r.branches[branch] = tip
      checkoutTree(r, tip)
      return { repo: r, output: [`Successfully rebased and updated refs/heads/${branch}.`], ok: true }
    }

    case 'fetch':
      return { repo: r, output: fetchAll(r, flags.has('--prune') || flags.has('-p')), ok: true }

    case 'pull': {
      if (!branch) return fail(r, 'You are not currently on a branch.')
      const up = r.upstream[branch]
      if (!up) return fail(r, 'There is no tracking information for the current branch.', `    git branch --set-upstream-to=origin/<branch> ${branch}`)
      const fetched = { output: fetchAll(r, false) }
      const f = r
      const other = f.tracking[up]
      if (!other) return fail(f, `Your configuration specifies to merge with the ref 'refs/heads/${up}' from the remote, but no such ref was fetched.`)
      const res = flags.has('--rebase') ? run(f, `git rebase origin/${up}`) : doMerge(f, other, `origin/${up}`, false, false)
      if (flags.has('--rebase')) res.repo.history.pop()
      return { repo: res.repo, output: [...fetched.output, ...res.output], ok: res.ok }
    }

    case 'push': {
      const setUp = flags.has('-u') || flags.has('--set-upstream')
      const force = flags.has('--force') || flags.has('-f')
      const lease = flags.has('--force-with-lease')
      if (flags.has('--delete') || flags.has('-d')) {
        const name = args[1] ?? args[0]
        if (!(name in r.remote)) return fail(r, `error: unable to delete '${name}': remote ref does not exist`)
        delete r.remote[name]
        delete r.tracking[name]
        return { repo: r, output: ['To github.com:team/shop.git', ` - [deleted]         ${name}`], ok: true }
      }
      if (args[0] && args[0] !== 'origin') return fail(r, `fatal: '${args[0]}' does not appear to be a git repository`)
      if (flags.has('--tags') || (args[1] && r.tags[args[1]] && !r.branches[args[1]])) {
        const names = flags.has('--tags') ? Object.keys(r.tags) : [args[1]]
        const fresh = names.filter((t) => r.remoteTags[t] !== r.tags[t].id)
        for (const t of fresh) r.remoteTags[t] = r.tags[t].id
        return { repo: r, output: fresh.length ? ['To github.com:team/shop.git', ...fresh.map((t) => ` * [new tag]         ${t} -> ${t}`)] : ['Everything up-to-date'], ok: true }
      }
      const name = args[1] ?? (branch ? r.upstream[branch] : undefined)
      if (!branch) return fail(r, 'fatal: You are not currently on a branch.')
      if (!name) return fail(r, `fatal: The current branch ${branch} has no upstream branch.`, 'To push the current branch and set the remote as upstream, use', '', `    git push --set-upstream origin ${branch}`)
      const local = r.branches[args[1] ?? branch] ?? headCommit(r)
      const remote = r.remote[name]
      if (remote && !isAncestor(r, remote, local)) {
        const leaseOk = lease && r.tracking[name] === remote
        if (!force && !leaseOk)
          return fail(r, 'To github.com:team/shop.git', ` ! [rejected]        ${branch} -> ${name} (${lease ? 'stale info' : 'non-fast-forward'})`, `error: failed to push some refs to 'github.com:team/shop.git'`, lease ? 'hint: Someone pushed since you last fetched. Fetch and look first.' : 'hint: Updates were rejected because the tip of your current branch is behind', lease ? '' : 'hint: its remote counterpart. If you rewrote history on purpose, use --force-with-lease.')
      }
      if (remote === local) {
        r.tracking[name] = local
        if (setUp) r.upstream[branch] = name
        return { repo: r, output: ['Everything up-to-date', ...(setUp ? [`branch '${branch}' set up to track 'origin/${name}'.`] : [])], ok: true }
      }
      if (name === 'main' && r.protectMain) {
        return fail(r, 'remote: error: GH006: Protected branch update failed for refs/heads/main.', 'remote: error: Changes must be made through a pull request.', ' ! [remote rejected] main -> main (protected branch hook declined)')
      }
      const out = ['To github.com:team/shop.git']
      if (!remote) out.push(` * [new branch]      ${branch} -> ${name}`)
      else out.push(`   ${remote}..${local}  ${branch} -> ${name}${force || lease ? ' (forced update)' : ''}`)
      r.remote[name] = local
      r.tracking[name] = local
      if (setUp) {
        r.upstream[branch] = name
        out.push(`branch '${branch}' set up to track 'origin/${name}'.`)
      }
      return { repo: r, output: out, ok: true }
    }

    case 'stash': {
      const action = args[0] ?? 'push'
      if (action === 'push' || action === 'save') {
        if (isClean(r)) return fail(r, 'No local changes to save')
        const mi = rest.indexOf('-m')
        r.stash.unshift({ work: { ...r.work }, index: { ...r.index }, message: mi >= 0 ? rest[mi + 1] : `WIP on ${branch}: ${headCommit(r)} ${r.commits[headCommit(r)!]?.message ?? ''}` })
        const keep: Files = {}
        for (const [f, v] of Object.entries(r.work)) if (!(f in r.index)) keep[f] = v
        checkoutTree(r, headCommit(r))
        Object.assign(r.work, keep)
        return { repo: r, output: [`Saved working directory and index state ${r.stash[0].message}`], ok: true }
      }
      if (action === 'list') return { repo: r, output: r.stash.map((s, i) => `stash@{${i}}: ${s.message}`), ok: true }
      if (action === 'pop' || action === 'apply') {
        const s = r.stash[0]
        if (!s) return fail(r, 'No stash entries found.')
        if (!isClean(r)) return fail(r, 'error: Your local changes would be overwritten by merge. Commit or stash them first.')
        const head = treeOf(r, headCommit(r))
        for (const f of new Set([...Object.keys(s.work), ...Object.keys(s.index)])) {
          if (s.work[f] !== undefined && s.work[f] !== head[f]) r.work[f] = s.work[f]
        }
        if (action === 'pop') r.stash.shift()
        return { repo: r, output: [...run(r, 'git status').output, ...(action === 'pop' ? [`Dropped refs/stash@{0}`] : [])], ok: true }
      }
      return fail(r, `error: unknown stash subcommand: ${action}`)
    }

    case 'reset': {
      const target = args[0] ? resolveRef(r, args[0]) : headCommit(r)
      if (args[0] && !target) return fail(r, `fatal: ambiguous argument '${args[0]}': unknown revision`)
      if (!branch) return fail(r, 'This terminal only resets a branch.')
      if (flags.has('--hard')) {
        r.branches[branch] = target!
        checkoutTree(r, target)
        r.merging = null
        return { repo: r, output: [`HEAD is now at ${target} ${r.commits[target!].message}`], ok: true }
      }
      r.branches[branch] = target!
      if (!flags.has('--soft')) r.index = { ...treeOf(r, target) }
      return { repo: r, output: flags.has('--soft') ? [] : ['Unstaged changes after reset:'], ok: true }
    }

    case 'revert': {
      const id = args[0] ? resolveRef(r, args[0]) : null
      if (!id) return fail(r, `fatal: bad revision '${args[0] ?? ''}'`)
      if (!isClean(r)) return fail(r, 'error: your local changes would be overwritten by revert.')
      if (r.commits[id].parents.length > 1) return fail(r, `error: commit ${id} is a merge but no -m option was given.`)
      const tree = applyChanges(treeOf(r, headCommit(r)), changesOf(r, id), true)
      if (!tree) return fail(r, `error: could not revert ${id}... ${r.commits[id].message}`)
      const msg = `Revert "${r.commits[id].message}"`
      const nid = makeCommit(r, [headCommit(r)!], msg, tree)
      r.branches[branch!] = nid
      checkoutTree(r, nid)
      return { repo: r, output: [`[${branch} ${nid}] ${msg}`], ok: true }
    }

    case 'cherry-pick': {
      const id = args[0] ? resolveRef(r, args[0]) : null
      if (!id) return fail(r, `fatal: bad revision '${args[0] ?? ''}'`)
      if (!branch) return fail(r, 'This terminal only cherry-picks onto a branch.')
      const tree = applyChanges(treeOf(r, headCommit(r)), changesOf(r, id))
      if (!tree) return fail(r, `error: could not apply ${id}... ${r.commits[id].message}`)
      const nid = makeCommit(r, [headCommit(r)!], r.commits[id].message, tree)
      r.branches[branch] = nid
      checkoutTree(r, nid)
      return { repo: r, output: [`[${branch} ${nid}] ${r.commits[id].message}`], ok: true }
    }

    case 'tag': {
      if (flags.has('-d')) {
        const name = args[0]
        if (!name || !r.tags[name]) return fail(r, `error: tag '${name ?? ''}' not found.`)
        delete r.tags[name]
        return { repo: r, output: [`Deleted tag '${name}'`], ok: true }
      }
      if (!args.length || flags.has('-l') || flags.has('--list')) return { repo: r, output: Object.keys(r.tags).sort(), ok: true }
      const mi = rest.indexOf('-m')
      const message = mi >= 0 ? rest[mi + 1] : undefined
      const name = args.find((a) => a !== message)!
      if (r.tags[name]) return fail(r, `fatal: tag '${name}' already exists`)
      const target = args.filter((a) => a !== message)[1]
      const id = target ? resolveRef(r, target) : headCommit(r)
      if (!id) return fail(r, `fatal: Failed to resolve '${target}' as a valid ref.`)
      if (flags.has('-a') && !message) return fail(r, 'This terminal has no text editor. Give the tag message with -m "Your message".')
      r.tags[name] = { id, message }
      return { repo: r, output: [], ok: true }
    }

    case 'reflog': {
      const out = [...r.reflog].reverse().slice(0, 20).map((e, i) => `${e.id} HEAD@{${i}}: ${e.note}`)
      return { repo: r, output: out, ok: true }
    }

    case 'show': {
      const id = resolveRef(r, args[0] ?? 'HEAD')
      if (!id) return fail(r, `fatal: ambiguous argument '${args[0]}': unknown revision`)
      const c = r.commits[id]
      const tag = args[0] && r.tags[args[0]]
      const head = tag && tag.message ? [`tag ${args[0]}`, '', tag.message, ''] : []
      return { repo: r, output: [...head, `commit ${c.id}${decorate(r, c.id)}`, `Author: ${c.author}`, '', `    ${c.message}`, '', ...diffFiles(treeOf(r, c.parents[0] ?? null), c.tree)], ok: true }
    }

    case 'rm': {
      if (!args.length) return fail(r, 'usage: git rm [--cached] <file>...')
      for (const f of args) {
        if (!(f in r.index)) return fail(r, `fatal: pathspec '${f}' did not match any files`)
        delete r.index[f]
        if (!flags.has('--cached')) delete r.work[f]
      }
      return { repo: r, output: args.map((f) => `rm '${f}'`), ok: true }
    }

    case 'mv': {
      const [from, to] = args
      if (!from || !to) return fail(r, 'usage: git mv <source> <destination>')
      if (!(from in r.index)) return fail(r, `fatal: not under version control, source=${from}, destination=${to}`)
      if (to in r.work) return fail(r, `fatal: destination exists, source=${from}, destination=${to}`)
      r.work[to] = r.work[from]
      r.index[to] = r.index[from]
      delete r.work[from]
      delete r.index[from]
      return { repo: r, output: [], ok: true }
    }

    case 'bisect':
      return bisect(r, rest)

    case 'worktree':
      return worktree(r, rest)

    case 'remote':
      return { repo: r, output: flags.has('-v') ? ['origin\tgit@github.com:team/shop.git (fetch)', 'origin\tgit@github.com:team/shop.git (push)'] : ['origin'], ok: true }

    default:
      return fail(r, `git: '${sub}' is not a git command in this terminal. Type help to see the ones it knows.`)
  }
}

// ---------------------------------------------------------------- add -p

/** The question git add -p waits on, as the terminal's prompt. */
export function hunkQuestion(r: Repo): string | null {
  if (!r.asking) return null
  const h = r.asking.hunks[r.asking.at]
  const splits = splitHunk(h, r.index[h.file], r.work[h.file]).length > 1
  return `(${r.asking.at + 1}/${r.asking.hunks.length}) Stage this hunk [y,n,q,a,d,${splits ? 's,' : ''}?]?`
}

const hunkText = (r: Repo, h: Hunk) => showHunk(h, r.index[h.file] ?? '', r.work[h.file] ?? '')

function startPatch(r: Repo, only: string[]): CommandResult {
  for (const f of only) if (!(f in r.index)) return fail(r, f in r.work ? 'No changes.' : `fatal: pathspec '${f}' did not match any files`)
  const files = Object.keys(r.index).filter((f) => f in r.work && r.index[f] !== r.work[f] && (!only.length || only.includes(f))).sort()
  const hunks = files.flatMap((f) => hunksOf(f, r.index[f], r.work[f]))
  if (!hunks.length) return { repo: r, output: ['No changes.'], ok: true }
  r.asking = { hunks, at: 0, taken: [] }
  return { repo: r, output: [`diff --git a/${hunks[0].file} b/${hunks[0].file}`, ...hunkText(r, hunks[0])], ok: true }
}

/** One answer to git add -p. Nothing is staged before the last question, as the places are counted from the old text. */
function answerHunk(r: Repo, answer: string): CommandResult {
  const q = r.asking!
  const h = q.hunks[q.at]
  if (answer === 's') {
    const parts = splitHunk(h, r.index[h.file], r.work[h.file])
    if (parts.length === 1) return { repo: r, output: ['Sorry, cannot split this hunk'], ok: true }
    q.hunks.splice(q.at, 1, ...parts)
    return { repo: r, output: [`Split into ${parts.length} hunks.`, ...hunkText(r, parts[0])], ok: true }
  }
  const sameFile = (x: Hunk, i: number) => i >= q.at && x.file === h.file
  if (answer === 'y') q.taken.push(h)
  else if (answer === 'a') q.taken.push(...q.hunks.filter(sameFile))
  else if (!['n', 'd', 'q'].includes(answer)) {
    return { repo: r, output: ['y - stage this hunk', 'n - do not stage this hunk', 'q - quit; do not stage this hunk or any of the remaining ones', 'a - stage this hunk and all later hunks in the file', 'd - do not stage this hunk or any of the later hunks in the file', 's - split the current hunk into smaller hunks', '? - print help', ...hunkText(r, h)], ok: true }
  }
  if (answer === 'q') q.at = q.hunks.length
  else do q.at++
  while ('ad'.includes(answer) && q.at < q.hunks.length && q.hunks[q.at].file === h.file)
  const next = q.hunks[q.at]
  if (next) return { repo: r, output: [...(next.file !== h.file ? [`diff --git a/${next.file} b/${next.file}`] : []), ...hunkText(r, next)], ok: true }
  for (const f of new Set(q.taken.map((x) => x.file))) r.index[f] = applyHunks(q.taken.filter((x) => x.file === f), r.index[f], r.work[f])
  delete r.asking
  return { repo: r, output: [], ok: true }
}

// ---------------------------------------------------------------- rebase -i

/** What the editor sends to the terminal: the whole list, or a file closed without saving. */
export const SAVE_TODO = ':wq\n'
export const DROP_TODO = ':q!'

function openTodo(r: Repo, onto: string, autosquash: boolean): CommandResult {
  const base = ancestors(r, onto)
  const list = [...ancestors(r, headCommit(r))].filter((c) => !base.has(c)).map((c) => r.commits[c]).filter((c) => c.parents.length < 2).sort((a, b) => a.seq - b.seq)
  if (!list.length) return fail(r, 'error: nothing to do')
  let rows = list.map((c) => ({ word: 'pick', c }))
  if (autosquash) {
    for (const row of rows.filter((x) => x.c.message.startsWith('fixup! '))) {
      const title = row.c.message.slice(7)
      const rest = rows.filter((x) => x !== row)
      let at = rest.findIndex((x) => x.c.message === title)
      if (at < 0) continue
      while (rest[at + 1]?.word === 'fixup') at++
      rest.splice(at + 1, 0, { word: 'fixup', c: row.c })
      rows = rest
    }
  }
  r.todo = {
    onto,
    text: [...rows.map((x) => `${x.word} ${x.c.id} # ${x.c.message}`), '', '# Commands:', '# pick = use the commit', '# reword = use it, with the message on this line', '# fixup = join it to the commit above', '# drop = leave the commit out', '# The lines run from top to bottom. You can move them.'].join('\n'),
  }
  return { repo: r, output: ['hint: Waiting for your editor to close the file...'], ok: true }
}

const TODO_WORDS: Record<string, string> = { p: 'pick', r: 'reword', s: 'squash', f: 'fixup', d: 'drop' }

function closeTodo(r: Repo, input: string): CommandResult {
  const { onto } = r.todo!
  const branch = currentBranch(r)!
  if (!input.startsWith(SAVE_TODO)) {
    if (input.trim() !== DROP_TODO) return fail(r, 'The list is still open in the editor. Save it or close it first.')
    delete r.todo
    return { repo: r, output: ['error: the rebase was left without changes'], ok: false }
  }
  /** Keeps the list open, so nothing that was typed is lost. */
  const wrong = (...output: string[]) => {
    r.todo!.text = input.slice(SAVE_TODO.length)
    return fail(r, ...output)
  }
  let tip = onto
  let picked = false
  const lines = input.slice(SAVE_TODO.length).split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  if (!lines.length) return wrong('error: nothing to do')
  for (const line of lines) {
    const [, first, ref, text] = /^(\S+)\s+(\S+)\s*#?\s*(.*)$/.exec(line) ?? []
    const word = TODO_WORDS[first] ?? first
    if (!Object.values(TODO_WORDS).includes(word)) return wrong(`error: invalid command '${first ?? line}'`, `error: invalid line: ${line}`)
    const c = r.commits[resolveRef(r, ref) ?? '']
    if (!c) return wrong(`error: could not parse '${ref}'`, `error: invalid line: ${line}`)
    if (word === 'drop') continue
    const joins = word === 'fixup' || word === 'squash'
    if (joins && !picked) return wrong(`error: cannot '${word}' without a previous commit`)
    const tree = applyChanges(treeOf(r, tip), changesOf(r, c.id))
    if (!tree) {
      delete r.todo
      return fail(r, `error: could not apply ${c.id}... ${c.message}`, 'This terminal undoes a rebase that hits a conflict, so your commits are as they were.')
    }
    const above = r.commits[tip]
    // A commit that did not change and stands where it stood keeps its ID, as in Git.
    if (joins) tip = makeCommit(r, above.parents, above.message, tree, above.author)
    else tip = word === 'pick' && c.parents[0] === tip ? c.id : makeCommit(r, [tip], word === 'reword' && text ? text : c.message, tree, c.author)
    picked = true
  }
  delete r.todo
  r.branches[branch] = tip
  checkoutTree(r, tip)
  return { repo: r, output: [`Successfully rebased and updated refs/heads/${branch}.`], ok: true }
}

// ---------------------------------------------------------------- bisect

/** Git's own guess of how many more tests a number of commits needs. */
function stepsFor(all: number): number {
  if (all < 3) return 0
  const n = Math.floor(Math.log2(all))
  return 2 ** n < 3 * (all - 2 ** n) ? n : n - 1
}

/** Goes to the commit in the middle, or names the first bad one. */
function bisectNext(r: Repo): string[] {
  const b = r.bisect!
  if (!b.bad && !b.good.length) return ['status: waiting for both good and bad commits']
  if (!b.bad) return [`status: waiting for bad commit, ${b.good.length} good commit${b.good.length > 1 ? 's' : ''} known`]
  if (!b.good.length) return ['status: waiting for good commit(s), bad commit known']
  const ruledOut = new Set(b.good.flatMap((g) => [...ancestors(r, g)]))
  const left = [...ancestors(r, b.bad)].filter((c) => !ruledOut.has(c))
  if (left.length === 1) {
    b.found = left[0]
    const c = r.commits[left[0]]
    return [`${c.id} is the first bad commit`, `commit ${c.id}`, `Author: ${c.author}`, '', `    ${c.message}`, '', ...changesOf(r, c.id).map((x) => ` ${x.file}`)]
  }
  const size = (c: string) => [...ancestors(r, c)].filter((x) => !ruledOut.has(x)).length
  const middle = left.filter((c) => c !== b.bad).map((c) => ({ c, n: size(c) })).sort((x, y) => Math.min(y.n, left.length - y.n) - Math.min(x.n, left.length - x.n) || x.n - y.n)[0]
  moveHead(r, middle.c)
  r.head = { detached: middle.c }
  const after = left.length - middle.n - 1
  const steps = stepsFor(left.length)
  return [`Bisecting: ${after} revision${after === 1 ? '' : 's'} left to test after this (roughly ${steps} step${steps === 1 ? '' : 's'})`, `[${middle.c}] ${r.commits[middle.c].message}`]
}

function bisect(r: Repo, [what, ...rest]: string[]): CommandResult {
  if (what === 'start') {
    if (!isClean(r)) return fail(r, 'error: Your local changes would be overwritten by checkout.', 'Please commit your changes or stash them first.')
    const ids = rest.map((x) => resolveRef(r, x))
    const unknown = ids.indexOf(null)
    if (unknown >= 0) return fail(r, `fatal: '${rest[unknown]}' does not appear to be a valid revision`)
    r.bisect = { from: r.bisect?.from ?? r.head, bad: ids[0] ?? null, good: ids.slice(1) as string[], found: null }
    return { repo: r, output: bisectNext(r), ok: true }
  }
  if (!r.bisect) return fail(r, what === 'reset' ? 'We are not bisecting.' : 'You need to start by "git bisect start"')
  if (what === 'reset') {
    const { from } = r.bisect
    moveHead(r, 'branch' in from ? r.branches[from.branch] : from.detached)
    r.head = from
    delete r.bisect
    return { repo: r, output: 'branch' in from ? [`Switched to branch '${from.branch}'`] : [], ok: true }
  }
  if (what === 'good' || what === 'bad') {
    const id = rest[0] ? resolveRef(r, rest[0]) : headCommit(r)
    if (!id) return fail(r, `error: Bad rev input: ${rest[0]}`)
    if (what === 'good' && r.bisect.bad && isAncestor(r, r.bisect.bad, id)) return fail(r, 'Some good revs are not ancestors of the bad rev.', 'git bisect cannot work properly in this case.', 'Maybe you mistook good and bad revs?')
    if (what === 'bad' && r.bisect.good.some((g) => isAncestor(r, id, g))) return fail(r, 'Some good revs are not ancestors of the bad rev.', 'git bisect cannot work properly in this case.', 'Maybe you mistook good and bad revs?')
    if (what === 'good') r.bisect.good.push(id)
    else r.bisect.bad = id
    return { repo: r, output: bisectNext(r), ok: true }
  }
  if (what === 'run') {
    if (rest[0] !== 'grep') return fail(r, 'This terminal can only run grep here, for example: git bisect run grep -q "text" file')
    if (!r.bisect.bad || !r.bisect.good.length) return fail(r, 'error: bisect run cannot continue any more', 'hint: Give it both ends first: git bisect start <bad> <good>')
    const [text, file] = rest.slice(1).filter((w) => !w.startsWith('-'))
    const out: string[] = []
    while (!r.bisect.found) {
      const id = headCommit(r)!
      // As the shell would: grep ends with 0 when the text is there, and that means good.
      if ((r.work[file] ?? '').includes(text)) r.bisect.good.push(id)
      else r.bisect.bad = id
      out.push(`running ${rest.map((w) => `'${w}'`).join(' ')}`, ...bisectNext(r))
    }
    return { repo: r, output: [...out, 'bisect found first bad commit'], ok: true }
  }
  return fail(r, 'usage: git bisect [start|good|bad|run|reset]')
}

// ---------------------------------------------------------------- worktree

function worktree(r: Repo, [what, ...rest]: string[]): CommandResult {
  const here = r.folder ?? MAIN_FOLDER
  const nameOf = (path = '') => path.replace(/^\.\.\//, '').replace(/\/$/, '')
  const label = (h: Repo['head']) => ('branch' in h ? `[${h.branch}]` : '(detached HEAD)')
  const all = { ...r.folders, [here]: { head: r.head } }
  if (what === 'list') {
    const names = [MAIN_FOLDER, ...Object.keys(all).filter((f) => f !== MAIN_FOLDER).sort()]
    const width = Math.max(...names.map((n) => n.length)) + 14
    return { repo: r, output: names.map((n) => { const h = all[n].head; return `${`/home/you/${n}`.padEnd(width)}${'branch' in h ? r.branches[h.branch] : h.detached} ${label(h)}` }), ok: true }
  }
  if (what === 'add') {
    const b = rest.indexOf('-b')
    const fresh = b >= 0 ? rest[b + 1] : undefined
    const [path, start] = rest.filter((w, i) => !w.startsWith('-') && !(b >= 0 && i === b + 1))
    const folder = nameOf(path)
    if (!folder) return fail(r, 'usage: git worktree add [-b <new-branch>] <path> [<commit-ish>]')
    if (!path.startsWith('../') || folder.includes('/')) return fail(r, 'This terminal makes worktrees beside the clone. Use a path such as ../shop-fix.')
    if (all[folder]) return fail(r, `fatal: '../${folder}' already exists`)
    const name = fresh ?? start ?? folder
    if (fresh && r.branches[fresh]) return fail(r, `fatal: a branch named '${fresh}' already exists`)
    const at = resolveRef(r, fresh ? (start ?? 'HEAD') : r.branches[name] ? name : (start ?? 'HEAD'))
    if (!at) return fail(r, `fatal: invalid reference: ${start}`)
    const used = !fresh && r.branches[name] ? (name === currentBranch(r) ? here : folderWith(r, name)) : undefined
    if (used) return fail(r, `fatal: '${name}' is already used by worktree at '../${used}'`)
    const makes = !!fresh || (!start && !r.branches[name])
    if (makes) r.branches[name] = at
    const head = r.branches[name] ? { branch: name } : { detached: at }
    r.folders = { ...r.folders, [folder]: { head, work: { ...treeOf(r, at) }, index: { ...treeOf(r, at) }, merging: null } }
    return { repo: r, output: [`Preparing worktree (${makes ? `new branch '${name}'` : 'branch' in head ? `checking out '${name}'` : `detached HEAD ${at}`})`, `HEAD is now at ${at} ${r.commits[at].message}`], ok: true }
  }
  if (what === 'remove') {
    const folder = nameOf(rest.find((w) => !w.startsWith('-')))
    if (folder === here) return fail(r, `fatal: you are in '../${folder}'. Leave the folder first: cd ../${MAIN_FOLDER}`)
    if (folder === MAIN_FOLDER) return fail(r, `fatal: '../${MAIN_FOLDER}' is a main working tree`)
    const f = r.folders?.[folder]
    if (!f) return fail(r, `fatal: '../${folder}' is not a working tree`)
    const tree = treeOf(r, 'branch' in f.head ? r.branches[f.head.branch] : f.head.detached)
    if (!rest.includes('--force') && !rest.includes('-f') && !(same(tree, f.index) && same(f.index, f.work))) return fail(r, `fatal: '../${folder}' contains modified or untracked files, use --force to delete it`)
    delete r.folders![folder]
    return { repo: r, output: [], ok: true }
  }
  return fail(r, 'usage: git worktree [add|list|remove]')
}

function fetchAll(r: Repo, prune: boolean): string[] {
  const out: string[] = []
  for (const [b, id] of Object.entries(r.remote)) {
    if (r.tracking[b] !== id) out.push(r.tracking[b] ? `   ${r.tracking[b]}..${id}  ${b} -> origin/${b}` : ` * [new branch]      ${b} -> origin/${b}`)
    r.tracking[b] = id
  }
  if (prune)
    for (const b of Object.keys(r.tracking))
      if (!(b in r.remote)) {
        out.push(` - [deleted]         (none) -> origin/${b}`)
        delete r.tracking[b]
      }
  if (out.length) out.unshift('From github.com:team/shop')
  return out
}

function doMerge(r: Repo, other: string, label: string, noFF: boolean, ffOnly: boolean): CommandResult {
  const branch = currentBranch(r)
  const head = headCommit(r)
  if (r.merging) return fail(r, 'error: Merging is not possible because you have unmerged files.')
  if (!isClean(r)) return fail(r, 'error: Your local changes to the following files would be overwritten by merge.', 'Please commit your changes or stash them before you merge.', 'Aborting')
  if (isAncestor(r, other, head)) return { repo: r, output: ['Already up to date.'], ok: true }
  if (isAncestor(r, head, other) && !noFF) {
    if (branch) r.branches[branch] = other
    else r.head = { detached: other }
    checkoutTree(r, other)
    return { repo: r, output: [`Updating ${head}..${other}`, 'Fast-forward'], ok: true }
  }
  if (ffOnly) return fail(r, 'fatal: Not possible to fast-forward, aborting.')
  const base = mergeBase(r, head!, other)
  const m = mergeTrees(treeOf(r, base), treeOf(r, head), treeOf(r, other), label)
  if (m.conflicts.length) {
    r.work = { ...m.tree }
    r.index = { ...m.tree }
    for (const f of m.conflicts) r.index[f] = treeOf(r, head)[f] ?? ''
    r.merging = { other, label, conflicts: m.conflicts }
    return { repo: r, output: [...m.conflicts.flatMap((f) => [`Auto-merging ${f}`, `CONFLICT (content): Merge conflict in ${f}`]), 'Automatic merge failed; fix conflicts and then commit the result.'], ok: false }
  }
  const msg = `Merge ${label.startsWith('origin/') ? `remote-tracking branch '${label}'` : `branch '${label}'`}${branch && branch !== 'main' ? ` into ${branch}` : ''}`
  const id = makeCommit(r, [head!, other], msg, m.tree)
  if (branch) r.branches[branch] = id
  checkoutTree(r, id)
  return { repo: r, output: [`Merge made by the 'ort' strategy.`], ok: true }
}

export const HELP = [
  'Git commands this terminal knows:',
  '  status, add, restore [--staged], commit -m [-a] [--amend], log [--oneline] [--all],',
  '  diff [--staged], branch [-d|-D|-a], switch [-c], checkout [-b], merge [--abort|--no-ff],',
  '  rebase, fetch [--prune], pull [--rebase], push [-u] [--force-with-lease] [--delete],',
  '  stash [push|pop|list], reset [--soft|--hard], revert, cherry-pick, remote -v,',
  '  tag [-a -m|-d], reflog, show, rm [--cached], mv, push --tags,',
  '  add -p, commit --fixup, rebase -i [--autosquash], bisect [start|good|bad|run|reset],',
  '  worktree [add|list|remove]',
  'Other commands: ls, cat <file>, grep <text> <file>, cd <folder>, clear, help',
]

// ---------------------------------------------------------------- GitHub side

/** The teammate or the platform acting on the remote, outside your terminal. */
export function remoteCommit(r: Repo, branch: string, message: string, change: Files, author: string): Repo {
  const out = clone(r)
  const parent = out.remote[branch]
  const tree = { ...treeOf(out, parent) , ...change }
  const id = makeCommit(out, [parent], message, tree, author)
  out.remote[branch] = id
  return out
}

export function openPR(r: Repo, branch: string, title: string): Repo {
  const out = clone(r)
  if (out.prs.some((p) => p.branch === branch && p.state === 'open')) return out
  out.prs.push({ number: 40 + out.prs.length + 1, branch, title, state: 'open', approved: false, changesRequested: false })
  return out
}

export function prFor(r: Repo, branch: string): PullRequest | undefined {
  return r.prs.find((p) => p.branch === branch)
}

/** Why GitHub would refuse to merge this pull request now, or null if it can. */
export function prBlocker(r: Repo, pr: PullRequest, requireUpToDate: boolean): string | null {
  const tip = r.remote[pr.branch]
  if (!tip) return 'The branch is not on GitHub. Push it first.'
  if (!pr.approved) return 'It needs an approving review.'
  if (requireUpToDate && !isAncestor(r, r.remote.main, tip)) return 'The branch is out of date with main. Update it, then push again.'
  const base = mergeBase(r, r.remote.main, tip)
  const m = mergeTrees(treeOf(r, base), treeOf(r, r.remote.main), treeOf(r, tip), pr.branch)
  if (m.conflicts.length) return `It has conflicts with main in ${m.conflicts.join(', ')}. Resolve them locally and push.`
  return null
}

export function mergePR(r: Repo, pr: PullRequest): Repo {
  const out = clone(r)
  const tip = out.remote[pr.branch]
  const main = out.remote.main
  const base = mergeBase(out, main, tip)
  const m = mergeTrees(treeOf(out, base), treeOf(out, main), treeOf(out, tip), pr.branch)
  const id = makeCommit(out, [main, tip], `Merge pull request #${pr.number} from team/${pr.branch}`, m.tree, 'GitHub')
  out.remote.main = id
  out.prs = out.prs.map((p) => (p.number === pr.number ? { ...p, state: 'merged' } : p))
  return out
}

export function newRepo(files: Files, history: { message: string; change: Files; author: string }[]): Repo {
  const r: Repo = { commits: {}, branches: {}, remote: {}, tracking: {}, upstream: { main: 'main' }, head: { branch: 'main' }, work: {}, index: {}, stash: [], merging: null, prs: [], seq: 0, history: [], protectMain: true, tags: {}, remoteTags: {}, reflog: [] }
  let tree: Files = { ...files }
  let parent: string | null = null
  for (const h of history) {
    tree = { ...tree, ...h.change }
    parent = makeCommit(r, parent ? [parent] : [], h.message, tree, h.author)
  }
  r.branches.main = parent!
  r.remote.main = parent!
  r.tracking.main = parent!
  checkoutTree(r, parent)
  r.reflog.push({ id: parent!, note: 'clone: from github.com:team/shop.git' })
  return r
}
