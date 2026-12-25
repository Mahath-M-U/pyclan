import type { DocLink } from '../explorer/types'
import { cors, saml } from './methodsWeb'

/**
 * Authentication and authorization methods, each with a small simulation:
 * the messages that cross the wire for one request, and what an attacker
 * can or cannot do with each setting. Rules follow the RFCs and OWASP
 * cheat sheets linked from every step.
 */

export const AUTH_DOCS = {
  basic: { label: 'RFC 7617: the Basic HTTP authentication scheme', url: 'https://datatracker.ietf.org/doc/html/rfc7617' },
  bearer: { label: 'RFC 6750: Bearer token usage', url: 'https://datatracker.ietf.org/doc/html/rfc6750' },
  oauth: { label: 'RFC 6749: The OAuth 2.0 Authorization Framework', url: 'https://datatracker.ietf.org/doc/html/rfc6749' },
  oauthBcp: { label: 'RFC 9700: Best Current Practice for OAuth 2.0 Security', url: 'https://datatracker.ietf.org/doc/html/rfc9700' },
  pkce: { label: 'RFC 7636: Proof Key for Code Exchange (PKCE)', url: 'https://datatracker.ietf.org/doc/html/rfc7636' },
  jwt: { label: 'RFC 7519: JSON Web Token (JWT)', url: 'https://datatracker.ietf.org/doc/html/rfc7519' },
  jwtBcp: { label: 'RFC 8725: JSON Web Token Best Current Practices', url: 'https://datatracker.ietf.org/doc/html/rfc8725' },
  oidc: { label: 'OpenID Connect Core 1.0', url: 'https://openid.net/specs/openid-connect-core-1_0.html' },
  mtls: { label: 'RFC 8705: OAuth 2.0 mutual-TLS and certificate-bound tokens', url: 'https://datatracker.ietf.org/doc/html/rfc8705' },
  session: { label: 'OWASP Session Management Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html' },
  rest: { label: 'OWASP REST Security Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html' },
  webauthn: { label: 'W3C Web Authentication Level 3', url: 'https://www.w3.org/TR/webauthn-3/' },
} satisfies Record<string, DocLink>

export type ActorId = 'user' | 'browser' | 'attacker' | 'client' | 'app' | 'idp' | 'api'

export const ACTOR_LABEL: Record<ActorId, string> = {
  user: 'Person',
  browser: 'Browser',
  attacker: 'Attacker',
  client: 'Client app',
  app: 'Web app',
  idp: 'Authorization server',
  api: 'API',
}

export interface Message {
  from: ActorId
  to: ActorId
  label: string
  detail?: string
  status: 'ok' | 'fail' | 'warn' | 'attack'
  why?: string
  doc?: DocLink
}

export interface Flow {
  actors: ActorId[]
  messages: Message[]
  /** allowed: the right person got in; denied: the request was refused; breached: an attacker got in. */
  outcome: 'allowed' | 'denied' | 'breached'
  summary: string
  /** Problems with the design even when the request worked. */
  warnings: string[]
}

export type Settings = Record<string, string>

export interface Field {
  key: string
  label: string
  options: [string, string][]
}

export interface AuthMethod {
  id: string
  name: string
  kind: 'Authentication' | 'Authorisation' | 'Both' | 'Browser rule'
  summary: string
  useFor: string[]
  avoidFor: string[]
  watchFor: string[]
  docs: DocLink[]
  /** A lesson in the learning path that was written for it. The others get a lesson made from this file. */
  lesson?: string
  fields: Field[]
  defaults: Settings
  run: (s: Settings) => Flow
}

const D = AUTH_DOCS

// ---------------------------------------------------------------- Basic

const basic: AuthMethod = {
  id: 'basic',
  name: 'HTTP Basic authentication',
  kind: 'Authentication',
  summary: 'The client sends a user name and password, joined by a colon and Base64-encoded, in the Authorization header of every request.',
  useFor: ['Internal tools and scripts behind HTTPS', 'Quick protection of a staging site'],
  avoidFor: ['Public user logins: no logout, no lockout, and the password goes with every request', 'Anything without TLS'],
  watchFor: ['Base64 is an encoding, not encryption: anyone who sees the header can decode the password.', 'The server answers 401 with WWW-Authenticate: Basic realm="…" when credentials are missing or wrong.'],
  docs: [D.basic],
  fields: [
    { key: 'tls', label: 'Transport', options: [['on', 'HTTPS (TLS)'], ['off', 'Plain HTTP']] },
    { key: 'password', label: 'Password sent', options: [['right', 'The right one'], ['wrong', 'A wrong one']] },
  ],
  defaults: { tls: 'on', password: 'right' },
  run: (s) => {
    const messages: Message[] = [
      { from: 'client', to: 'api', label: 'GET /orders', detail: 'no Authorization header', status: 'ok' },
      { from: 'api', to: 'client', label: '401 Unauthorized', detail: 'WWW-Authenticate: Basic realm="shop"', status: 'warn', why: 'The server challenges the client. The realm names the protection space and is required.', doc: D.basic },
      { from: 'client', to: 'api', label: 'GET /orders', detail: 'Authorization: Basic YXNoYTpzM2NyZXQ=  (asha:s3cret)', status: 'ok', why: 'The user-id, a colon and the password, Base64-encoded.', doc: D.basic },
    ]
    const warnings: string[] = []
    if (s.tls === 'off') {
      messages.push({ from: 'attacker', to: 'attacker', label: 'Reads the header on the network and decodes asha:s3cret', status: 'attack', why: 'Without TLS the credentials cross the network as cleartext. RFC 7617 says Basic is not secure without an external protection such as TLS.', doc: D.basic })
    }
    if (s.password === 'wrong') {
      messages.push({ from: 'api', to: 'client', label: '401 Unauthorized', detail: 'WWW-Authenticate: Basic realm="shop"', status: 'fail' })
      return { actors: ['client', 'api', ...(s.tls === 'off' ? ['attacker' as const] : [])], messages, outcome: s.tls === 'off' ? 'breached' : 'denied', summary: s.tls === 'off' ? 'The wrong password was refused, but the password sent was readable on the network.' : 'Refused: the password is wrong.', warnings }
    }
    messages.push({ from: 'api', to: 'client', label: '200 OK', detail: '[orders]', status: 'ok' })
    if (s.tls === 'off') return { actors: ['client', 'api', 'attacker'], messages, outcome: 'breached', summary: 'The request worked, and an attacker on the network now has the password.', warnings }
    return { actors: ['client', 'api'], messages, outcome: 'allowed', summary: 'Allowed. Over HTTPS the header is encrypted in transit.', warnings }
  },
}

// ---------------------------------------------------------------- API key

const apikey: AuthMethod = {
  id: 'apikey',
  name: 'API keys',
  kind: 'Authentication',
  summary: 'A long random string that identifies the calling application, sent with each request. It says which app is calling, not which person.',
  useFor: ['Identifying and rate-limiting the apps that call a public API', 'Keeping an unauthenticated public API from being farmed'],
  avoidFor: ['Protecting sensitive, high-value resources on their own', 'Identifying end users'],
  watchFor: ['Send keys in a header, not the URL: URLs end up in logs and browser history.', 'Make keys revocable, and answer 429 Too Many Requests when a client exceeds its rate.'],
  docs: [D.rest],
  fields: [
    { key: 'where', label: 'Where the key goes', options: [['header', 'A request header (X-API-Key)'], ['query', 'The URL query string']] },
    { key: 'key', label: 'Key sent', options: [['valid', 'A valid key'], ['revoked', 'A revoked key'], ['missing', 'No key']] },
    { key: 'rate', label: 'Calls this minute', options: [['under', 'Under the limit'], ['over', 'Over the limit']] },
    { key: 'data', label: 'What the endpoint returns', options: [['public', 'Public product prices'], ['private', 'Customers’ personal data']] },
  ],
  defaults: { where: 'header', key: 'valid', rate: 'under', data: 'public' },
  run: (s) => {
    const warnings: string[] = []
    const send = s.key === 'missing' ? 'no key' : s.where === 'header' ? 'X-API-Key: demo_key_…' : 'GET /prices?api_key=demo_key_…'
    const messages: Message[] = [{ from: 'client', to: 'api', label: 'GET /prices', detail: send, status: s.where === 'query' && s.key !== 'missing' ? 'warn' : 'ok', why: s.where === 'query' ? 'A key in the URL is recorded in server logs, proxies and browser history.' : undefined, doc: D.rest }]
    if (s.where === 'query' && s.key !== 'missing') warnings.push('The key is in the URL, where logs and browser history keep it.')
    if (s.data === 'private') warnings.push('An API key identifies an app, not a person; OWASP warns not to rely on keys alone for sensitive resources.')
    if (s.key !== 'valid') {
      messages.push({ from: 'api', to: 'client', label: '401 Unauthorized', detail: s.key === 'missing' ? 'missing API key' : 'key revoked', status: 'fail', why: 'Require a key on every request, and revoke keys that break the usage terms.', doc: D.rest })
      return { actors: ['client', 'api'], messages, outcome: 'denied', summary: s.key === 'missing' ? 'Refused: no key.' : 'Refused: the key was revoked.', warnings }
    }
    if (s.rate === 'over') {
      messages.push({ from: 'api', to: 'client', label: '429 Too Many Requests', detail: 'Retry-After: 30', status: 'fail', why: 'Rate limiting per key protects the service from one client’s overuse.', doc: D.rest })
      return { actors: ['client', 'api'], messages, outcome: 'denied', summary: 'Refused for now: the client is over its rate limit.', warnings }
    }
    messages.push({ from: 'api', to: 'client', label: '200 OK', detail: s.data === 'private' ? '[customer records]' : '[prices]', status: s.data === 'private' ? 'warn' : 'ok' })
    return { actors: ['client', 'api'], messages, outcome: 'allowed', summary: s.data === 'private' ? 'Allowed, but personal data sits behind nothing more than an app key.' : 'Allowed: the key identifies the app and its rate limit.', warnings }
  },
}

// ---------------------------------------------------------------- Session cookie

const session: AuthMethod = {
  id: 'session',
  name: 'Session cookies',
  kind: 'Authentication',
  summary: 'After login the server stores a session and gives the browser a random session ID in a cookie, which the browser sends back automatically.',
  useFor: ['Server-rendered web apps and a web front end on the same site as its API'],
  avoidFor: ['Calls between services, and mobile apps that do not keep cookies'],
  watchFor: ['Set Secure, HttpOnly and SameSite=Strict or Lax on the session cookie.', 'Issue a new session ID at login to stop session fixation.', 'Because browsers send cookies automatically, protect state-changing requests against CSRF.'],
  docs: [D.session],
  fields: [
    { key: 'httpOnly', label: 'HttpOnly', options: [['on', 'On: scripts cannot read it'], ['off', 'Off']] },
    { key: 'secure', label: 'Secure', options: [['on', 'On: HTTPS only'], ['off', 'Off']] },
    { key: 'sameSite', label: 'SameSite', options: [['Lax', 'Lax'], ['Strict', 'Strict'], ['None', 'None']] },
    { key: 'csrfToken', label: 'CSRF token on forms', options: [['on', 'Checked'], ['off', 'Not used']] },
    { key: 'rotate', label: 'New session ID at login', options: [['on', 'Yes'], ['off', 'No: keeps the old ID']] },
    { key: 'attack', label: 'Attack to try', options: [['none', 'None'], ['xss', 'Injected script reads cookies'], ['csrf', 'Another site posts a form'], ['fixation', 'Attacker plants a session ID first']] },
  ],
  defaults: { httpOnly: 'on', secure: 'on', sameSite: 'Lax', csrfToken: 'on', rotate: 'on', attack: 'none' },
  run: (s) => {
    const cookie = `Set-Cookie: __Host-sid=…; Path=/${s.secure === 'on' ? '; Secure' : ''}${s.httpOnly === 'on' ? '; HttpOnly' : ''}; SameSite=${s.sameSite}`
    const warnings: string[] = []
    if (s.secure === 'off') warnings.push('Without Secure the cookie can travel over plain HTTP. (The __Host- prefix also requires Secure, so browsers would reject this cookie.)')
    if (s.sameSite === 'None' && s.secure === 'off') warnings.push('OWASP says never to use SameSite=None without Secure.')
    const messages: Message[] = [
      { from: 'browser', to: 'app', label: 'POST /login', detail: 'user name and password', status: 'ok' },
      { from: 'app', to: 'browser', label: '302 to /account', detail: cookie, status: 'ok', why: 'OWASP: Secure, HttpOnly and an explicit SameSite of Strict or Lax for session cookies.', doc: D.session },
    ]
    const actors: ActorId[] = ['browser', 'app']
    if (s.attack === 'xss') {
      actors.push('attacker')
      if (s.httpOnly === 'off') {
        messages.push({ from: 'attacker', to: 'browser', label: 'Injected script runs document.cookie', detail: 'sends __Host-sid to attacker.example', status: 'attack', why: 'Without HttpOnly, any script on the page can read the session ID.', doc: D.session })
        messages.push({ from: 'attacker', to: 'app', label: 'GET /account with the stolen cookie', status: 'attack' })
        messages.push({ from: 'app', to: 'attacker', label: '200 OK', detail: 'Asha’s account', status: 'attack' })
        return { actors, messages, outcome: 'breached', summary: 'Breached: a script stole the session cookie.', warnings }
      }
      messages.push({ from: 'attacker', to: 'browser', label: 'Injected script runs document.cookie', detail: 'session cookie not visible', status: 'fail', why: 'HttpOnly keeps the cookie away from scripts. The injected script can still act on the page, so fixing the XSS bug matters too.', doc: D.session })
    }
    if (s.attack === 'csrf') {
      actors.push('attacker')
      const sent = s.sameSite === 'None'
      messages.push({ from: 'attacker', to: 'browser', label: 'Page on another site auto-submits POST /transfer', status: 'attack' })
      if (!sent) {
        messages.push({ from: 'browser', to: 'app', label: 'POST /transfer', detail: `no cookie: SameSite=${s.sameSite} keeps it off cross-site POSTs`, status: 'fail', why: 'Browsers leave SameSite=Lax and Strict cookies off cross-site POST requests. OWASP still asks for CSRF tokens as the main defence.', doc: D.session })
      } else if (s.csrfToken === 'on') {
        messages.push({ from: 'browser', to: 'app', label: 'POST /transfer', detail: 'cookie sent, CSRF token missing', status: 'fail', why: 'The cookie went along, but the forged form cannot know the CSRF token, so the server refuses it.', doc: D.session })
      } else {
        messages.push({ from: 'browser', to: 'app', label: 'POST /transfer', detail: 'cookie sent automatically', status: 'attack' })
        messages.push({ from: 'app', to: 'browser', label: '200 OK', detail: 'money moved', status: 'attack', why: 'The browser attached the session cookie and nothing else proved the request came from your own page.', doc: D.session })
        return { actors, messages, outcome: 'breached', summary: 'Breached: a forged cross-site request ran as Asha.', warnings }
      }
    }
    if (s.attack === 'fixation') {
      actors.push('attacker')
      messages.unshift({ from: 'attacker', to: 'browser', label: 'Plants __Host-sid=KNOWN before login', status: 'attack' })
      if (s.rotate === 'off') {
        messages.push({ from: 'attacker', to: 'app', label: 'GET /account with sid=KNOWN', status: 'attack', why: 'The app kept the session ID it had before login, which the attacker chose.', doc: D.session })
        messages.push({ from: 'app', to: 'attacker', label: '200 OK', detail: 'Asha’s account', status: 'attack' })
        return { actors, messages, outcome: 'breached', summary: 'Breached: session fixation. The ID chosen by the attacker became Asha’s logged-in session.', warnings }
      }
      messages.push({ from: 'attacker', to: 'app', label: 'GET /account with sid=KNOWN', status: 'fail', why: 'The app issued a new session ID at login and destroyed the old one.', doc: D.session })
      messages.push({ from: 'app', to: 'attacker', label: '302 to /login', status: 'fail' })
    }
    messages.push({ from: 'browser', to: 'app', label: 'GET /account', detail: 'Cookie: __Host-sid=…', status: 'ok' })
    messages.push({ from: 'app', to: 'browser', label: '200 OK', status: 'ok' })
    return { actors, messages, outcome: 'allowed', summary: s.attack === 'none' ? 'Allowed: the browser sends the session cookie back on each request.' : 'The attack failed and Asha’s session still works.', warnings }
  },
}

// ---------------------------------------------------------------- JWT

const jwt: AuthMethod = {
  id: 'jwt',
  name: 'JWT access tokens',
  kind: 'Authorisation',
  summary: 'A signed JSON token carrying claims such as who it is about (sub), who issued it (iss), who it is for (aud) and when it expires (exp). An API can check it without calling anyone.',
  useFor: ['APIs that validate tokens locally, at scale', 'Passing identity between services'],
  avoidFor: ['Data that must stay secret: a signed JWT is readable by anyone who holds it', 'Cases where you must revoke access instantly: a JWT is valid until it expires unless you add a check'],
  watchFor: ['Allow only the algorithms you expect, and never accept "none".', 'Check iss, aud and exp on every token.', 'Keep lifetimes short.'],
  docs: [D.jwt, D.jwtBcp],
  fields: [
    { key: 'token', label: 'Token received', options: [['valid', 'Valid, for this API'], ['expired', 'Expired'], ['tampered', 'Payload edited, signature unchanged'], ['none', 'alg changed to "none", no signature'], ['otherAud', 'Valid, but issued for another API']] },
    { key: 'algs', label: 'Allowed algorithms', options: [['RS256', 'Only RS256'], ['any', 'Whatever the token header says']] },
    { key: 'aud', label: 'Check aud', options: [['on', 'Yes'], ['off', 'No']] },
    { key: 'exp', label: 'Check exp', options: [['on', 'Yes'], ['off', 'No']] },
  ],
  defaults: { token: 'valid', algs: 'RS256', aud: 'on', exp: 'on' },
  run: (s) => {
    const header = s.token === 'none' ? '{"alg":"none","typ":"at+jwt"}' : '{"alg":"RS256","typ":"at+jwt"}'
    const claims = `{"iss":"https://login.shop.example","sub":"asha","aud":"${s.token === 'otherAud' ? 'billing-api' : 'orders-api'}","exp":${s.token === 'expired' ? '…(past)' : '…(future)'}${s.token === 'tampered' ? ',"role":"admin"' : ''}}`
    const messages: Message[] = [{ from: 'client', to: 'api', label: 'GET /orders', detail: `Authorization: Bearer ${header}.${claims}.${s.token === 'none' ? '' : 'sig'}`, status: 'ok', why: 'Bearer tokens go in the Authorization header.', doc: D.bearer }]
    const refuse = (why: string, doc: DocLink): Flow => {
      messages.push({ from: 'api', to: 'client', label: '401 Unauthorized', detail: 'WWW-Authenticate: Bearer error="invalid_token"', status: 'fail', why, doc })
      return { actors: ['client', 'api'], messages, outcome: 'denied', summary: 'Refused: invalid_token.', warnings: [] }
    }
    const breach = (why: string, doc: DocLink): Flow => {
      messages.push({ from: 'api', to: 'client', label: '200 OK', detail: s.token === 'tampered' || s.token === 'none' ? '[every customer’s orders]' : '[orders]', status: 'attack', why, doc })
      return { actors: ['client', 'api'], messages, outcome: 'breached', summary: 'Breached: the API accepted a token it should have rejected.', warnings: [] }
    }
    if (s.token === 'none') return s.algs === 'RS256' ? refuse('The API only allows RS256, so an unsigned "none" token is rejected. RFC 8725 requires libraries to let callers set the allowed algorithms.', D.jwtBcp) : breach('The API trusted the token’s own alg header and accepted an unsigned token. Allow a fixed list of algorithms instead.', D.jwtBcp)
    if (s.token === 'tampered') return refuse('Changing the payload breaks the signature, so verification fails.', D.jwt)
    if (s.token === 'expired') return s.exp === 'on' ? refuse('The exp claim is in the past.', D.jwt) : breach('The API skipped the expiry check, so an old, possibly leaked token still works.', D.jwt)
    if (s.token === 'otherAud') return s.aud === 'on' ? refuse('The aud claim names another API. RFC 8725: reject a JWT whose audience is missing or does not match.', D.jwtBcp) : breach('Without an audience check, a token meant for another API works here too.', D.jwtBcp)
    const warnings: string[] = []
    if (s.algs === 'any') warnings.push('This token was fine, but trusting the alg header lets an attacker send "none".')
    if (s.aud === 'off') warnings.push('This token was fine, but without an aud check tokens for other APIs would also pass.')
    if (s.exp === 'off') warnings.push('This token was fine, but expired tokens would also pass.')
    messages.push({ from: 'api', to: 'api', label: 'Verifies signature, iss, aud and exp locally', status: 'ok', doc: D.jwtBcp })
    messages.push({ from: 'api', to: 'client', label: '200 OK', detail: '[Asha’s orders]', status: 'ok' })
    return { actors: ['client', 'api'], messages, outcome: 'allowed', summary: 'Allowed: the token checks out, with no call to the issuer.', warnings }
  },
}

// ---------------------------------------------------------------- OAuth 2.0 code + PKCE

const oauth: AuthMethod = {
  id: 'oauth',
  name: 'OAuth 2.0 with scopes',
  kind: 'Authorisation',
  summary: 'An app (here a mobile app, a public client with no secret) gets an access token from an authorization server, with the person’s consent, and calls an API with it. Scopes limit what the token may do. The authorization code flow with PKCE is the recommended way.',
  useFor: ['Letting an app call an API on a person’s behalf', 'Giving third-party apps limited access without sharing passwords'],
  avoidFor: ['Logging people in on its own: use OpenID Connect on top', 'The implicit and password grants, which current best practice rules out'],
  watchFor: ['Public clients (browser and mobile apps) must use PKCE.', 'Redirect URIs are matched exactly.', 'Ask for the fewest scopes the app needs; the API answers 403 insufficient_scope otherwise.'],
  docs: [D.oauth, D.oauthBcp, D.pkce, D.bearer],
  fields: [
    { key: 'pkce', label: 'PKCE', options: [['on', 'Used (code_challenge S256)'], ['off', 'Not used']] },
    { key: 'scope', label: 'Scopes requested', options: [['read', 'orders:read'], ['readwrite', 'orders:read orders:write']] },
    { key: 'call', label: 'API call', options: [['read', 'GET /orders (needs orders:read)'], ['write', 'POST /orders (needs orders:write)']] },
    { key: 'token', label: 'Access token when the API is called', options: [['fresh', 'Fresh'], ['expired', 'Expired']] },
    { key: 'attack', label: 'Attack to try', options: [['none', 'None'], ['steal', 'Malicious app on the phone intercepts the code']] },
  ],
  defaults: { pkce: 'on', scope: 'read', call: 'read', token: 'fresh', attack: 'none' },
  run: (s) => {
    const scope = s.scope === 'read' ? 'orders:read' : 'orders:read orders:write'
    const messages: Message[] = [
      { from: 'client', to: 'idp', label: 'GET /authorize', detail: `response_type=code&scope=${scope}&state=…${s.pkce === 'on' ? '&code_challenge=…&code_challenge_method=S256' : ''}`, status: 'ok', why: 'The app sends the person to the authorization server, asking for scopes.', doc: D.oauth },
      { from: 'user', to: 'idp', label: 'Signs in and approves the scopes', status: 'ok' },
      { from: 'idp', to: 'client', label: '302 to the exact registered redirect URI', detail: '?code=…&state=…', status: 'ok', why: 'Authorization servers must match redirect URIs exactly.', doc: D.oauthBcp },
    ]
    const actors: ActorId[] = ['user', 'client', 'idp', 'api']
    if (s.attack === 'steal') {
      actors.push('attacker')
      messages.push({ from: 'attacker', to: 'idp', label: 'POST /token with the intercepted code', detail: s.pkce === 'on' ? 'no code_verifier' : 'grant_type=authorization_code&code=…', status: 'attack' })
      if (s.pkce === 'off') {
        messages.push({ from: 'idp', to: 'attacker', label: '200 OK', detail: `access_token for ${scope}`, status: 'attack', why: 'Without PKCE nothing ties the code to the app that started the flow. RFC 9700: public clients must use PKCE.', doc: D.oauthBcp })
        return { actors, messages, outcome: 'breached', summary: 'Breached: the attacker redeemed the stolen code for Asha’s token.', warnings: [] }
      }
      messages.push({ from: 'idp', to: 'attacker', label: '400 invalid_grant', detail: 'code_verifier missing', status: 'fail', why: 'With PKCE the token request must include the secret code_verifier that matches the code_challenge, which only the real app has.', doc: D.pkce })
    }
    messages.push({ from: 'client', to: 'idp', label: 'POST /token', detail: `grant_type=authorization_code&code=…${s.pkce === 'on' ? '&code_verifier=…' : ''}`, status: 'ok' })
    messages.push({ from: 'idp', to: 'client', label: '200 OK', detail: `access_token, refresh_token, scope="${scope}"`, status: 'ok' })
    const warnings: string[] = []
    if (s.pkce === 'off') warnings.push('No PKCE: a stolen authorization code could be redeemed by someone else.')
    if (s.scope === 'readwrite' && s.call === 'read') warnings.push('The app asked for orders:write but only reads. Ask for the fewest scopes, so a leaked token can do less.')
    messages.push({ from: 'client', to: 'api', label: s.call === 'read' ? 'GET /orders' : 'POST /orders', detail: 'Authorization: Bearer …', status: 'ok', doc: D.bearer })
    if (s.token === 'expired') {
      messages.push({ from: 'api', to: 'client', label: '401 Unauthorized', detail: 'WWW-Authenticate: Bearer error="invalid_token"', status: 'fail', why: 'The token expired. The client can get a new one and retry.', doc: D.bearer })
      messages.push({ from: 'client', to: 'idp', label: 'POST /token', detail: 'grant_type=refresh_token', status: 'ok', why: 'For public clients, refresh tokens must be sender-constrained or rotated.', doc: D.oauthBcp })
      messages.push({ from: 'idp', to: 'client', label: '200 OK', detail: 'new access_token (and a new refresh_token)', status: 'ok' })
      messages.push({ from: 'client', to: 'api', label: 'Retries with the new token', status: 'ok' })
    }
    if (s.call === 'write' && s.scope === 'read') {
      messages.push({ from: 'api', to: 'client', label: '403 Forbidden', detail: 'WWW-Authenticate: Bearer error="insufficient_scope", scope="orders:write"', status: 'fail', why: 'The token is valid but lacks the scope this call needs.', doc: D.bearer })
      return { actors, messages, outcome: 'denied', summary: 'Refused: insufficient_scope. The token only allows reading.', warnings }
    }
    messages.push({ from: 'api', to: 'client', label: s.call === 'read' ? '200 OK' : '201 Created', status: 'ok' })
    return { actors, messages, outcome: 'allowed', summary: 'Allowed: the token carries the scope this call needs.', warnings }
  },
}

// ---------------------------------------------------------------- OpenID Connect

const oidc: AuthMethod = {
  id: 'oidc',
  name: 'Social login (OpenID Connect)',
  kind: 'Authentication',
  summary: '“Sign in with …” buttons. OpenID Connect adds an ID token to OAuth 2.0: a signed JWT saying who signed in, for which app, and when.',
  useFor: ['Letting people sign in with an account they already have', 'Single sign-on across a company’s apps'],
  avoidFor: ['Calling APIs with the ID token: use the access token for that'],
  watchFor: ['Request the openid scope.', 'Validate the ID token: iss exactly, aud includes your client_id, exp, and nonce if you sent one.', 'Use state to tie the callback to the request.'],
  docs: [D.oidc, D.jwtBcp],
  fields: [
    { key: 'idToken', label: 'ID token received', options: [['ok', 'Issued for this app'], ['otherApp', 'Issued for a different app'], ['replay', 'An old one, replayed']] },
    { key: 'aud', label: 'App checks aud = its client_id', options: [['on', 'Yes'], ['off', 'No']] },
    { key: 'nonce', label: 'App sends and checks nonce', options: [['on', 'Yes'], ['off', 'No']] },
  ],
  defaults: { idToken: 'ok', aud: 'on', nonce: 'on' },
  run: (s) => {
    const messages: Message[] = [
      { from: 'browser', to: 'idp', label: 'GET /authorize', detail: `scope=openid email&response_type=code&state=…${s.nonce === 'on' ? '&nonce=n-0S6…' : ''}`, status: 'ok', why: 'OpenID Connect requests must include the openid scope; nonce ties the ID token to this login.', doc: D.oidc },
      { from: 'user', to: 'idp', label: 'Signs in at the identity provider', status: 'ok' },
      { from: 'idp', to: 'browser', label: '302 back to the app', detail: '?code=…&state=…', status: 'ok' },
      { from: 'browser', to: 'app', label: 'GET /callback', detail: 'code, state', status: 'ok' },
      { from: 'app', to: 'idp', label: 'POST /token', status: 'ok' },
      { from: 'idp', to: 'app', label: '200 OK', detail: `id_token {iss, sub, aud:"${s.idToken === 'otherApp' ? 'other-app' : 'shop-web'}", exp${s.nonce === 'on' && s.idToken !== 'replay' ? ', nonce:"n-0S6…"' : s.idToken === 'replay' ? ', nonce:"old…"' : ''}}`, status: s.idToken === 'ok' ? 'ok' : 'attack' },
    ]
    const fail = (why: string): Flow => {
      messages.push({ from: 'app', to: 'browser', label: 'Login refused', status: 'fail', why, doc: D.oidc })
      return { actors: ['user', 'browser', 'app', 'idp'], messages, outcome: 'denied', summary: 'Refused: the ID token did not pass validation.', warnings: [] }
    }
    const breach = (why: string): Flow => {
      messages.push({ from: 'app', to: 'browser', label: 'Logged in as the token’s sub', status: 'attack', why, doc: D.oidc })
      return { actors: ['user', 'browser', 'app', 'idp'], messages, outcome: 'breached', summary: 'Breached: the app accepted an ID token it should have rejected.', warnings: [] }
    }
    if (s.idToken === 'otherApp') return s.aud === 'on' ? fail('The token must be rejected if it does not list the app’s client_id as an audience.') : breach('A token minted for another app was accepted, so anyone who can log in to that app can log in here as that person.')
    if (s.idToken === 'replay') return s.nonce === 'on' ? fail('The nonce does not match the one this login sent, so the replayed token is rejected.') : breach('Without a nonce, a captured ID token can be replayed.')
    const warnings: string[] = []
    if (s.aud === 'off') warnings.push('Without the aud check, ID tokens issued for other apps would be accepted.')
    if (s.nonce === 'off') warnings.push('Without a nonce, replayed ID tokens are harder to detect.')
    messages.push({ from: 'app', to: 'browser', label: 'Logged in: sets a session cookie', status: 'ok' })
    return { actors: ['user', 'browser', 'app', 'idp'], messages, outcome: 'allowed', summary: 'Allowed: the ID token is for this app and this login.', warnings }
  },
}

// ---------------------------------------------------------------- mTLS

const mtls: AuthMethod = {
  id: 'mtls',
  name: 'Mutual TLS and bound tokens',
  kind: 'Both',
  summary: 'Both sides present certificates in the TLS handshake, so the server knows which client it is talking to. Access tokens can be bound to the client certificate, so a stolen token is useless without the private key.',
  useFor: ['Service-to-service calls, partner integrations and high-security APIs', 'Making stolen tokens worthless'],
  avoidFor: ['Ordinary browser logins: managing client certificates for people is hard'],
  watchFor: ['You need a way to issue, rotate and revoke client certificates.', 'For bound tokens, the API checks the certificate thumbprint against the token’s cnf claim (x5t#S256).'],
  docs: [D.mtls],
  fields: [
    { key: 'cert', label: 'Client certificate', options: [['valid', 'Issued by the trusted CA'], ['untrusted', 'Self-made, not trusted'], ['none', 'None']] },
    { key: 'bound', label: 'Access token', options: [['bound', 'Bound to the certificate (cnf)'], ['plain', 'Plain bearer token']] },
    { key: 'attack', label: 'Attack to try', options: [['none', 'None'], ['stolen', 'Attacker replays a stolen token from their own machine']] },
  ],
  defaults: { cert: 'valid', bound: 'bound', attack: 'none' },
  run: (s) => {
    const messages: Message[] = []
    const actors: ActorId[] = ['client', 'api']
    if (s.cert !== 'valid') {
      messages.push({ from: 'client', to: 'api', label: 'TLS handshake', detail: s.cert === 'none' ? 'no client certificate' : 'certificate from an unknown CA', status: 'fail' })
      messages.push({ from: 'api', to: 'client', label: 'Handshake fails', detail: 'connection closed', status: 'fail', why: 'The server requires a client certificate that chains to its trusted CA.', doc: D.mtls })
      return { actors, messages, outcome: 'denied', summary: 'Refused before any HTTP request: no trusted client certificate.', warnings: [] }
    }
    messages.push({ from: 'client', to: 'api', label: 'TLS handshake with client certificate', detail: 'proves it holds the private key', status: 'ok', doc: D.mtls })
    messages.push({ from: 'client', to: 'api', label: 'GET /payouts', detail: `Authorization: Bearer …${s.bound === 'bound' ? ' (cnf.x5t#S256 = this certificate)' : ''}`, status: 'ok' })
    messages.push({ from: 'api', to: 'client', label: '200 OK', status: 'ok' })
    if (s.attack === 'stolen') {
      actors.push('attacker')
      messages.push({ from: 'attacker', to: 'api', label: 'GET /payouts with the stolen token', detail: 'over the attacker’s own TLS connection', status: 'attack' })
      if (s.bound === 'bound') {
        messages.push({ from: 'api', to: 'attacker', label: '401 Unauthorized', detail: 'error="invalid_token"', status: 'fail', why: 'The certificate on this connection does not match the token’s thumbprint, so the API must reject it.', doc: D.mtls })
        return { actors, messages, outcome: 'allowed', summary: 'The real client is served, and the stolen token is useless.', warnings: [] }
      }
      messages.push({ from: 'api', to: 'attacker', label: '200 OK', status: 'attack', why: 'A plain bearer token works for whoever holds it.', doc: D.bearer })
      return { actors, messages, outcome: 'breached', summary: 'Breached: a plain bearer token works for anyone who steals it.', warnings: [] }
    }
    return { actors, messages, outcome: 'allowed', summary: 'Allowed: the server knows exactly which client called.', warnings: s.bound === 'plain' ? ['The token is not bound, so if it leaks anyone can use it.'] : [] }
  },
}

// ---------------------------------------------------------------- Passkeys

const passkey: AuthMethod = {
  id: 'passkey',
  name: 'Passkeys (WebAuthn)',
  kind: 'Authentication',
  summary: 'Sign-in with a key pair held on the person’s device. The site stores only the public key, and the browser only uses the credential on the site it belongs to.',
  useFor: ['Phishing-resistant sign-in for people', 'Replacing passwords, or adding a strong second factor'],
  avoidFor: ['Calls between services'],
  watchFor: ['Plan account recovery for lost devices.', 'The credential is scoped to the site’s relying party ID, which is what defeats look-alike phishing sites.'],
  docs: [D.webauthn],
  fields: [
    { key: 'method', label: 'Sign-in method', options: [['passkey', 'Passkey'], ['password', 'Password']] },
    { key: 'site', label: 'Site the person is on', options: [['real', 'shop.example (real)'], ['phish', 'sh0p-login.example (look-alike)']] },
  ],
  defaults: { method: 'passkey', site: 'real' },
  run: (s) => {
    const actors: ActorId[] = s.site === 'phish' ? ['user', 'browser', 'attacker', 'app'] : ['user', 'browser', 'app']
    const target: ActorId = s.site === 'phish' ? 'attacker' : 'app'
    const messages: Message[] = [{ from: 'browser', to: target, label: 'Opens the sign-in page', detail: s.site === 'phish' ? 'sh0p-login.example' : 'shop.example', status: s.site === 'phish' ? 'attack' : 'ok' }]
    if (s.method === 'password') {
      messages.push({ from: 'user', to: 'browser', label: 'Types the password', status: 'ok' })
      messages.push({ from: 'browser', to: target, label: 'POST /login', detail: 'password', status: s.site === 'phish' ? 'attack' : 'ok' })
      if (s.site === 'phish') {
        messages.push({ from: 'attacker', to: 'app', label: 'Signs in at the real site with the captured password', status: 'attack', why: 'A password works wherever it is typed, including on a look-alike site.' })
        return { actors, messages, outcome: 'breached', summary: 'Breached: the person typed their password into a phishing site.', warnings: [] }
      }
      messages.push({ from: 'app', to: 'browser', label: 'Logged in', status: 'ok' })
      return { actors, messages, outcome: 'allowed', summary: 'Allowed, but the password could be phished on a look-alike site.', warnings: ['Passwords can be typed into phishing sites; passkeys cannot be used there.'] }
    }
    if (s.site === 'phish') {
      messages.push({ from: 'attacker', to: 'browser', label: 'Asks for a passkey', status: 'attack' })
      messages.push({ from: 'browser', to: 'attacker', label: 'No passkey for this site', status: 'fail', why: 'The credential can only be used by origins that belong to its relying party, so the look-alike site gets nothing.', doc: D.webauthn })
      return { actors, messages, outcome: 'denied', summary: 'The phishing site got nothing: the passkey only works on shop.example.', warnings: [] }
    }
    messages.push({ from: 'app', to: 'browser', label: 'Sends a challenge', status: 'ok' })
    messages.push({ from: 'user', to: 'browser', label: 'Unlocks the passkey (fingerprint, face or PIN)', status: 'ok' })
    messages.push({ from: 'browser', to: 'app', label: 'Signed challenge', detail: 'signature with the private key, which never leaves the device', status: 'ok', doc: D.webauthn })
    messages.push({ from: 'app', to: 'browser', label: 'Verifies with the stored public key: logged in', status: 'ok' })
    return { actors, messages, outcome: 'allowed', summary: 'Allowed: the site checked a signature; no shared secret crossed the network.', warnings: [] }
  },
}

export const METHODS: AuthMethod[] = [basic, apikey, session, jwt, oauth, oidc, saml, mtls, passkey, cors]
/** The methods whose lesson is made from this file. */
export const LESSON_METHODS = METHODS.filter((m) => !m.lesson)
export const methodById = (id: string) => METHODS.find((m) => m.id === id)!
