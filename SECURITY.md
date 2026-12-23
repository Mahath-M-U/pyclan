# Security

PyClan is a static site with no server code, accounts, database or cookies of its own. Practice code runs in the reader's browser, in a Web Worker. This page records the OWASP review of 23 December 2026 and how to report a problem.

## Reporting a problem

Open a private security advisory on the GitHub repository, or an issue without details if advisories are not available. Please do not include working exploit code in a public issue.

## Review, 24 December 2026

A second pass over what changed since the first review: the certification labs, the cloud lab traffic and event views, the Python Algorithm and Flowchart views, the new AI lessons and the CSP change for Python in the browser. Checked against the OWASP Top 10 (2021) and the client-side items of the ASVS. AI was used to review the code. A person should check this review before relying on it.

| # | Finding | Severity | Where | Fix |
|---|---------|----------|-------|-----|
| 9 | Regular expression denial of service: a line with one letter, 10,000 spaces and `=` made the assignment pattern of the new Algorithm view backtrack for minutes, and the view reads the editor on every keystroke | Medium | `src/path/bench/algorithm.ts` | Fixed before release: assignments are found with one linear scan, and lines over 400 characters are shown as code. Random and repeated 400-character lines now take under 2 ms |
| 10 | The guide's pulse around a target looped for ever | Low (usability, not security) | `src/path/guide/guide.css` | Pulses three times, then stays still |

### Checked and found sound

- **CSP:** the page policy now has `'wasm-unsafe-eval'` and `worker-src 'self'` so Python can start in the browser. `'wasm-unsafe-eval'` allows compiling WebAssembly only, not `eval` of script; scripts are still limited to our own files and one hashed inline script, and Trusted Types are still enforced.
- **New views:** the event log, the Algorithm and Flowchart views and the new labs render text through React, with no HTML strings. The Traffic tab's typed numbers go through `clampNumber`.
- **Components (A06):** `npm audit` reports 0 vulnerabilities.
- **Links:** every link that opens a new tab has `rel="noreferrer"`.
- **New pages:** the four new AI lessons and the certification lists link only to pages on this site; their sources are links the reader chooses to open.

### How it was tested

- The algorithm parser was run on all 193 programs of the path (same output before and after the fix) and on 4,000 random and repeated lines of 400 characters.
- Every page was loaded with the production CSP: 0 violations. Crawl, link and accessibility scripts ran clean.

## Review, 23 December 2026

Checked against the OWASP Top 10 (2021) and the client-side items of the OWASP ASVS. AI was used to review the code. A person should check this review before relying on it.

| # | Finding | Severity | Where | Fix |
|---|---------|----------|-------|-----|
| 1 | Trusted Types were not enforced, so a future `innerHTML` or script-URL bug would not be blocked by the browser | Medium | `vercel.json` | CSP now has `require-trusted-types-for 'script'` and allows one policy, `pyclan-worker`, which only accepts `/py/worker.js` (`src/lib/pythonRunner.ts`) |
| 2 | No `Strict-Transport-Security` header of our own | Low | `vercel.json` | Added `max-age=63072000; includeSubDomains` |
| 3 | No `Cross-Origin-Resource-Policy`, so other sites could embed our files | Low | `vercel.json` | Added `same-origin` |
| 4 | The worker's CSP had no `base-uri` | Low | `vercel.json` | Added `base-uri 'none'` |
| 5 | Typed text had no length limits: a pasted megabyte in a search box, the Git terminal or a practice editor could slow the page | Low | search boxes, Git terminal and editor, practice editor, demos | `src/lib/input.ts` limits length and removes control and bidirectional-override characters; inputs also set `maxLength` |
| 6 | The Git terminal kept every line and every command for ever | Low | `src/git/GitPage.tsx`, `src/git/model.ts` | Keeps the last 500 lines and 200 commands |
| 7 | Typed numbers in the cost tables accepted `Infinity`, negative values and huge values | Low | `src/explorer/TrafficCost.tsx`, `src/agentic/CostLab.tsx` | `clampNumber` keeps them finite, from 0 to 10¹² |
| 8 | `.env` files were not in `.gitignore` | Low | `.gitignore` | Ignored, except `.env.example` |

### Checked and found sound

- **Injection and XSS (A03):** no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function` or `document.write`. Typed text and program output are rendered by React as text. The one regular expression built from typed text (Compare search) escapes it first.
- **Practice code:** runs in a Web Worker with its own CSP (`default-src 'none'`, `connect-src 'self'`), a 30-second limit and a 20,000-character output cap. It can't reach other sites or the page's DOM.
- **Navigation:** in-site links change page only for the same origin, and route parts select items from fixed lists, so there is no open redirect.
- **Components (A06):** `npm audit` reports 0 vulnerabilities. Pyodide is served from our own origin, not a CDN.
- **Secrets (A02):** no keys or tokens in the code or its history; examples use placeholders.
- **Storage:** the theme choice is stored under `pyclan:theme`, and the learning plan, the finished steps and the last lesson under `pyclan:path`. Both stay in the browser. Saved progress is checked against the known topics, lessons and tasks when it is read. Saved courses are switched off.
- **Clickjacking:** `frame-ancestors 'none'` and `X-Frame-Options: DENY`.
- **Not applicable:** access control, authentication, sessions, server logging and SSRF, because there is no server code.

### How it was tested

- Every page and tab was loaded with the production CSP plus Trusted Types enforced: 0 violations, and practice code still runs.
- Script tags, control characters, bidirectional overrides and 50,000-character strings were pasted into the Git terminal, the site search, Compare search and the practice editor. Nothing ran, the limits held, and there were no errors.
