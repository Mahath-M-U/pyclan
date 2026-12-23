import type { PlatformSdk } from './types'

/**
 * SAP’s Python libraries.
 *
 * SAP publishes Python libraries for SAP HANA Cloud and for the generative AI
 * hub in SAP AI Core. Business modules are reached through OData APIs, for
 * which SAP has no Python SDK. Every call below was checked against the
 * installed libraries (see scripts/check-sdk.py).
 * Content was generated with AI; check the linked docs before relying on it.
 */

const pkg = (name: string) => ({ label: name, url: `https://pypi.org/project/${name}/` })

export const SAP_SDK: PlatformSdk = {
  intro:
    'SAP publishes two Python libraries that matter here: hdbcli, the SAP HANA client, and the SAP Cloud SDK for AI, which calls models through the generative AI hub in SAP AI Core. Business modules such as Finance or Sourcing are reached through their OData APIs, and SAP has no Python SDK for those.',
  checkedWith: 'Calls checked against the libraries on PyPI on 23 December 2026.',
  setup: [
    {
      title: 'Create a virtual environment',
      body: 'Keep each project’s libraries apart.',
      code: 'python3 -m venv .venv\nsource .venv/bin/activate',
      shell: true,
    },
    {
      title: 'Keep credentials out of code',
      body: 'Read database users and AI Core service keys from environment variables or a secret store. On SAP BTP, bind the service to your app so the keys arrive in its environment.',
      code: 'import os\n\nhana_user = os.environ["HANA_USER"]\nhana_password = os.environ["HANA_PASSWORD"]',
    },
  ],
  gaps: [
    {
      kinds: ['fi', 'mm', 'sd', 'other'],
      names: ['Finance, Sourcing, Sales and the other business modules'],
      reason:
        'They are reached through OData and SOAP APIs listed on the SAP Business Accelerator Hub. SAP has no Python SDK for them; its Cloud SDK for these APIs is for Java and JavaScript.',
    },
  ],
  guides: [
    {
      kind: 'hana',
      title: 'SAP HANA Cloud',
      packages: [pkg('hdbcli')],
      summary: 'Connect to SAP HANA Cloud over TLS and run a parameterised query.',
      steps: [
        { title: 'Install', body: 'hdbcli is SAP’s own HANA client for Python.', code: 'pip install hdbcli', shell: true },
        {
          title: 'Connect over TLS',
          body: 'HANA Cloud listens on port 443 and only accepts encrypted connections. Allow your app’s IP addresses in the instance’s settings.',
          code: 'import os\nfrom hdbcli import dbapi\n\nconn = dbapi.connect(\n    address="abc123.hana.prod-eu10.hanacloud.ondemand.com",\n    port=443,\n    user=os.environ["HANA_USER"],\n    password=os.environ["HANA_PASSWORD"],\n    encrypt=True,\n    sslValidateCertificate=True,\n)',
        },
        {
          title: 'Query with parameters',
          body: 'Question marks are filled from the parameters, which stops SQL injection.',
          code: 'cursor = conn.cursor()\ncursor.execute(\n    "SELECT SUPPLIER, SUM(AMOUNT) FROM INVOICES WHERE COMPANY_CODE = ? GROUP BY SUPPLIER",\n    ("1000",),\n)\nfor supplier, amount in cursor.fetchall():\n    print(supplier, amount)\ncursor.close()\nconn.close()',
        },
      ],
      docs: [
        { label: 'hdbcli on PyPI', url: 'https://pypi.org/project/hdbcli/' },
        { label: 'SAP HANA Client Interface Programming Reference', url: 'https://help.sap.com/docs/SAP_HANA_CLIENT' },
      ],
      checks: ['hdbcli.dbapi.connect'],
    },
    {
      kind: 'btp',
      title: 'SAP AI Core (generative AI hub)',
      packages: [pkg('sap-ai-sdk-gen')],
      summary: 'Ask a model through the generative AI hub’s orchestration service, with a prompt template.',
      steps: [
        { title: 'Install', body: 'The SAP Cloud SDK for AI.', code: 'pip install sap-ai-sdk-gen', shell: true },
        {
          title: 'Give the SDK your AI Core service key',
          body: 'The SDK reads these variables, taken from the AI Core service key. The resource group decides which deployments you can use.',
          code: 'export AICORE_CLIENT_ID=...\nexport AICORE_CLIENT_SECRET=...\nexport AICORE_AUTH_URL=https://my-subaccount.authentication.eu10.hana.ondemand.com\nexport AICORE_BASE_URL=https://api.ai.prod.eu-central-1.aws.ml.hana.ondemand.com/v2\nexport AICORE_RESOURCE_GROUP=default',
          shell: true,
        },
        {
          title: 'Run a prompt template',
          body: 'Orchestration fills the template, calls the model and can add content filtering and data masking on the way. Pick a model name your orchestration deployment offers.',
          code: 'from gen_ai_hub.orchestration_v2 import (\n    LLMModelDetails,\n    ModuleConfig,\n    OrchestrationConfig,\n    OrchestrationService,\n    PromptTemplatingModuleConfig,\n    SystemMessage,\n    Template,\n    UserMessage,\n)\n\nconfig = OrchestrationConfig(\n    modules=ModuleConfig(\n        prompt_templating=PromptTemplatingModuleConfig(\n            prompt=Template(template=[\n                SystemMessage(content="You explain SAP finance terms simply."),\n                UserMessage(content="{{?question}}"),\n            ]),\n            model=LLMModelDetails(name="gpt-6-luna"),\n        ),\n    ),\n)\nservice = OrchestrationService(config=config)\nresult = service.run(placeholder_values={"question": "What is GR/IR clearing?"})\nprint(result.final_result.choices[0].message.content)',
        },
      ],
      docs: [
        { label: 'SAP Cloud SDK for AI (Python)', url: 'https://pypi.org/project/sap-ai-sdk-gen/' },
        { label: 'Orchestration Service V2 API (Python)', url: 'https://help.sap.com/doc/generative-ai-hub-sdk/CLOUD/en-US/_reference/orchestration-service2.html' },
        { label: 'Generative AI hub in SAP AI Core', url: 'https://help.sap.com/docs/sap-ai-core/sap-ai-core-service-guide/generative-ai-hub-in-sap-ai-core' },
      ],
      checks: [
        'gen_ai_hub.orchestration_v2.OrchestrationConfig(modules)',
        'gen_ai_hub.orchestration_v2.ModuleConfig(prompt_templating)',
        'gen_ai_hub.orchestration_v2.PromptTemplatingModuleConfig(prompt,model)',
        'gen_ai_hub.orchestration_v2.Template(template)',
        'gen_ai_hub.orchestration_v2.LLMModelDetails(name)',
        'gen_ai_hub.orchestration_v2.SystemMessage(content)',
        'gen_ai_hub.orchestration_v2.UserMessage(content)',
        'gen_ai_hub.orchestration_v2.OrchestrationService(config)',
        'gen_ai_hub.orchestration_v2.OrchestrationService.run(placeholder_values)',
      ],
    },
  ],
}
