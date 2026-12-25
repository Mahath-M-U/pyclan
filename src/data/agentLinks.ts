import { SITE } from '../lib/markdown'
import type { InstallItem } from '../lib/agentInstall'
import type { AgentSkill } from './agentSkills'
import { REPO_URL } from '../config/site'
import type { Agent } from '../agents/data'

/** Official documentation for what each of PyClan's own skills and agents is about: [label, address]. */
export type DocLink = [string, string]

const REVIEW: DocLink = ['Google’s code review guide', 'https://google.github.io/eng-practices/review/']
const PYTEST: DocLink = ['pytest', 'https://docs.pytest.org/en/stable/']
const OWASP: DocLink = ['OWASP Cheat Sheets', 'https://cheatsheetseries.owasp.org/']
const GIT: DocLink = ['Pro Git book', 'https://git-scm.com/book/en/v2']
const UV: DocLink = ['uv', 'https://docs.astral.sh/uv/']

const DOCS: Record<string, DocLink[]> = {
  'skill/python-project-conventions': [['Writing pyproject.toml', 'https://packaging.python.org/en/latest/guides/writing-pyproject-toml/'], UV, ['Ruff', 'https://docs.astral.sh/ruff/']],
  'skill/fastapi-service': [['FastAPI', 'https://fastapi.tiangolo.com/']],
  'skill/pydantic-models': [['Pydantic', 'https://docs.pydantic.dev/latest/']],
  'skill/pytest-testing': [PYTEST],
  'skill/sqlalchemy-database': [['SQLAlchemy', 'https://docs.sqlalchemy.org/en/20/'], ['Alembic', 'https://alembic.sqlalchemy.org/en/latest/']],
  'skill/python-security': [OWASP],
  'skill/async-python': [['Python asyncio', 'https://docs.python.org/3/library/asyncio.html']],
  'skill/python-logging': [['Python logging guide', 'https://docs.python.org/3/howto/logging.html']],
  'skill/code-review': [REVIEW],
  'skill/dockerize-python': [['Docker build best practices', 'https://docs.docker.com/build/building/best-practices/']],
  'skill/llm-app-python': [['Claude API', 'https://platform.claude.com/docs/en/home'], ['OpenAI API', 'https://platform.openai.com/docs/overview']],
  'skill/git-commits-prs': [GIT],
  'skill/cli-tools': [['Python argparse', 'https://docs.python.org/3/library/argparse.html']],
  'agent/code-reviewer': [REVIEW],
  'agent/test-writer': [PYTEST],
  'agent/debugger': [['Python debugger (pdb)', 'https://docs.python.org/3/library/pdb.html']],
  'agent/security-reviewer': [OWASP],
  'agent/docs-writer': [['Diátaxis documentation guide', 'https://diataxis.fr/']],
  'agent/dependency-upgrader': [UV],
  'agent/pr-describer': [GIT],
  'agent/incident-investigator': [['Google’s incident response guide', 'https://sre.google/workbook/incident-response/']],
}

export const docsFor = (kind: InstallItem['kind'], id: string): DocLink[] => DOCS[`${kind}/${id}`] ?? []

/** Where the build publishes each skill's file, in a folder named after it as the Agent Skills layout has it. */
export const skillFilePath = (id: string) => `/skills/${id}/SKILL.md`

/** Where the build publishes the subagent file of an agent that has one. */
export const agentFilePath = (id: string) => `/agents/${id}.md`

export const SKILLS_ON_GITHUB = `${REPO_URL}/blob/main/src/data/agentSkills.ts`
export const AGENTS_ON_GITHUB = `${REPO_URL}/blob/main/src/agents/data.ts`

export const skillInstall = (s: AgentSkill): InstallItem => ({ kind: 'skill', name: s.id, source: `${SITE}/skills/${s.id}`, from: { url: SITE + skillFilePath(s.id) } })
export const agentInstall = (a: Agent): InstallItem => ({ kind: 'agent', name: a.id, source: `${SITE}/agents/${a.id}`, from: { url: SITE + agentFilePath(a.id) } })
