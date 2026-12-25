import { ISSUES_URL } from '../config/site'

/** A new GitHub issue with the page already filled in. Nothing is sent until the reader submits it there. */
export function reportUrl(title: string, path: string): string {
  const body = `Page: https://www.pyclan.org${path}\n\nWhat is wrong:\n\n\nWhat it should say (a link to the official documentation helps):\n`
  return `${ISSUES_URL}/new?${new URLSearchParams({ title: `Mistake on: ${title}`, body })}`
}
