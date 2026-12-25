import { TRAFFIC_LEVELS, monthlyCost } from '../explorer/pricing'
import type { PlatformKey } from '../explorer/pricing'
import type { ComponentInfo } from '../explorer/platform'
import type { Kind } from '../explorer/types'
import { CATALOG as AWS } from '../platforms/aws/catalog'
import { CATALOG as AZURE } from '../platforms/azure/catalog'
import { CATALOG as GCP } from '../platforms/gcp/catalog'

/**
 * The services the Compare page sets side by side. They are the explorers'
 * own, except where the closest match to the other clouds is a service the
 * explorers do not simulate: the AWS explorer teaches Athena, but the match
 * for BigQuery and Fabric Warehouse is Redshift, and Azure has three managed
 * relational databases where the explorer runs PostgreSQL.
 */

const L = 'https://learn.microsoft.com/en-us/azure'

const REDSHIFT: ComponentInfo = {
  ...AWS.bigquery,
  name: 'Amazon Redshift',
  glyph: 'RS',
  summary: 'Managed data warehouse for SQL over large datasets, serverless or on clusters you size. For occasional SQL over files in S3, Amazon Athena is the serverless option.',
  bestFor: ['Reporting and dashboards that query the same data all day', 'Joins over large tables, with files in S3 through Redshift Spectrum'],
  avoidWhen: ['Small, frequent transactional reads and writes, which suit RDS or DynamoDB', 'A few queries now and then over files in S3, which suit Athena'],
  keyChoices: [{ name: 'Serverless or provisioned', detail: 'Serverless scales by itself and bills only while queries run; a provisioned cluster has nodes you choose and pay for by the hour.' }],
  gotchas: ['Redshift Spectrum queries on a provisioned cluster are billed by data scanned, on top of the cluster.'],
  scope: 'Regional',
  pricingModel: 'Per RPU-hour (serverless) or per node hour (provisioned), plus storage',
  docs: [
    { label: 'What is Amazon Redshift?', url: 'https://docs.aws.amazon.com/redshift/latest/mgmt/welcome.html' },
    { label: 'Amazon Redshift pricing', url: 'https://aws.amazon.com/redshift/pricing/' },
    { label: 'What is Amazon Athena?', url: 'https://docs.aws.amazon.com/athena/latest/ug/what-is.html' },
  ],
}

const AZURE_SQL: ComponentInfo = {
  ...AZURE.sql,
  name: 'Azure SQL Database, PostgreSQL and MySQL',
  glyph: 'SQL',
  summary: 'Three managed services: Azure SQL Database for the SQL Server engine, Azure Database for PostgreSQL and Azure Database for MySQL. Each can keep a standby in another zone.',
  bestFor: ['Azure SQL Database: apps built for SQL Server', 'Azure Database for PostgreSQL or MySQL: apps built for those open-source engines'],
  keyChoices: [
    { name: 'Engine', detail: 'The engine decides the service: SQL Server, PostgreSQL or MySQL.' },
    ...AZURE.sql.keyChoices,
  ],
  gotchas: ['Each engine is a separate service with its own tiers and limits.', 'Without zone redundancy the database lives in one zone.'],
  scope: 'One zone, or several with zone redundancy',
  pricingModel: 'Per vCore hour and per GB of storage; Azure SQL Database also has a serverless and a DTU option',
  docs: [
    { label: 'What is Azure SQL Database?', url: `${L}/azure-sql/database/sql-database-paas-overview` },
    ...AZURE.sql.docs,
    { label: 'What is Azure Database for MySQL?', url: `${L}/mysql/flexible-server/overview` },
  ],
}

export const COMPARED: Record<PlatformKey, Record<Kind, ComponentInfo>> = {
  gcp: GCP,
  aws: { ...AWS, bigquery: REDSHIFT },
  azure: { ...AZURE, sql: AZURE_SQL },
}

/** The names for one job, as titles and lists show them. */
export const comparedNames = (k: Kind) => ({ aws: COMPARED.aws[k].name, azure: COMPARED.azure[k].name, gcp: COMPARED.gcp[k].name })

/** The explorer page of a service, with the name it has there when that differs. */
export const explorerPage = (p: PlatformKey, k: Kind) => ({
  href: `/${p}/learn/${k}`,
  label: p === 'aws' && k === 'bigquery' ? `Explore ${AWS.bigquery.name}, the serverless option` : p === 'azure' && k === 'sql' ? `Explore ${AZURE.sql.name}` : 'Explore component',
})

/** False when the explorers do not cover the service, so its name must not link to another one. */
export const isExplored = (p: PlatformKey, k: Kind) => !(p === 'aws' && k === 'bigquery')

/** The services the prices are for: the explorers' own. */
export const pricedNames = (k: Kind) => ({ aws: AWS[k].name, azure: AZURE[k].name, gcp: GCP[k].name })

/** True when at least one cloud has a recorded price for the job. */
export const hasPrice = (k: Kind) => (['gcp', 'aws', 'azure'] as const).some((p) => monthlyCost(p, k, TRAFFIC_LEVELS[0]).status !== 'none')
