/**
 * Starter legal pages for a static, open-source learning site with no
 * backend and no data collection. They describe what the code actually
 * does. They are templates, not legal advice: have them reviewed if
 * PyClan ever collects personal data, adds accounts or charges money.
 */

export type LegalPageId = 'privacy' | 'cookies' | 'terms' | 'copyright' | 'trademarks' | 'accessibility'

export interface LegalSection {
  heading: string
  paragraphs?: string[]
  list?: string[]
}

export interface LegalPage {
  id: LegalPageId
  title: string
  summary: string
  sections: LegalSection[]
}

export const LAST_UPDATED = '23 December 2026'
export const REPO_URL = 'https://github.com/Mahath-M-U/pyclan'
export const ISSUES_URL = `${REPO_URL}/issues`

export const legalPages: Record<LegalPageId, LegalPage> = {
  accessibility: {
    id: 'accessibility',
    title: 'Accessibility',
    summary: 'PyClan aims to meet WCAG 2.1 level AA, so everyone can learn here. It has not been independently audited.',
    sections: [
      {
        heading: 'Our goal',
        paragraphs: [
          'PyClan aims to meet the Web Content Accessibility Guidelines (WCAG) 2.1 at level AA. This is a goal, not a claim of conformance: the site has not had an independent accessibility audit, and some parts may fall short.',
        ],
      },
      {
        heading: 'What we design for',
        list: [
          'Text colours are chosen to meet the WCAG AA contrast minimum of 4.5:1 in both the light and dark theme.',
          'Pages are built to work with a keyboard, with a visible focus outline and a "Skip to content" link.',
          'Pages use headings, landmarks and labels so screen readers can navigate them.',
          'Animations switch off when your device asks for reduced motion.',
          'Layouts are designed to reflow down to 320 pixel wide screens without sideways scrolling.',
        ],
      },
      {
        heading: 'Known gaps',
        paragraphs: [
          'Code samples on course cards are decorative previews and are hidden from screen readers; the course title and summary carry the same information. The cheat sheet code blocks are readable text.',
          'The Google Cloud simulator’s canvas is visual. Every action on it also works without a mouse: add components with their + buttons, move a selected component with the arrow keys, connect with “Connect to…”, and read each run as a text list of steps, logs and costs.',
        ],
      },
      {
        heading: 'Tell us about a barrier',
        paragraphs: [
          'If something on PyClan is hard to use with your setup, please open an issue on the GitHub repository and describe the page and what happened.',
        ],
      },
    ],
  },
  privacy: {
    id: 'privacy',
    title: 'Privacy policy',
    summary: 'PyClan does not collect, store or sell any personal data.',
    sections: [
      {
        heading: 'What PyClan is',
        paragraphs: [
          'PyClan is a free, open-source website for learning Python. It is a static front end: there is no PyClan server, database, user account or sign-in.',
        ],
      },
      {
        heading: 'Data we collect',
        paragraphs: [
          'None. PyClan has no forms, no analytics, no advertising and no tracking scripts, and it sends nothing about you to us or to anyone else.',
        ],
      },
      {
        heading: 'Data kept in your own browser',
        paragraphs: [
          'If you switch between the light and dark theme, that choice is saved in your browser’s local storage under the key "pyclan:theme", so it is still there next time. It never leaves your device, and we cannot see it.',
          'On the learning path, the topics you plan to learn and what you have done (steps ticked, questions answered right and practice pages opened) are saved the same way under the key "pyclan:path". The parts of each lesson that you finish are saved under the key "pyclan:lessons". Your PyXP score is worked out from both in your browser. They never leave your device either.',
          'To remove your progress, use “Clear my progress” on the PyXP score tab. To remove everything, clear this site’s data in your browser settings.',
        ],
      },
      {
        heading: 'Hosting',
        paragraphs: [
          'The site is hosted by Vercel. Like any web host, Vercel may keep standard server access logs, such as IP address, browser type and the time of a request, to deliver the site and keep it secure. PyClan does not access or use these logs. See Vercel’s own privacy policy for details.',
          'Fonts are bundled with the site, so no request is made to a third-party font service.',
          'The Python that runs practice code in your browser is also served from this site. It is downloaded only when you press “Run in browser”, and the code you type stays on your device.',
        ],
      },
      {
        heading: 'Links to other sites',
        paragraphs: [
          'Some pages link to other websites, such as GitHub. Their own privacy policies apply once you leave PyClan.',
        ],
      },
      {
        heading: 'Children',
        paragraphs: ['PyClan collects no data from anyone, including children.'],
      },
      {
        heading: 'Changes and contact',
        paragraphs: [
          'If this policy changes, the new version will be posted here with a new date. Questions can be raised as an issue on the PyClan GitHub repository.',
        ],
      },
    ],
  },
  cookies: {
    id: 'cookies',
    title: 'Cookies and storage',
    summary: 'PyClan sets no cookies. It uses three local storage entries, to remember your theme, your learning path and the lessons you have done.',
    sections: [
      {
        heading: 'Cookies',
        paragraphs: ['PyClan does not set any cookies, first-party or third-party, so there is no cookie banner.'],
      },
      {
        heading: 'Local storage',
        list: [
          '"pyclan:theme": "light" or "dark", only if you used the theme switch. Without it, PyClan follows your device setting.',
          '"pyclan:path": the topics in your learning plan and what you have done on the learning path. It is saved once you answer or close the question about what you plan to learn. Your PyXP score is worked out from it and the next entry.',
          '"pyclan:lessons": the parts of each lesson that you marked as done or answered right. It is saved the first time you finish a part.',
          'All three are strictly functional, kept only on your device and never sent anywhere.',
        ],
      },
      {
        heading: 'How to clear it',
        paragraphs: ['Clear this site’s data in your browser’s settings. PyClan works the same without it, but your learning path and lessons start again.'],
      },
    ],
  },
  terms: {
    id: 'terms',
    title: 'Terms of use',
    summary: 'PyClan is free to use for learning. Content is provided as is.',
    sections: [
      {
        heading: 'Using PyClan',
        paragraphs: [
          'PyClan is free and needs no account. Its source code is open source under the MIT License, and its lessons and other content are dedicated to the public domain under CC0 1.0, so you may read, copy, change and reuse both, in your own projects too. The Copyright page has the details.',
        ],
      },
      {
        heading: 'AI-generated content',
        paragraphs: [
          'Most of the content on PyClan is generated by AI. It can contain mistakes, outdated details or oversimplifications, even where it links to official documentation.',
          'Always check the official documentation before relying on anything here, especially for production systems, security settings, prices or limits.',
        ],
      },
      {
        heading: 'Educational content, provided as is',
        paragraphs: [
          'Lessons, cheat sheets and examples are for learning. We work to keep them accurate, but they are provided "as is", without warranty of any kind. Check anything important against the official documentation before relying on it in production.',
        ],
      },
      {
        heading: 'Simulations and sample data',
        paragraphs: [
          'Interactive explorers, such as the planned Google Cloud and SAP pages, use invented sample data and simplified behaviour. They are not connected to any real cloud account or business system, and they do not reflect official pricing, limits or guarantees.',
        ],
      },
      {
        heading: 'Limitation of liability',
        paragraphs: [
          'To the extent the law allows, PyClan and its contributors are not liable for any loss arising from use of the site or its content.',
        ],
      },
      {
        heading: 'Changes',
        paragraphs: ['These terms may be updated; the date at the top shows the latest version.'],
      },
    ],
  },
  trademarks: {
    id: 'trademarks',
    title: 'Trademarks and affiliations',
    summary: 'Names and logos of other companies and projects belong to their owners. PyClan is not affiliated with them.',
    sections: [
      {
        heading: 'Trademarks',
        list: [
          '"Python" and the Python logos are trademarks or registered trademarks of the Python Software Foundation.',
          'Google Cloud and GCP are trademarks of Google LLC.',
          'Amazon Web Services, AWS and the names of AWS services are trademarks of Amazon.com, Inc. or its affiliates.',
          'Microsoft, Azure and the names of Azure services are trademarks of the Microsoft group of companies.',
          'SAP is a trademark or registered trademark of SAP SE in Germany and other countries.',
          'Infor and Infor LN are trademarks or registered trademarks of Infor or its affiliates.',
          'Git is a trademark of Software Freedom Conservancy. GitHub is a trademark of GitHub, Inc. Vercel is a trademark of Vercel Inc.',
          'All other names are the property of their respective owners.',
        ],
      },
      {
        heading: 'No affiliation',
        paragraphs: [
          'PyClan is an independent learning project. It is not affiliated with, sponsored by or endorsed by the Python Software Foundation, Google LLC, Amazon.com, Inc. or its affiliates, Microsoft Corporation, SAP SE, Infor or any other company named on this site.',
        ],
      },
      {
        heading: 'Why these names appear',
        paragraphs: [
          'PyClan names products and platforms only to teach how they work. Explorers and simulations describe publicly documented behaviour and use invented sample data. They are not official training material from any of these companies.',
          'Products are shown by name with generic open-source icons from Lucide (ISC License). PyClan does not use the SAP logo or official cloud product icons. Google offers its icons for architecture diagrams but publishes no licence terms for them. AWS allows its Architecture Icons in architecture diagrams, whitepapers, presentations, data sheets and posters, but does not mention websites. Microsoft permits its Azure architecture icons in architectural diagrams, training materials and documentation, but its icon download could not be reached when the Azure explorer was built. So PyClan uses open icons for every platform for now.',
          'New platforms added to PyClan will be listed on this page.',
        ],
      },
    ],
  },
  copyright: {
    id: 'copyright',
    title: 'Copyright',
    summary: 'How PyClan’s content was made, how the code and content are licensed, and credited third-party assets.',
    sections: [
      {
        heading: 'Copyright',
        paragraphs: [
          'Most of PyClan’s content, including lessons, the cheat sheet, code examples, explanations and simulations, was generated with AI tools. Topic lists were guided by common beginner references, but their text and code were not copied.',
        ],
      },
      {
        heading: 'Licences',
        list: [
          'Source code: the MIT License. You may use, copy, change and share the code, including in your own projects, as long as the copyright and licence notice stay with copies. The full text is in the LICENSE file on GitHub.',
          'Lessons and content: CC0 1.0 Universal. This covers the cheat sheet, the Idiomatic Python guide, course descriptions, the cloud explorers’ explanations and challenges, and the code examples in them. To the extent possible under law, all copyright and related rights in this content are waived, so you can reuse it for any purpose without asking or giving credit. The full text is in the LICENSE-CONTENT file on GitHub.',
          'CC0 is used for content because much of it was generated by AI, and it may not be clear whether copyright applies to it. CC0 waives whatever rights exist, so the answer does not change what you may do.',
        ],
      },
      {
        heading: 'What the licences do not cover',
        list: [
          'The PyClan name, crest, Sett mark and sound logo, which identify the project.',
          'Product names such as Python, Google Cloud, AWS, Azure and SAP, which belong to their owners (see the Trademarks and affiliations page).',
          'Third-party fonts and libraries, which keep their own licences (listed below).',
        ],
      },
      {
        heading: 'Third-party assets',
        list: [
          'IBM Plex Sans and IBM Plex Mono fonts, licensed under the SIL Open Font License 1.1, bundled via Fontsource.',
          'React and Vite, under the MIT License.',
          'Pyodide, which runs practice code in the browser, under the Mozilla Public License 2.0 (source at github.com/pyodide/pyodide). It includes Python, under the PSF License.',
          'Lucide icons, under the ISC License, used for the cloud explorers’ component icons.',
        ],
      },
      {
        heading: 'Reporting a concern',
        paragraphs: [
          'If you believe something on PyClan infringes your rights, please open an issue on the GitHub repository with the details, and it will be reviewed and removed if needed.',
        ],
      },
    ],
  },
}
