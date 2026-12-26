# PyClan

Learn how software works by doing. PyClan teaches Python, Git, cloud, AI agents
and business systems such as SAP. Code runs in your browser, and you can run,
break and repair whole systems.

It is free and open source. There is no account, no ads, no tracking and no
backend.

**[Open PyClan](https://www.pyclan.org)** ·
[Start the learning path](https://www.pyclan.org/learning-path) ·
[Report a problem](https://github.com/Mahath-M-U/pyclan/issues)

> Most of the content was written with AI and may contain mistakes. Check the
> official documentation before you rely on it.

## What you can learn

| Area | What is there | Start here |
| --- | --- | --- |
| Python | A cheat sheet, an Idiomatic Python guide and short courses. Every example runs in your browser. | [/cheatsheet](https://www.pyclan.org/cheatsheet), [/learn](https://www.pyclan.org/learn) |
| Learning path | Guided lessons built from what you plan to learn, with a progress score of 100 PyXP that stays in your browser. | [/learning-path](https://www.pyclan.org/learning-path) |
| Git | Practice stories with a terminal and a picture of your branches. | [/git](https://www.pyclan.org/git) |
| Cloud | Explorers for Google Cloud, AWS and Azure: design a system on a canvas, send requests through it and see what breaks. A separate page compares the three. | [/gcp](https://www.pyclan.org/gcp), [/compare](https://www.pyclan.org/compare) |
| AI engineering | How models, retrieval (RAG), tools and agents work, with moving diagrams, ready-made agents and agent skills. | [/agentic](https://www.pyclan.org/agentic), [/agents](https://www.pyclan.org/agents) |
| Business systems | SAP S/4HANA and Infor LN processes such as order to cash and procure to pay, each with a diagram and edge cases, plus integration designs and blueprints. | [/sap](https://www.pyclan.org/sap), [/integration](https://www.pyclan.org/integration) |
| Sign-in and access | OAuth, OpenID Connect, tokens and keys, message by message, with attacks to try. | [/auth](https://www.pyclan.org/auth) |
| Certification prep | Hands-on labs for cloud and ERP exams, mapped to the official exam guides. They are practice, not a promise about the exam. | Each platform's explorer |
| Glossary | Every term the site uses, in plain words. | [/glossary](https://www.pyclan.org/glossary) |

### How a lesson works

Every lesson in the learning path goes through the same five steps:

1. **Understand:** what the system is for, with a diagram and a worked example.
2. **Observe:** run it once and follow each stage.
3. **Build:** put it together yourself.
4. **Experiment:** change one thing, or take a part out, and see what happens.
5. **Verify:** short questions to check what you learned.

## Run it on your computer

You need [Node.js](https://nodejs.org) 24 and npm. CI uses Node 24, and 22.18
or later also works. Python 3.15 or later is only needed for `npm test`.

```bash
git clone https://github.com/Mahath-M-U/pyclan.git
cd pyclan
npm ci
npm run dev
```

Then open the address that Vite prints, usually <http://localhost:5173>.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site locally and reloads it when you save a file. |
| `npm run build` | Type-checks and builds the site into `dist/`, then checks it (see below). |
| `npm run preview` | Serves the finished build from `dist/`. |
| `npm run lint` | Runs the linter, [oxlint](https://oxc.rs). |
| `npm test` | Runs the Python examples on the site and compares their output with what the pages say. |
| `npm run check-prices` | Compares the cloud prices in `src/explorer/pricing.ts` with the providers' live price lists. |

## How the project is laid out

| Folder | What is in it |
| --- | --- |
| `src/path/` | The learning path: lessons, their tasks and the workspaces they run in. |
| `src/platforms/`, `src/explorer/` | The Google Cloud, AWS and Azure explorers and the design canvas. |
| `src/sap/`, `src/infor/`, `src/process/` | The ERP explorers and their process diagrams. |
| `src/agentic/`, `src/agents/` | The AI engineering section and the ready-made agents. |
| `src/catalogue/` | The list of every topic on the `/learn` page. |
| `src/seo/` | Page titles, descriptions and structured data. |
| `public/py/` | The Web Worker that runs Python in the browser with [Pyodide](https://pyodide.org). Its files load only when someone presses Run. |
| `scripts/` | The build, prerender and check scripts. |
| `brand-kit/` | The PyClan crest and marks. See its [README](brand-kit/README.md). |

## What the build checks

`npm run build` does more than bundle the site. It makes every page readable
without JavaScript, for search engines, and stops on mistakes:

- **Prerender:** writes each page as its own HTML file with its title,
  description, structured data and content (`scripts/prerender.mjs`), plus
  `sitemap.xml`, `llms.txt` and `llms-topics.txt`.
- **Every page is listed:** the build stops if a page is missing from the
  `/learn` list (`src/catalogue/build.ts`).
- **Search checks:** the build stops if a page has no single h1, has no 40 to
  60 word lead (`src/seo/leads.ts`), or a topic has no level
  (`src/catalogue/levels.ts`). `scripts/check-seo.mjs` then stops it if two
  pages share an h1 or a title, a canonical address is wrong, or a link leads
  nowhere.
- **Content dates:** `scripts/content-dates.mjs` writes the day each page last
  changed to `src/seo/dates.json`, from git blame. Commit that file with your
  change, because Vercel builds without the full history.
- **Security policy:** `scripts/check-csp.mjs` checks the inline scripts in the
  build against the Content Security Policy.

## Contributing

Fixes and new lessons are welcome.

1. Fork the repository and make a branch.
2. Make your change, then run `npm run lint`, `npm run build` and, if you
   changed Python examples, `npm test`.
3. Open a pull request. CI runs the linter, the build and the Python examples on
   every pull request.

These conventions keep the site consistent:

- **Writing:** British spelling, short sentences and plain words. Explain every
  term the first time it appears, for someone in their first job.
- **A new page** needs an entry in `src/seo/pageSeo.ts`,
  `src/entry-prerender.tsx` and the `/learn` list in `src/catalogue/build.ts`.
  A new section whose items have their own addresses also needs a rewrite in
  `vercel.json`.
- **Python examples** that cannot run in the test get a `noRun` reason in their
  content file. Set `verified: true` on a topic only after its examples ran
  (see `src/data/contentMeta.ts`).
- **Prices** always carry their source and the date they were checked.
  `npm run check-prices -- --write` saves new prices and dates, and GitHub runs
  the check every Monday.
- **Certification content** follows the official exam guides, with original
  questions only.

If you find a security problem, please follow [SECURITY.md](SECURITY.md) and
keep the details out of public issues.

## Licences

- **Source code:** [MIT License](LICENSE).
- **Lessons and content** (cheat sheet, Idiomatic Python guide, course text,
  explorer explanations and challenges, and their code examples):
  [CC0 1.0 Universal](LICENSE-CONTENT). You can reuse them for any purpose
  without asking or giving credit.
- **Not covered by either licence:** the PyClan name, crest, Sett mark and
  sound logo (see the [brand kit](brand-kit/README.md)), product names such as
  Python, Google Cloud, AWS, Azure, SAP and Infor, and third-party fonts and
  libraries, which keep their own licences.
