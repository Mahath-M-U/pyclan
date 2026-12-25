# PyClan

A free, open-source place to learn Python, with a Python cheat sheet, an
Idiomatic Python guide, short courses, cloud explorers for Google Cloud, AWS and Azure,
a learning path that asks what you plan to learn, turns it into guided projects in a workspace (watch code, Git, a cloud design, an AI workflow or an ERP process run, build it, break it and repair it, then show that you know it) and scores your progress from 0 to 100 (PyXP, kept only in your browser), a step-by-step lesson for every Python course, Git story, cloud component, agentic AI topic and ERP module or process, SAP and Infor LN process explorers (order to cash, procure to pay, source to pay and record to report, each with a process diagram and edge cases to run), cross-platform integration and enterprise blueprints, a cloud comparison page, Git practice, an Auth explorer and an Agentic AI section (a learning path from generative AI versus agents and the tokeniser to agent swarms with moving diagrams, use cases for finance, IT, electronics manufacturing and AI data centres, a method chooser and a cost calculator, with the services of Google Cloud, AWS, Azure, SAP or Infor), and a page of common agents (code reviewer, test writer, debugger and more) with their tools, guardrails and instructions, plus a glossary of every term the site explains.
There is no account, no tracking and no backend.

Most of the content was generated with AI and may contain mistakes. Check the
official documentation before relying on it.

## Run it locally

```bash
npm ci
npm run dev
```

`npm run build` type-checks and builds the site into `dist/`, and `npm run lint`
runs the linter.

The build also writes every page as its own HTML file, with its title,
description, structured data and content, so search engines can read it without
running JavaScript (`scripts/prerender.mjs`). It makes `sitemap.xml`,
`llms.txt` (the main pages) and `llms-topics.txt` (every topic) from the same
list. The build stops if a page has no single h1, no 40 to 60 word lead in its notes
(`src/seo/leads.ts`), or if a topic has no level (`src/catalogue/levels.ts`).
Last, `scripts/check-seo.mjs` reads the finished HTML and stops the build if two
pages share an h1 or a title, a canonical address is wrong, or a link leads to
an address without HTML of its own.

The text uses British spelling. Titles and descriptions are in
`src/seo/pageSeo.ts`. A new page needs an entry there and in
`src/entry-prerender.tsx`; a new section whose items have their own addresses
also needs a rewrite in `vercel.json`.

The build starts with `scripts/content-dates.mjs`, which writes the day each
page's content last changed to `src/seo/dates.json`, from git blame. Commit that
file with your change: Vercel builds without the full history and uses it as it
is. A new content file needs a rule in the script, or its pages get no date.

`npm test` checks the Python examples in the cheat sheet, lessons and Idiomatic
Python guide: it runs them and compares the results with what the pages say. It
needs Python 3.15 or later. A block that can't run there gets a `noRun` reason
in its content file. CI runs all three on every pull request.

`npm run check-prices` compares the cloud prices in `src/explorer/pricing.ts`
with the providers' live lists, and says when a newer model or machine is on
sale. Add `-- aws` for one cloud, or `-- --write` to save the new prices and
dates. GitHub runs it every Monday (`.github/workflows/prices.yml`), and a
failed run means a price needs a look.

Each topic can set `python_version`, `verified` and `last_reviewed` (see
`src/data/contentMeta.ts`). Set `verified: true` only after its examples ran.

The Practice tab runs code with [Pyodide](https://pyodide.org) in a Web Worker
(`public/py/worker.js`). Its files are served from this site and load only when
someone presses "Run in browser".

## Licences

- **Source code:** [MIT License](LICENSE).
- **Lessons and content** (cheat sheet, Idiomatic Python guide, course text,
  explorer explanations and challenges, and their code examples):
  [CC0 1.0 Universal](LICENSE-CONTENT). You can reuse them for any purpose
  without asking or giving credit.
- **Not covered by either licence:** the PyClan name, crest, Sett mark and
  sound logo (see [brand-kit](brand-kit/README.md)), product names such as Python, Google Cloud, AWS, Azure, SAP and Infor, and third-party fonts and libraries, which keep their own licences.
