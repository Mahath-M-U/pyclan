import type { Route } from '../lib/router'

/**
 * Keyboard shortcuts, in one place so the help overlay and the handlers
 * agree. "G then a letter" jumps to a section, as in Gmail and GitHub.
 */

export const GO_KEYS: { key: string; route: Route; label: string }[] = [
  { key: 'h', route: 'cheatsheet', label: 'Python cheat sheet' },
  { key: 'i', route: 'idioms', label: 'Idiomatic Python' },
  { key: 'c', route: 'courses', label: 'Learn' },
  { key: 'k', route: 'skills', label: 'Skills' },
  { key: 'm', route: 'compare', label: 'Compare' },
  { key: 'g', route: 'git', label: 'Git practice' },
  { key: 'a', route: 'auth', label: 'Auth explorer' },
  { key: 'o', route: 'gcp', label: 'Google Cloud' },
  { key: 'w', route: 'aws', label: 'AWS' },
  { key: 'z', route: 'azure', label: 'Azure' },
  { key: 'n', route: 'integration', label: 'Integration' },
  { key: 'b', route: 'blueprints', label: 'Blueprints' },
  { key: 'y', route: 'agentic', label: 'Agentic AI' },
  { key: 'e', route: 'agents', label: 'Agents' },
  { key: 'r', route: 'glossary', label: 'Glossary' },
  { key: 's', route: 'sap', label: 'SAP' },
  { key: 'l', route: 'infor', label: 'Infor LN' },
]

export interface ShortcutGroup {
  title: string
  note?: string
  items: { keys: string[]; what: string }[]
}

export const SHORTCUTS: ShortcutGroup[] = [
  {
    title: 'Anywhere',
    items: [
      { keys: ['?'], what: 'Show or hide this list' },
      { keys: ['/'], what: 'Search this page, where it has a search' },
      { keys: ['D'], what: 'Switch between light and dark' },
      { keys: ['G', 'then a letter'], what: 'Go to a section (listed below)' },
    ],
  },
  {
    title: 'Lists of items',
    note: 'On pages with a list beside the content, such as the cheat sheet, the explorers’ Learn tabs and Blueprints.',
    items: [
      { keys: ['['], what: 'Previous item' },
      { keys: [']'], what: 'Next item' },
    ],
  },
  {
    title: 'Simulator canvas',
    note: 'Click the canvas or a component first, so the keys reach the simulator.',
    items: [
      { keys: ['Tab'], what: 'Move between components' },
      { keys: ['Enter'], what: 'Select the focused component' },
      { keys: ['Arrow keys'], what: 'Move the focused component (Shift moves further)' },
      { keys: ['Ctrl', 'Z'], what: 'Undo (⌘ Z on a Mac)' },
      { keys: ['Ctrl', 'Shift', 'Z'], what: 'Redo (also Ctrl Y)' },
      { keys: ['Ctrl', 'D'], what: 'Duplicate the selected component' },
      { keys: ['A'], what: 'Add a component' },
      { keys: ['Delete'], what: 'Remove the selected component or connection' },
      { keys: ['C'], what: 'Connect the selected component to a service it calls' },
      { keys: ['Esc'], what: 'Stop connecting, or clear the selection' },
      { keys: ['F'], what: 'Fit the design to the canvas' },
      { keys: ['+', '−', '0'], what: 'Zoom in, zoom out, back to 100%' },
      { keys: ['G'], what: 'Snap to grid on or off' },
      { keys: ['L'], what: 'Open or close Layers' },
      { keys: ['R'], what: 'Send the request' },
    ],
  },
]
