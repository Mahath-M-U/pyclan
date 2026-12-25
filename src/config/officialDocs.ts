/** The first place to check a page: the documentation its subject's own makers publish. By the first part of the address. */
const DOCS: Record<string, [label: string, url: string]> = {
  cheatsheet: ['Python documentation', 'https://docs.python.org/3/'],
  idioms: ['Python documentation', 'https://docs.python.org/3/'],
  git: ['Git documentation', 'https://git-scm.com/docs'],
  gcp: ['Google Cloud documentation', 'https://docs.cloud.google.com/docs'],
  aws: ['AWS documentation', 'https://docs.aws.amazon.com/'],
  azure: ['Azure documentation', 'https://learn.microsoft.com/en-us/azure/'],
  sap: ['SAP Help Portal', 'https://help.sap.com/docs'],
  infor: ['Infor documentation', 'https://docs.infor.com/'],
  auth: ['OpenID Connect specification', 'https://openid.net/specs/openid-connect-core-1_0.html'],
  agentic: ['MCP documentation', 'https://modelcontextprotocol.io'],
  skills: ['Agent Skills specification', 'https://agentskills.io'],
  agents: ['Claude Code subagents guide', 'https://code.claude.com/docs/en/sub-agents'],
}

/** For a path such as "/git/readme-typo". Pages about many products have none: they link to the sources of each item. */
export function officialDocs(path: string): [label: string, url: string] | undefined {
  const [, first, second] = path.split('/')
  // /learn/<slug> is a Python course, and /learn/<area>/<item> a lesson of that area.
  return first === 'learn' ? (second ? (DOCS[second] ?? DOCS.cheatsheet) : undefined) : DOCS[first]
}
