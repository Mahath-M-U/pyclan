import type { ActorId, AuthMethod, Flow, Message } from './methods'

/**
 * Two rules people meet as soon as a company has several tools and several
 * addresses: one sign-in for all tools (SAML, with SCIM for the accounts), and
 * which pages may read an API's answers (CORS). The learning path has a full
 * lesson for each, so here they are only in the explorer.
 */

const SAML = { label: 'OWASP SAML Security Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/SAML_Security_Cheat_Sheet.html' }
const SAML_FLOW = { label: 'Microsoft Entra: single sign-on SAML protocol', url: 'https://learn.microsoft.com/en-us/entra/identity-platform/single-sign-on-saml-protocol' }
const SCIM = { label: 'RFC 7644: System for Cross-domain Identity Management', url: 'https://datatracker.ietf.org/doc/html/rfc7644' }
const CORS = { label: 'MDN: Cross-Origin Resource Sharing (CORS)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS' }
const FETCH = { label: 'Fetch Standard: the CORS protocol', url: 'https://fetch.spec.whatwg.org/#http-cors-protocol' }

export const saml: AuthMethod = {
  id: 'saml',
  name: 'Company sign-in (SAML and SCIM)',
  kind: 'Authentication',
  summary: 'Staff sign in once at the company’s identity provider, which sends each tool a signed XML statement. SAML only answers who is signing in now. SCIM is the second half: it creates the accounts and closes them when somebody leaves.',
  useFor: ['One sign-in for staff across business tools, many of which speak SAML only', 'Closing the accounts of a leaver in every tool at once, with SCIM'],
  avoidFor: ['New apps that can use OpenID Connect, which does the same with less to get wrong', 'Phone apps and calls between services'],
  watchFor: [
    'Check the signature, the audience, the time, and that the statement answers your own request and was not used before. Use a well-known library for it.',
    'A sign-in that is locked does not end a session that is running. Find out what each tool does when SCIM deactivates the account.',
    'Match people by an id that never changes, not by their mail address.',
  ],
  docs: [SAML, SAML_FLOW, SCIM],
  lesson: '/learning-path/cloud-signin/cloud-company-signon',
  fields: [
    { key: 'person', label: 'The person', options: [['works', 'Works here'], ['left', 'Left yesterday, browser still signed in']] },
    { key: 'scim', label: 'Accounts kept in step (SCIM)', options: [['on', 'Yes'], ['off', 'No, only SAML']] },
    { key: 'response', label: 'Statement the tool receives', options: [['ok', 'Fresh, for this tool'], ['otherApp', 'Made for another tool'], ['replay', 'An old one, sent again'], ['changed', 'The name was changed on the way']] },
    { key: 'signature', label: 'Tool checks the signature', options: [['on', 'Yes'], ['off', 'No']] },
    { key: 'aud', label: 'Tool checks the audience', options: [['on', 'Yes'], ['off', 'No']] },
    { key: 'once', label: 'Tool checks time and single use', options: [['on', 'Yes'], ['off', 'No']] },
  ],
  defaults: { person: 'works', scim: 'on', response: 'ok', signature: 'on', aud: 'on', once: 'on' },
  run: (s) => {
    const actors: ActorId[] = ['user', 'browser', 'app', 'idp']
    const messages: Message[] = []
    const warnings: string[] = []
    if (s.signature === 'off') warnings.push('Without the signature check, anyone can write a statement and sign in as anybody.')
    if (s.aud === 'off') warnings.push('Without the audience check, a statement made for another tool would be accepted.')
    if (s.once === 'off') warnings.push('Without the time and single-use check, a copied statement can be sent again.')

    if (s.person === 'left') {
      if (s.scim === 'on') {
        messages.push({ from: 'idp', to: 'app', label: 'PATCH /scim/v2/Users/2819c223', detail: 'active: false', status: 'ok', why: 'HR ended the contract, so the identity provider deactivates the account in every tool.', doc: SCIM })
        messages.push({ from: 'app', to: 'idp', label: '204 No Content', status: 'ok' })
      }
      messages.push({ from: 'browser', to: 'app', label: 'GET /invoices', detail: 'with yesterday’s session cookie', status: s.scim === 'on' ? 'ok' : 'attack' })
      if (s.scim === 'on') {
        messages.push({ from: 'app', to: 'browser', label: '401 Unauthorized', detail: 'account is deactivated', status: 'fail', why: 'This tool looks at the account on every request, so the old session is worth nothing.' })
        return { actors: ['browser', 'app', 'idp'], messages, outcome: 'denied', summary: 'Refused: the account was closed the moment the person left.', warnings }
      }
      messages.push({ from: 'app', to: 'browser', label: '200 OK', detail: '[invoices]', status: 'attack', why: 'SAML is only asked at the next sign-in. Until then the tool does not hear that somebody has left.', doc: SAML_FLOW })
      return { actors: ['browser', 'app', 'idp'], messages, outcome: 'breached', summary: 'Breached: a person who has left still reads invoices with an old session.', warnings }
    }

    if (s.scim === 'off') warnings.push('No SCIM: when this person leaves, nobody closes the account in the tool.')
    messages.push(
      { from: 'browser', to: 'app', label: 'GET /invoices', detail: 'no session yet', status: 'ok' },
      { from: 'app', to: 'browser', label: '302 to the identity provider', detail: 'SAMLRequest, ID="_a81f"', status: 'ok', why: 'The tool does not ask for a password. It sends the browser to the company’s sign-in, with a request that has a number.', doc: SAML_FLOW },
      { from: 'user', to: 'idp', label: 'Signs in at the identity provider', status: 'ok' },
      { from: 'idp', to: 'browser', label: 'Page with the signed statement', detail: 'SAMLResponse in a form that sends itself', status: 'ok' },
      { from: 'browser', to: 'app', label: 'POST /saml/acs', detail: s.response === 'ok' ? 'SAMLResponse' : s.response === 'otherApp' ? 'SAMLResponse with another audience' : s.response === 'replay' ? 'SAMLResponse from last week' : 'SAMLResponse with another name in it', status: s.response === 'ok' ? 'ok' : 'attack' },
    )
    const refuse = (why: string): Flow => {
      messages.push({ from: 'app', to: 'browser', label: 'Login refused', status: 'fail', why, doc: SAML })
      return { actors, messages, outcome: 'denied', summary: 'Refused: the statement did not pass the checks.', warnings }
    }
    const letIn = (why: string): Flow => {
      messages.push({ from: 'app', to: 'browser', label: 'Logged in as the name in the statement', status: 'attack', why, doc: SAML })
      return { actors, messages, outcome: 'breached', summary: 'Breached: the tool accepted a statement it should have refused.', warnings }
    }
    if (s.response === 'changed') return s.signature === 'on' ? refuse('The signature covers the name. One changed letter, and it no longer fits.') : letIn('Nobody compared the signature, so the changed name counts.')
    if (s.response === 'otherApp') return s.aud === 'on' ? refuse('The statement names another tool as its audience.') : letIn('A statement made for another tool opens this one, for anybody who may use the other.')
    if (s.response === 'replay') return s.once === 'on' ? refuse('The time has passed, and it does not answer the request _a81f.') : letIn('An old statement works again, because nobody looked at its time or its number.')
    messages.push({ from: 'app', to: 'browser', label: 'Logged in: sets a session cookie', status: 'ok' })
    return { actors, messages, outcome: 'allowed', summary: 'Allowed: the statement is signed, fresh and made for this tool.', warnings }
  },
}

export const cors: AuthMethod = {
  id: 'cors',
  name: 'CORS for browser apps',
  kind: 'Browser rule',
  summary: 'A page may read answers only from its own origin: scheme, host and port together. With CORS headers an API lets pages from other origins read its answers too. The browser enforces it, so it protects people and not the API.',
  useFor: ['A web app on one address that calls an API on another', 'Uploads from a page straight into a storage bucket'],
  avoidFor: ['Protecting an API: a program outside a browser does not care, so you still need sign-in', 'Pages and APIs that can share one origin, which need no CORS at all'],
  watchFor: [
    'Compare the origin with a fixed list. Never send back whatever origin asks when cookies are allowed.',
    'The browser refuses * as soon as cookies go along.',
    'Let OPTIONS through without a token: the browser never sends one with its question.',
    'Send Vary: Origin, so that a cache does not give one page the header made for another.',
  ],
  docs: [CORS, FETCH],
  lesson: '/learning-path/cloud-signin/cloud-cors',
  fields: [
    { key: 'page', label: 'The page that calls', options: [['shop', 'https://shop.example (yours)'], ['strange', 'https://quiz.example (a stranger’s)']] },
    { key: 'call', label: 'The call', options: [['json', 'POST with JSON'], ['get', 'A plain GET']] },
    { key: 'cookies', label: 'Cookies go along', options: [['on', 'Yes'], ['off', 'No']] },
    { key: 'allow', label: 'Origins the API allows', options: [['list', 'Only those on its list'], ['star', 'All (*)'], ['echo', 'Whichever one asks'], ['none', 'No CORS header']] },
  ],
  defaults: { page: 'shop', call: 'json', cookies: 'on', allow: 'list' },
  run: (s) => {
    const strange = s.page === 'strange'
    const origin = strange ? 'https://quiz.example' : 'https://shop.example'
    const cookies = s.cookies === 'on'
    const header = s.allow === 'star' ? '*' : s.allow === 'echo' || (s.allow === 'list' && !strange) ? origin : undefined
    const passes = header !== undefined && (header === origin || !cookies)
    const shown = header ? `Access-Control-Allow-Origin: ${header}` : 'no Access-Control-Allow-Origin'
    const refusal = header ? 'With cookies the browser wants the exact origin. * is not enough.' : strange ? 'This origin is not on the list, so the page gets nothing.' : 'The answer does not name this page’s origin.'
    const actors: ActorId[] = ['browser', 'api']
    const messages: Message[] = []
    const warnings: string[] = []
    if (s.allow === 'echo') warnings.push('Every origin is let in, because the API repeats whichever one asks. Compare with a fixed list.')

    if (s.call === 'json') {
      messages.push({ from: 'browser', to: 'api', label: 'OPTIONS /orders', detail: `Origin: ${origin}`, status: 'ok', why: 'A simple form could not send JSON, so the browser asks first. This question is called a preflight.', doc: CORS })
      messages.push({ from: 'api', to: 'browser', label: '204 No Content', detail: shown, status: passes ? 'ok' : 'warn' })
      if (!passes) {
        messages.push({ from: 'browser', to: 'browser', label: 'Blocks the call', detail: 'blocked by CORS policy', status: 'fail', why: `${refusal} The real request is never sent.`, doc: FETCH })
        return { actors, messages, outcome: 'denied', summary: 'Refused by the browser: the POST was never sent.', warnings }
      }
    }
    const verb = s.call === 'json' ? 'POST' : 'GET'
    messages.push({ from: 'browser', to: 'api', label: `${verb} /orders`, detail: `Origin: ${origin}${cookies ? ', with Asha’s cookie' : ''}`, status: strange && cookies ? 'attack' : 'ok', ...(strange && cookies && { why: 'Asha has the strange page open while she is signed in to the shop. The shop’s cookie is set with SameSite=None, so it goes along.' }) })
    messages.push({ from: 'api', to: 'browser', label: s.call === 'json' ? '201 Created' : '200 OK', detail: shown, status: passes ? (strange && cookies ? 'attack' : 'ok') : 'warn' })
    if (!passes) {
      messages.push({ from: 'browser', to: 'browser', label: 'Hides the answer from the page', detail: 'blocked by CORS policy', status: 'fail', why: `${refusal} The API has done its work all the same: a plain GET is sent without asking.`, doc: FETCH })
      return { actors, messages, outcome: 'denied', summary: 'Refused by the browser: the API answered, and the page may not read it.', warnings }
    }
    if (strange && cookies) return { actors, messages, outcome: 'breached', summary: 'Breached: a stranger’s page acts and reads in Asha’s name.', warnings }
    return { actors, messages, outcome: 'allowed', summary: strange ? 'Allowed: another page reads the answer, without cookies. That is fine for public data only.' : 'Allowed: the API names this page’s origin, so the page may read the answer.', warnings }
  },
}
