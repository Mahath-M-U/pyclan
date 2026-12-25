import { ExternalLink } from 'lucide-react'
import { LICENCE_TERMS, OFFICIAL_CHECK, officialInstall } from '../data/official'
import type { OfficialItem } from '../data/official'
import { Credits } from './Credits'
import type { CreditLink } from './Credits'
import { SkillInstall } from './SkillInstall'

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Outside links open in a new tab, as everywhere on these pages. */
function Out({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  )
}

/** A skill or agent from its publisher's own repository: what it does, its security check, how to add it, and credit to who made it. */
export function OfficialView({ item: o, intro }: { item: OfficialItem; /** The page heading does not say what it does yet. */ intro: boolean }) {
  const links: CreditLink[] = [
    { icon: 'github', label: `${o.repo} on GitHub`, href: `https://github.com/${o.repo}` },
    ...o.docs.map(([label, href]) => ({ icon: 'docs' as const, label: `Docs: ${label}`, href })),
    { icon: 'licence', label: 'Licence text', href: o.licenceUrl },
    ...(o.catalogueUrl.includes('github.com') ? [] : [{ icon: 'more' as const, label: `All ${o.publisher} skills`, href: o.catalogueUrl }]),
  ]
  return (
    <article key={o.id} className="gcp-pattern skill-card skill-detail official-item">
      <div className="item-head">
        <div>
          <p className="sim-inspect-cat">Official, from {o.publisher}</p>
          <h2 className="skill-title">{o.title}</h2>
        </div>
        <a className="button button-outline" href={o.sourceUrl} target="_blank" rel="noreferrer">
          <ExternalLink aria-hidden="true" />
          Read it on GitHub
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      </div>
      <div className="skill-info">
        {intro && <p className="skill-area-summary">{o.summary}</p>}
        <dl className="skill-facts official-facts">
          <div>
            <dt>Use it when</dt>
            <dd>{o.when}</dd>
          </div>
          {o.kind === 'agent' && (
            <div>
              <dt>Tools it may use</dt>
              <dd>{o.tools ?? 'All the tools your main agent has, because its file sets no limit. To make it read-only, add “tools: Read, Grep, Glob” to its first lines.'}</dd>
            </div>
          )}
          <div>
            <dt>Security check</dt>
            <dd>
              Rated safe by <a href={OFFICIAL_CHECK.url} target="_blank" rel="noreferrer">{OFFICIAL_CHECK.tool}</a>: risk {o.score} of 100, where 20 or less is safe. {o.finding ? `What it pointed at: ${o.finding}` : 'It found nothing to report.'}
            </dd>
          </div>
          {o.signed && (
            <div>
              <dt>Signature</dt>
              <dd>Signed by {o.publisher}. We checked that the files are the ones it signed.</dd>
            </div>
          )}
          {o.kind === 'agent' && (
            <div>
              <dt>Reference</dt>
              <dd>
                <a href="/agentic/learn/what-is-an-agent">What an agent is</a>
              </dd>
            </div>
          )}
          {o.note && (
            <div>
              <dt>Good to know</dt>
              <dd>{o.note}</dd>
            </div>
          )}
        </dl>
      </div>
      <div>
        <SkillInstall item={officialInstall(o)} guide={o.guide} />
        <p className="official-after">
          You get the version we checked on {DATE.format(new Date(OFFICIAL_CHECK.checked))}. {o.publisher}’s guide installs the newest one, which we have not checked. A scan cannot prove that something is safe, so read the files first.
        </p>
      </div>
      <Credits links={links}>
        <p>
          Made by <Out href={`https://github.com/${o.repo.split('/')[0]}`}>{o.publisher}</Out>
          {o.author && <>, written by {o.author}</>}.{o.copyright && ` ${o.copyright}.`}
          {o.basedOn && (
            <>
              {' '}
              Its reference material is based on the <Out href={o.basedOn.url}>{o.basedOn.name}</Out> ({o.basedOn.licence}).
            </>
          )}
        </p>
        <p>
          {o.licence} licence. {LICENCE_TERMS[o.licence]}
        </p>
        <p>PyClan only links to it. {o.publisher} does not sponsor or endorse PyClan.</p>
      </Credits>
    </article>
  )
}
