import type { AuthMethod, Flow, Message, Settings } from '../../auth/methods'
import { markChanges } from './changes'
import type { InspectGroup, InspectRow } from './types'

/**
 * Who holds what after each message of a sign-in: the caller, the app, the
 * one who checks, and what an attacker could read or send again. Every
 * value is made up, and short on purpose.
 */

type Who = 'browser' | 'app' | 'provider' | 'api' | 'claims' | 'attacker'
type More = Pick<InspectRow, 'code' | 'tone' | 'note'>
type Put = (who: Who, key: string, value: string, more?: More) => void
type Drop = (who: Who, key: string) => void
type Rule = (m: Message, s: Settings, put: Put, drop: Drop, nth: number) => void

const good: More = { tone: 'good' }
const bad: More = { tone: 'bad' }
const main: More = { tone: 'main' }
const id: More = { code: true }

const basic: Rule = (m, s, put) => {
  if (m.from === 'client') {
    put('app', 'Password', 'asha:s3cret', { code: true, note: 'Kept by the script. It goes with every call.' })
    if (!m.detail?.startsWith('Authorization')) return
    put('provider', 'Header received', 'Basic YXNoYTpzM2NyZXQ=', { code: true, note: 'Base64 of asha:s3cret. There is no key to it.' })
    if (s.tls === 'off') {
      put('attacker', 'Can read', 'The user name and password', { tone: 'bad', note: 'Plain HTTP: anyone on the way sees the header and decodes it.' })
      put('attacker', 'Can send again', 'Any call, until the password changes', bad)
    } else put('attacker', 'Sees on the network', 'Encrypted bytes and the server name', good)
    return
  }
  if (m.from === 'attacker') return put('attacker', 'Holds', 'asha:s3cret', { code: true, tone: 'bad' })
  if (m.label.startsWith('401') && m.status === 'warn') return put('provider', 'Asks for', 'Basic realm="shop"', id)
  put('provider', 'Stored for asha', 'A hash of the password, not the password')
  put('provider', 'Last answer', m.label, m.status === 'ok' ? good : bad)
}

const apikey: Rule = (m, s, put) => {
  if (m.from === 'client') {
    if (s.key === 'missing') return put('app', 'API key', 'None. The app forgot it.', bad)
    put('app', 'API key', 'demo key ending 4f9a', { note: 'It names the app, not a person.' })
    put('app', 'Sent in', s.where === 'header' ? 'The X-API-Key header' : 'The address (?api_key=…)', s.where === 'header' ? good : bad)
    if (s.where === 'query') {
      put('provider', 'Access log', '/prices?api_key=…4f9a', { code: true, tone: 'bad', note: 'The address is written to logs, proxies and browser history.' })
      put('attacker', 'Can read', 'The key, from any log that holds the address', bad)
      put('attacker', 'Can send again', 'Calls as this app, until the key is revoked', bad)
    } else put('attacker', 'Sees on the network', 'Encrypted traffic. The header is inside it.', good)
    return
  }
  if (s.key === 'missing') return put('provider', 'Last answer', '401: no key', bad)
  put('provider', 'Key on record', s.key === 'valid' ? '…4f9a, belongs to shop app' : '…4f9a, revoked', s.key === 'valid' ? good : bad)
  if (s.key === 'valid') put('provider', 'Calls this minute', s.rate === 'over' ? '101 of 100' : '12 of 100', s.rate === 'over' ? bad : good)
  put('provider', 'Last answer', m.label + (m.detail ? ` ${m.detail}` : ''), m.status === 'ok' ? good : bad)
  if (s.key === 'valid' && s.data === 'private' && s.rate === 'under') put('attacker', 'With the key, reads', 'Names and e-mail addresses of customers', bad)
}

const session: Rule = (m, s, put) => {
  const fixed = s.attack === 'fixation' && s.rotate === 'off'
  const sid = fixed ? 'KNOWN' : '9f2c41d7…'
  if (m.label === 'POST /login') {
    put('browser', 'Typed once', 'Name and password')
    return put('app', 'Password check', 'asha: matches the stored hash', good)
  }
  if (m.label === '302 to /account') {
    put('browser', 'Cookie __Host-sid', sid, { code: true, tone: fixed ? 'bad' : 'main' })
    put('browser', 'Secure', s.secure === 'on' ? 'Yes: sent over HTTPS only' : 'No: also sent over plain HTTP', s.secure === 'on' ? good : bad)
    put('browser', 'HttpOnly', s.httpOnly === 'on' ? 'Yes: scripts cannot read it' : 'No: any script in the page reads it', s.httpOnly === 'on' ? good : bad)
    put('browser', 'SameSite', s.sameSite === 'None' ? 'None: goes with requests from any site' : `${s.sameSite}: stays off posts from other sites`, s.sameSite === 'None' ? bad : good)
    put('app', 'Session store', `${sid} → asha`, { code: true, tone: fixed ? 'bad' : undefined, note: s.rotate === 'on' ? 'A new ID was made at login.' : 'The ID from before the login was kept.' })
    if (s.csrfToken === 'on') put('app', 'CSRF token', 'demo-csrf-1, checked on every form post', good)
    if (s.httpOnly === 'off') put('attacker', 'A script could read', 'The session cookie', bad)
    if (s.secure === 'off') put('attacker', 'On plain HTTP could read', 'The session cookie', bad)
    if (s.sameSite === 'None') put('attacker', 'Another site can', 'Make the browser send the cookie', bad)
    return
  }
  if (m.label.startsWith('Plants')) {
    put('browser', 'Cookie __Host-sid', 'KNOWN', { code: true, tone: 'bad', note: 'Set by the attacker, before the login.' })
    return put('attacker', 'Chose the session ID', 'KNOWN', { code: true, tone: 'bad' })
  }
  if (m.label.startsWith('Injected')) return m.status === 'fail' ? put('attacker', 'Script reads', 'Nothing: HttpOnly hides the cookie', good) : put('attacker', 'Stole', '__Host-sid=9f2c41d7…', { code: true, tone: 'bad' })
  if (m.label.startsWith('Page on another site')) return put('attacker', 'Runs', 'A page that posts a transfer by itself', bad)
  if (m.label === 'POST /transfer') {
    if (s.sameSite !== 'None') {
      put('app', 'Transfer request', 'No cookie arrived. Refused.', good)
      return put('attacker', 'Gets', 'Nothing: the cookie stayed at home', good)
    }
    if (s.csrfToken === 'on') {
      put('app', 'Transfer request', 'Cookie yes, CSRF token no. Refused.', good)
      return put('attacker', 'Gets', 'Nothing: it cannot read the token', good)
    }
    return put('app', 'Transfer request', 'Cookie yes, no other check. Done.', bad)
  }
  if (m.from === 'attacker') return put('attacker', 'Sends from own computer', `Cookie: __Host-sid=${m.label.includes('KNOWN') ? 'KNOWN' : '9f2c41d7…'}`, { code: true, tone: 'bad' })
  if (m.to === 'attacker') return put('attacker', 'Gets', m.status === 'fail' ? 'The login page only' : 'Asha’s account', m.status === 'fail' ? good : bad)
  if (m.status === 'attack') return put('attacker', 'Gets', '500 moved to the attacker', bad)
  if (m.from === 'browser') return put('app', 'Request is from', 'asha, found by the cookie alone')
}

const jwt: Rule = (m, s, put) => {
  if (m.from === 'client') {
    put('app', 'Access token', s.token === 'none' ? 'demo-header.demo-payload. (no signature)' : 'demo-header.demo-payload.demo-signature', { code: true, note: 'Three parts, joined by dots.' })
    put('claims', 'alg', s.token === 'none' ? 'none' : 'RS256', { code: true, tone: s.token === 'none' ? 'bad' : undefined })
    put('claims', 'iss (who made it)', 'https://login.shop.example', id)
    put('claims', 'sub (who it is about)', 'asha', id)
    put('claims', 'aud (who it is for)', s.token === 'otherAud' ? 'billing-api' : 'orders-api', { code: true, tone: s.token === 'otherAud' ? 'bad' : undefined })
    put('claims', 'exp (valid until)', s.token === 'expired' ? '1 January 2026, passed' : '1 January 2027', s.token === 'expired' ? bad : undefined)
    if (s.token === 'tampered') put('claims', 'role', 'admin', { code: true, tone: 'bad', note: 'Added after the token was signed.' })
    put('attacker', 'Can read', 'Every claim. The payload is encoded, not encrypted.')
    put('attacker', 'With a copy, can', 'Call as asha until exp. The API cannot tell.', bad)
    if (s.token !== 'valid' && s.token !== 'expired') put('attacker', 'Changed the token', s.token === 'none' ? 'Removed the signature' : s.token === 'tampered' ? 'Added role admin' : 'Took one made for another API', bad)
    return
  }
  put('provider', 'Public key', 'From the issuer’s key set, kept for a while')
  put('provider', 'Allowed algorithms', s.algs === 'RS256' ? 'RS256 only' : 'Whatever the token says', s.algs === 'RS256' ? good : bad)
  put('provider', 'Checks aud', s.aud === 'on' ? 'Yes' : 'No', s.aud === 'on' ? good : bad)
  put('provider', 'Checks exp', s.exp === 'on' ? 'Yes' : 'No', s.exp === 'on' ? good : bad)
  if (m.to !== 'api') put('provider', 'Answer', m.label, m.status === 'ok' ? good : bad)
}

const oauth: Rule = (m, s, put, drop) => {
  const scope = s.scope === 'read' ? 'orders:read' : 'orders:read orders:write'
  if (m.label === 'GET /authorize') {
    put('browser', 'Goes to', 'login.shop.example')
    put('app', 'state', 'demo-state-1', { code: true, note: 'Checked when the person comes back.' })
    if (s.pkce === 'on') put('app', 'code_verifier', 'demo-verifier-1', { code: true, note: 'A secret that stays in the app for now.' })
    put('provider', 'Asked for', scope, id)
    put('provider', 'code_challenge', s.pkce === 'on' ? 'Hash of the verifier' : 'None', s.pkce === 'on' ? good : bad)
    return
  }
  if (m.from === 'user') {
    put('browser', 'Password or passkey', 'Typed at the authorization server only', good)
    return put('provider', 'Consent', `asha allows ${scope}`)
  }
  if (m.label.startsWith('302')) {
    put('browser', 'Redirect carries', 'code and state')
    put('app', 'code', 'demo-code-1', { code: true, note: 'Works once, for a short time.' })
    put('provider', 'code', 'demo-code-1, unused', id)
    if (s.attack === 'steal') put('attacker', 'Caught the redirect', 'demo-code-1', { code: true, tone: 'bad' })
    return
  }
  if (m.from === 'attacker') return put('attacker', 'Tries', 'Trade the code for tokens, with no verifier', bad)
  if (m.label === '400 invalid_grant') return put('attacker', 'Gets', 'Nothing: it never had the verifier', good)
  if (m.detail === 'grant_type=refresh_token') return put('app', 'Sends', 'The refresh token, not the password')
  if (m.label === 'POST /token') {
    put('provider', 'code', 'demo-code-1, now used')
    return s.pkce === 'on' ? put('provider', 'Verifier matches the challenge', 'Yes', good) : put('provider', 'Verifier', 'Not asked for', bad)
  }
  if (m.from === 'idp') {
    if (m.status === 'attack') {
      put('attacker', 'Holds', `An access token for ${scope}`, bad)
      return put('attacker', 'With it, can', 'Call the API as asha until it expires', bad)
    }
    const n = m.detail?.startsWith('new') ? 2 : 1
    drop('app', 'code')
    drop('app', 'code_verifier')
    put('app', 'Access token', `at_${n}8f1c…`, { code: true, tone: 'main', note: 'Lives 15 minutes. The app does not need to read it.' })
    put('app', 'Refresh token', `demo-refresh-${n}`, { code: true, note: 'Gets new access tokens. Keep it in safe storage.' })
    put('provider', 'Issued to', `shop-app, for ${scope}`)
    if (n === 2) put('provider', 'demo-refresh-1', 'No longer valid', good)
    return
  }
  if (m.from === 'client') {
    put('api', 'Token shown', m.label.startsWith('Retries') ? 'at_28f1c…' : 'at_18f1c…', id)
    return put('api', 'The call needs', s.call === 'read' ? 'orders:read' : 'orders:write', id)
  }
  if (m.label.startsWith('401')) {
    put('app', 'Access token', 'at_18f1c…, expired', bad)
    return put('api', 'Answer', '401: the token has expired', bad)
  }
  if (m.label.startsWith('403')) return put('api', 'Answer', '403: the scope is missing', bad)
  put('api', 'Answer', m.label, good)
}

const oidc: Rule = (m, s, put) => {
  if (m.label === 'GET /authorize') {
    put('browser', 'state', 'demo-state-1', { code: true, note: 'Ties the way back to this browser.' })
    put('app', 'client_id', 'shop-web', id)
    return put('app', 'nonce', s.nonce === 'on' ? 'demo-nonce-1' : 'None sent', s.nonce === 'on' ? id : bad)
  }
  if (m.from === 'user') return put('provider', 'Signed in', 'asha, at the provider', good)
  if (m.label.startsWith('302')) return put('browser', 'Redirect carries', 'demo-code-1 and state', id)
  if (m.label === 'GET /callback') return put('app', 'code', 'demo-code-1', id)
  if (m.label === 'POST /token') {
    put('app', 'Client secret', 'Used server to server, never in the browser', good)
    return put('provider', 'code', 'demo-code-1, now used')
  }
  if (m.from === 'idp') {
    const other = s.idToken === 'otherApp'
    const old = s.idToken === 'replay'
    put('app', 'ID token', other ? 'Arrived: issued for another app' : old ? 'Arrived: an old one, kept by someone' : 'Arrived: fresh, for this app', other || old ? bad : good)
    put('claims', 'iss', 'https://login.shop.example', id)
    put('claims', 'sub', '248289761001', { code: true, note: 'Know the person by iss and sub together.' })
    put('claims', 'aud', other ? 'other-app' : 'shop-web', { code: true, tone: other ? 'bad' : undefined })
    put('claims', 'email', 'asha@shop.example', id)
    put('claims', 'nonce', old ? 'demo-nonce-0 (old)' : s.nonce === 'on' ? 'demo-nonce-1' : 'Not in the token', old ? bad : undefined)
    if (other) put('attacker', 'Holds', 'A token that another app received', bad)
    if (old) put('attacker', 'Holds', 'An ID token from an earlier sign-in', bad)
    return
  }
  put('app', 'Checks aud', s.aud === 'on' ? 'Yes' : 'No', s.aud === 'on' ? good : bad)
  put('app', 'Checks nonce', s.nonce === 'on' ? 'Yes' : 'No', s.nonce === 'on' ? good : bad)
  if (m.label === 'Login refused') {
    put('app', 'Session', 'None. The token was refused.', good)
    return put('attacker', 'Gets', 'Nothing', good)
  }
  put('browser', 'Cookie __Host-sid', '9f2c41d7…', { code: true, tone: 'main', note: 'Secure, HttpOnly, SameSite=Lax. It replaces the ID token.' })
  put('app', 'Session', m.status === 'attack' ? 'Started for whoever the token names' : '9f2c41d7… → asha', m.status === 'attack' ? bad : good)
  if (m.status === 'attack') put('attacker', 'Gets', 'A signed-in session at the shop', bad)
}

const mtls: Rule = (m, s, put) => {
  const stolen = s.attack === 'stolen'
  if (m.label.startsWith('TLS')) {
    put('app', 'Certificate', s.cert === 'none' ? 'None' : s.cert === 'untrusted' ? 'CN=partner-7, signed by itself' : 'CN=partner-7, from Shop Partner CA', s.cert === 'valid' ? good : bad)
    if (s.cert !== 'none') put('app', 'Private key', 'Signs the handshake. Never leaves the client.')
    return put('provider', 'Trusts', 'Certificates from Shop Partner CA')
  }
  if (m.label === 'Handshake fails') return put('provider', 'Answer', 'Connection closed before any HTTP', bad)
  if (m.from === 'client') {
    put('app', 'Access token', 'at_18f1c…', { code: true, tone: 'main' })
    put('claims', 'sub', 'partner-7', id)
    put('claims', 'aud', 'payouts-api', id)
    put('claims', 'cnf.x5t#S256', s.bound === 'bound' ? 'Thumbprint of the client certificate' : 'Not there: the token is not bound', s.bound === 'bound' ? good : bad)
    if (s.bound === 'plain') put('attacker', 'If the token leaks, can', 'Use it from any computer', bad)
    return
  }
  if (m.from === 'attacker') {
    put('attacker', 'Stole', 'at_18f1c…', { code: true, tone: 'bad' })
    return put('attacker', 'Private key', 'Not in the attacker’s hands', good)
  }
  if (m.to === 'attacker') return put('attacker', 'Gets', m.status === 'fail' ? '401: the certificate does not match' : 'The list of payouts', m.status === 'fail' ? good : bad)
  put('provider', 'Token and certificate', s.bound === 'bound' ? 'They belong together' : stolen ? 'Only the token is checked' : 'Not compared', s.bound === 'bound' ? good : bad)
  put('provider', 'Answer', m.label, good)
}

const passkey: Rule = (m, s, put) => {
  const fake = s.site === 'phish'
  if (m.label === 'Opens the sign-in page') {
    put('browser', 'Page address', fake ? 'sh0p-login.example' : 'shop.example', { code: true, tone: fake ? 'bad' : 'good' })
    if (s.method === 'passkey') {
      put('browser', 'Private key', 'On the device, locked, for shop.example', good)
      put('app', 'Stored for asha', 'A public key only', good)
    } else put('app', 'Stored for asha', 'A hash of the password')
    if (fake) put('attacker', 'Runs', 'A page that looks like the shop', bad)
    return
  }
  if (m.label === 'Types the password') return put('browser', 'Password', 'In the page’s form field')
  if (m.label === 'POST /login') {
    if (fake) return put('attacker', 'Has', 'The password, as typed', bad)
    return put('app', 'Password', 'Received and compared with the hash')
  }
  if (m.from === 'attacker' && m.label.startsWith('Signs in')) return put('attacker', 'Gets', 'Signed in as asha at the real shop', bad)
  if (m.label === 'Asks for a passkey') return put('attacker', 'Asks the browser for', 'The passkey of shop.example', bad)
  if (m.label === 'No passkey for this site') {
    put('browser', 'Answer to the page', 'No passkey for this site', good)
    return put('attacker', 'Gets', 'Nothing to send anywhere', good)
  }
  if (m.label === 'Sends a challenge') {
    put('app', 'Challenge', 'demo-challenge-1, used once', id)
    return put('browser', 'Challenge', 'demo-challenge-1', id)
  }
  if (m.from === 'user') return put('browser', 'Private key', 'Unlocked on the device by fingerprint, face or PIN', good)
  if (m.label === 'Signed challenge') {
    put('app', 'Received', 'A signature over the challenge and the address', good)
    return put('attacker', 'Can reuse it', 'No: the challenge works once', good)
  }
  put('browser', 'Cookie __Host-sid', '9f2c41d7…', { code: true, note: 'Secure, HttpOnly, SameSite=Lax' })
  put('app', 'Session', '9f2c41d7… → asha', good)
}

const RULES: Record<string, Rule> = { basic, apikey, session, jwt, oauth, oidc, mtls, passkey }

/** The tabs of each method, in the order they are read. The attacker comes last. */
const HOLDERS: Record<string, [Who, string][]> = {
  basic: [['app', 'Client app'], ['provider', 'API']],
  apikey: [['app', 'Client app'], ['provider', 'API']],
  session: [['browser', 'Browser'], ['app', 'Web app']],
  jwt: [['app', 'Client app'], ['claims', 'Claims'], ['provider', 'API']],
  oauth: [['browser', 'Browser'], ['app', 'App'], ['provider', 'Auth server'], ['api', 'API']],
  oidc: [['browser', 'Browser'], ['app', 'Web app'], ['claims', 'ID token'], ['provider', 'Provider']],
  mtls: [['app', 'Client app'], ['claims', 'Claims'], ['provider', 'API']],
  passkey: [['browser', 'Browser'], ['app', 'Site']],
}

/** What everybody holds once the first `n` messages have arrived. */
function after(method: AuthMethod, s: Settings, flow: Flow, n: number): InspectGroup[] {
  const held = new Map<Who, Map<string, InspectRow>>()
  const of = (who: Who) => held.get(who) ?? held.set(who, new Map()).get(who)!
  const put: Put = (who, key, value, more) => of(who).set(key, { key, value, ...more })
  const drop: Drop = (who, key) => of(who).delete(key)
  flow.messages.slice(0, n).forEach((m, i) => RULES[method.id]?.(m, s, put, drop, i))
  return [...HOLDERS[method.id], ['attacker', 'Attacker'] as [Who, string]].map(([who, title]) => ({
    id: who,
    title,
    empty: who === 'attacker' ? 'Nothing to read or to send again so far.' : 'Holds nothing yet.',
    rows: [...of(who).values()],
  }))
}

/** The state when message `at` has arrived, with what that message changed marked. */
export const authState = (method: AuthMethod, s: Settings, flow: Flow, at: number): InspectGroup[] => markChanges(after(method, s, flow, Math.max(0, at)), after(method, s, flow, at + 1))
