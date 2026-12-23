import type { Route } from '../lib/router'

/**
 * Keyboard shortcuts, in one place so the help overlay and the handlers
 * agree. "G then a letter" jumps to a section, as in Gmail and GitHub.
 */

/**
 * In the sidebar's order, then the header's. Each key is a letter of its
 * label, the first one when it is free, so the keys can be guessed.
 */
export const GO_KEYS: { key: string; route: Route; label: string }[] = [
  { key: 'l', route: 'learn', label: 'Learn' },
  { key: 'p', route: 'learning-path', label: 'Learning path' },
  { key: 'c', route: 'cheatsheet', label: 'Cheat sheet' },
  { key: 'i', route: 'idioms', label: 'Idiomatic Python' },
  { key: 'g', route: 'git', label: 'Git practice' },
  { key: 'a', route: 'auth', label: 'Auth explorer' },
  { key: 'o', route: 'gcp', label: 'Google Cloud' },
  { key: 'w', route: 'aws', label: 'AWS' },
  { key: 'z', route: 'azure', label: 'Azure' },
  { key: 'n', route: 'integration', label: 'Integration' },
  { key: 'b', route: 'blueprints', label: 'Blueprints' },
  { key: 't', route: 'agentic', label: 'Agentic AI' },
  { key: 's', route: 'sap', label: 'SAP' },
  { key: 'f', route: 'infor', label: 'Infor LN' },
  { key: 'k', route: 'skills', label: 'Skills' },
  { key: 'e', route: 'agents', label: 'Agents' },
  { key: 'r', route: 'glossary', label: 'Glossary' },
  { key: 'm', route: 'compare', label: 'Compare' },
]

export interface Shortcut {
  what: string
  /** Keys pressed together. "Mod" is Command on a Mac and Ctrl elsewhere. */
  keys: string[]
  /** The keys are alternatives, such as the four arrows, and not pressed together. */
  either?: boolean
}

export interface ShortcutGroup {
  title: string
  note?: string
  items: Shortcut[]
}

/** Shown beside the "Go to" keys. */
export const SITE_SHORTCUTS: ShortcutGroup[] = [
  {
    title: 'Anywhere',
    items: [
      { what: 'Show or hide this list', keys: ['?'] },
      { what: 'Search, on pages that have it', keys: ['/'] },
      { what: 'Light or dark theme', keys: ['D'] },
      { what: 'Previous or next item in a page’s list', keys: ['[', ']'], either: true },
    ],
  },
]

/** Keys of one tool, which work while the focus is inside it. */
export const TOOL_SHORTCUTS: ShortcutGroup[] = [
  {
    title: 'Simulator',
    note: 'Click the canvas or a component first.',
    items: [
      { what: 'Send the request', keys: ['R'] },
      { what: 'Add a component', keys: ['A'] },
      { what: 'Next component', keys: ['Tab'] },
      { what: 'Select the component', keys: ['Enter'] },
      { what: 'Move it (with Shift, further)', keys: ['Left', 'Up', 'Down', 'Right'], either: true },
      { what: 'Connect it to another', keys: ['C'] },
      { what: 'Duplicate it', keys: ['Mod', 'D'] },
      { what: 'Remove it, or a connection', keys: ['Delete'] },
      { what: 'Stop connecting, or select nothing', keys: ['Esc'] },
      { what: 'Undo', keys: ['Mod', 'Z'] },
      { what: 'Redo', keys: ['Mod', 'Shift', 'Z'] },
      { what: 'Fit to the canvas', keys: ['F'] },
      { what: 'Zoom in, out, or to 100%', keys: ['+', '−', '0'], either: true },
      { what: 'Snap to grid', keys: ['G'] },
      { what: 'Layers', keys: ['L'] },
    ],
  },
  {
    title: 'Learning path lessons',
    note: 'Click inside the lesson first.',
    items: [
      { what: 'Show a hint', keys: ['H'] },
      { what: 'Next task, once this one is done', keys: ['N'] },
      { what: 'Pause or continue', keys: ['P'] },
      { what: 'Open or close the guide', keys: ['G'] },
    ],
  },
]
