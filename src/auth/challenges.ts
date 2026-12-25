import type { DocLink } from '../explorer/types'
import { AUTH_DOCS as D, methodById } from './methods'
import type { Flow, Settings } from './methods'

interface Check {
  label: string
  hint: string
  test: (f: Flow, s: Settings) => boolean
}

export interface AuthCase {
  kind: 'case'
  id: string
  group: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  title: string
  brief: string
  method: string
  start: Settings
  /** The attack or situation the check runs; fixed by the case. */
  fixed: string[]
  checks: Check[]
  learn: DocLink[]
}

export interface AuthQuestion {
  kind: 'question'
  id: string
  group: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  title: string
  question: string
  options: string[]
  answer: number
  explain: string
  learn: DocLink[]
}

export type AuthChallenge = AuthCase | AuthQuestion

const safe = (f: Flow) => f.outcome !== 'breached'
const noWarnings = (f: Flow) => f.warnings.length === 0

/** Runs a case's method with its settings, overriding fields. */
export const runCase = (c: AuthCase, s: Settings): Flow => methodById(c.method).run(s)

export const AUTH_CHALLENGES: AuthChallenge[] = [
  {
    kind: 'case',
    id: 'basic-tls',
    group: 'Choosing a method',
    level: 'Beginner',
    title: 'The admin script leaks its password',
    brief: 'A nightly script calls an internal admin API with Basic authentication over plain HTTP. Keep Basic, but make sure nobody on the network can read the password.',
    method: 'basic',
    start: { tls: 'off', password: 'right' },
    fixed: ['password'],
    checks: [
      { label: 'Nobody on the network can read the password', hint: 'Basic is only safe inside TLS.', test: safe },
      { label: 'The script still gets in', hint: 'Keep the right password.', test: (f) => f.outcome === 'allowed' },
    ],
    learn: [D.basic],
  },
  {
    kind: 'case',
    id: 'apikey-url',
    group: 'Choosing a method',
    level: 'Beginner',
    title: 'Keys showing up in logs',
    brief: 'A partner calls the public price API with its key in the URL, and the key keeps appearing in proxy logs. Move it, and keep the partner’s calls working.',
    method: 'apikey',
    start: { where: 'query', key: 'valid', rate: 'under', data: 'public' },
    fixed: ['key', 'rate', 'data'],
    checks: [
      { label: 'The key is no longer in the URL', hint: 'Send it in a header.', test: (_f, s) => s.where === 'header' },
      { label: 'The call works with no warnings', hint: 'Run it and read any warning.', test: (f) => f.outcome === 'allowed' && noWarnings(f) },
    ],
    learn: [D.rest],
  },
  {
    kind: 'case',
    id: 'session-xss',
    group: 'Sessions and browsers',
    level: 'Beginner',
    title: 'A script stole the session',
    brief: 'An XSS bug let a script read document.cookie and send the session ID away. While the bug is being fixed, make sure scripts cannot read the session cookie.',
    method: 'session',
    start: { httpOnly: 'off', secure: 'on', sameSite: 'Lax', csrfToken: 'on', rotate: 'on', attack: 'xss' },
    fixed: ['attack'],
    checks: [
      { label: 'The script cannot steal the session', hint: 'One cookie attribute hides cookies from JavaScript.', test: safe },
      { label: 'Asha stays logged in', hint: 'Do not break the login.', test: (f) => f.outcome === 'allowed' },
    ],
    learn: [D.session],
  },
  {
    kind: 'case',
    id: 'session-csrf',
    group: 'Sessions and browsers',
    level: 'Intermediate',
    title: 'A forged form moved money',
    brief: 'The session cookie is set with SameSite=None and the transfer form has no CSRF token, so a page on another site made Asha’s browser post a transfer. Stop it, using both defences OWASP recommends.',
    method: 'session',
    start: { httpOnly: 'on', secure: 'on', sameSite: 'None', csrfToken: 'off', rotate: 'on', attack: 'csrf' },
    fixed: ['attack'],
    checks: [
      { label: 'The forged request fails', hint: 'Browsers keep Lax and Strict cookies off cross-site POSTs.', test: safe },
      { label: 'SameSite is Strict or Lax', hint: 'OWASP: set SameSite=Strict (preferred) or Lax explicitly.', test: (_f, s) => s.sameSite !== 'None' },
      { label: 'Forms carry a CSRF token too', hint: 'SameSite is defence in depth, not a replacement.', test: (_f, s) => s.csrfToken === 'on' },
    ],
    learn: [D.session],
  },
  {
    kind: 'case',
    id: 'session-fixation',
    group: 'Sessions and browsers',
    level: 'Intermediate',
    title: 'The attacker chose the session ID',
    brief: 'The login keeps whatever session ID the browser had before. An attacker planted one and waited. Fix the login.',
    method: 'session',
    start: { httpOnly: 'on', secure: 'on', sameSite: 'Lax', csrfToken: 'on', rotate: 'off', attack: 'fixation' },
    fixed: ['attack'],
    checks: [{ label: 'The planted ID is useless after login', hint: 'Renew the session ID at every privilege change, including login.', test: (f) => f.outcome === 'allowed' }],
    learn: [D.session],
  },
  {
    kind: 'case',
    id: 'jwt-none',
    group: 'Tokens',
    level: 'Intermediate',
    title: 'An unsigned token got in',
    brief: 'Someone changed a token’s header to "alg":"none", removed the signature, and the API accepted it. Make the API reject it while valid tokens keep working.',
    method: 'jwt',
    start: { token: 'none', algs: 'any', aud: 'on', exp: 'on' },
    fixed: ['token'],
    checks: [{ label: 'The unsigned token is rejected', hint: 'Do not let the token choose its own algorithm.', test: (f) => f.outcome === 'denied' }],
    learn: [D.jwtBcp],
  },
  {
    kind: 'case',
    id: 'jwt-aud',
    group: 'Tokens',
    level: 'Intermediate',
    title: 'A token for billing opened orders',
    brief: 'One login server issues tokens for several APIs. A token meant for the billing API was accepted by the orders API. Fix the orders API’s validation.',
    method: 'jwt',
    start: { token: 'otherAud', algs: 'RS256', aud: 'off', exp: 'on' },
    fixed: ['token'],
    checks: [
      { label: 'Tokens for other APIs are rejected', hint: 'Which claim says who the token is for?', test: (f) => f.outcome === 'denied' },
      { label: 'Every check stays on', hint: 'Keep RS256 only, and keep the expiry check.', test: (_f, s) => s.algs === 'RS256' && s.exp === 'on' && s.aud === 'on' },
    ],
    learn: [D.jwtBcp, D.jwt],
  },
  {
    kind: 'case',
    id: 'oauth-pkce',
    group: 'OAuth and login',
    level: 'Intermediate',
    title: 'A malicious app redeemed the code',
    brief: 'The mobile app uses the authorization code flow without PKCE. Another app on the phone intercepted the code and swapped it for Asha’s token. Close the hole.',
    method: 'oauth',
    start: { pkce: 'off', scope: 'read', call: 'read', token: 'fresh', attack: 'steal' },
    fixed: ['attack', 'call', 'token'],
    checks: [
      { label: 'The stolen code is worthless', hint: 'Public clients must use one extension of the code flow.', test: safe },
      { label: 'Asha’s app still gets its data', hint: 'Keep the scopes the call needs.', test: (f) => f.outcome === 'allowed' },
    ],
    learn: [D.pkce, D.oauthBcp],
  },
  {
    kind: 'case',
    id: 'oauth-scope',
    group: 'OAuth and login',
    level: 'Beginner',
    title: 'Least scope for a reporting app',
    brief: 'A reporting app only reads orders, but asks for read and write. Ask for exactly what it needs, and keep its call working.',
    method: 'oauth',
    start: { pkce: 'on', scope: 'readwrite', call: 'read', token: 'fresh', attack: 'none' },
    fixed: ['call', 'attack'],
    checks: [
      { label: 'Only orders:read is requested', hint: 'Drop the write scope.', test: (_f, s) => s.scope === 'read' },
      { label: 'The call works with no warnings', hint: 'Keep PKCE on.', test: (f) => f.outcome === 'allowed' && noWarnings(f) },
    ],
    learn: [D.oauthBcp, D.bearer],
  },
  {
    kind: 'case',
    id: 'oidc-aud',
    group: 'OAuth and login',
    level: 'Advanced',
    title: 'Logged in with another app’s token',
    brief: 'The shop accepted an ID token that the identity provider had issued to a different app. Make the shop validate ID tokens properly, and keep replay protection on.',
    method: 'oidc',
    start: { idToken: 'otherApp', aud: 'off', nonce: 'off' },
    fixed: ['idToken'],
    checks: [
      { label: 'The other app’s token is rejected', hint: 'The token’s aud must include your client_id.', test: (f) => f.outcome === 'denied' },
      { label: 'Nonce is used too', hint: 'Send a nonce and check it comes back.', test: (_f, s) => s.nonce === 'on' },
    ],
    learn: [D.oidc],
  },
  {
    kind: 'case',
    id: 'mtls-bound',
    group: 'Service to service',
    level: 'Advanced',
    title: 'Make a stolen token useless',
    brief: 'A partner’s access token leaked from a log file. The partner already calls you over mutual TLS. Change the tokens so a leaked one cannot be used from anyone else’s machine.',
    method: 'mtls',
    start: { cert: 'valid', bound: 'plain', attack: 'stolen' },
    fixed: ['attack'],
    checks: [
      { label: 'The stolen token is rejected', hint: 'Bind tokens to the client certificate.', test: safe },
      { label: 'The partner is still served', hint: 'Keep their trusted certificate.', test: (f) => f.outcome === 'allowed' },
    ],
    learn: [D.mtls],
  },
  {
    kind: 'case',
    id: 'passkey-phish',
    group: 'Choosing a method',
    level: 'Beginner',
    title: 'Phishing-proof sign-in',
    brief: 'Customers keep typing passwords into a look-alike site. Choose the sign-in method that gives the look-alike site nothing.',
    method: 'passkey',
    start: { method: 'password', site: 'phish' },
    fixed: ['site'],
    checks: [{ label: 'The look-alike site gets nothing it can use', hint: 'One method is bound to the real site.', test: safe }],
    learn: [D.webauthn],
  },
  {
    kind: 'case',
    id: 'saml-leaver',
    group: 'OAuth and login',
    level: 'Intermediate',
    title: 'He left, and still reads invoices',
    brief: 'The travel tool uses the company sign-in. A colleague left yesterday, and his laptop at home still shows invoices. Make sure that leaving the company closes the tool too.',
    method: 'saml',
    start: { person: 'left', scim: 'off', response: 'ok', signature: 'on', aud: 'on', once: 'on' },
    fixed: ['person', 'response'],
    checks: [
      { label: 'The old session opens nothing', hint: 'SAML is asked only at the next sign-in. Something else has to close the account.', test: safe },
      { label: 'Every statement is still checked in full', hint: 'Keep signature, audience, and time and single use.', test: (f) => noWarnings(f) },
    ],
    learn: [...methodById('saml').docs],
  },
  {
    kind: 'case',
    id: 'saml-audience',
    group: 'OAuth and login',
    level: 'Advanced',
    title: 'A statement meant for the wiki',
    brief: 'Somebody who may only use the wiki took the statement made for it and sent it to the travel tool, and got in. Make the tool refuse it.',
    method: 'saml',
    start: { person: 'works', scim: 'on', response: 'otherApp', signature: 'on', aud: 'off', once: 'on' },
    fixed: ['person', 'response'],
    checks: [
      { label: 'A statement for another tool is refused', hint: 'The statement says for whom it was made.', test: safe },
      { label: 'No other check was switched off', hint: 'Signature, time and single use stay on.', test: noWarnings },
    ],
    learn: [...methodById('saml').docs],
  },
  {
    kind: 'case',
    id: 'cors-echo',
    group: 'Sessions and browsers',
    level: 'Intermediate',
    title: 'The API that says yes to every page',
    brief: 'To get rid of CORS errors, a developer made the API send back whichever origin asks, with cookies. Now a quiz page reads the orders of signed-in customers. Close the hole. Your own page needs its cookies.',
    method: 'cors',
    start: { page: 'strange', call: 'get', cookies: 'on', allow: 'echo' },
    fixed: ['page', 'call', 'cookies'],
    checks: [
      { label: 'The strange page reads nothing', hint: 'Which origins should the API name?', test: safe },
      { label: 'Your own page still works, with cookies', hint: 'With * or without the header, your page would be refused as well.', test: (_f, s) => methodById('cors').run({ ...s, page: 'shop' }).outcome === 'allowed' },
      { label: 'No warnings are left', hint: 'Compare with a fixed list.', test: noWarnings },
    ],
    learn: [...methodById('cors').docs],
  },
  {
    kind: 'question',
    id: 'q-401-403',
    group: 'Tokens',
    level: 'Beginner',
    title: '401 or 403?',
    question: 'A valid, unexpired bearer token lacks the scope a call needs. What should the API answer?',
    options: ['400 with invalid_request', '401 with invalid_token', '403 with insufficient_scope', '200 with an empty list'],
    answer: 2,
    explain: 'RFC 6750: insufficient_scope means the token is fine but lacks privileges, and goes with 403. invalid_token (expired, revoked or malformed) goes with 401.',
    learn: [D.bearer],
  },
  {
    kind: 'question',
    id: 'q-implicit',
    group: 'OAuth and login',
    level: 'Intermediate',
    title: 'Which grant for a single-page app?',
    question: 'You are building a browser single-page app that calls your API on the user’s behalf. Which OAuth flow does current best practice point to?',
    options: ['The implicit grant', 'The resource owner password grant', 'The authorization code grant with PKCE', 'Client credentials with the secret in the JavaScript'],
    answer: 2,
    explain: 'RFC 9700: clients should not use the implicit grant, the password grant must not be used, and public clients must use PKCE. A browser cannot keep a client secret.',
    learn: [D.oauthBcp],
  },
  {
    kind: 'question',
    id: 'q-jwt-secret',
    group: 'Tokens',
    level: 'Beginner',
    title: 'Is a JWT secret?',
    question: 'You sign a JWT with RS256. Who can read the claims inside it?',
    options: ['Only the issuer', 'Only holders of the private key', 'Anyone who has the token', 'Nobody: the claims are encrypted'],
    answer: 2,
    explain: 'A signed JWT (JWS) proves who issued it and that it was not changed, but the payload is only Base64url-encoded. Do not put secrets in it.',
    learn: [D.jwt],
  },
  {
    kind: 'question',
    id: 'q-api-key',
    group: 'Choosing a method',
    level: 'Beginner',
    title: 'What does an API key prove?',
    question: 'An API receives a valid API key. What does it know?',
    options: ['Which person is calling', 'Which application or account the key was issued to', 'That the request came over TLS', 'That the caller passed MFA'],
    answer: 1,
    explain: 'A key identifies the client app or account it was issued to, not the person using it. OWASP warns against relying on keys alone for sensitive resources.',
    learn: [D.rest],
  },
]
