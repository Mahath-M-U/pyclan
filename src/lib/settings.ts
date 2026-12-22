type Field = { key: string; label: string; options: [string, string][] }

/** The chosen options that differ from the usual ones, in the words the simulator's form uses. */
export function changedSettings(fields: Field[], settings: object, usual: object): string[] {
  const now = settings as Record<string, unknown>
  const before = usual as Record<string, unknown>
  const changed = fields
    .filter((f) => now[f.key] !== before[f.key])
    .map((f) => `${f.label}: ${f.options.find(([v]) => v === String(now[f.key]))?.[1] ?? String(now[f.key])}`)
  return changed.length ? changed : ['The usual settings, with nothing blocked']
}
