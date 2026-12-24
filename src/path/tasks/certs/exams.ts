/**
 * The exams the certification lessons prepare for, from the official guides as
 * read in December 2026. Vendors change these pages without notice: check the
 * guide before you book. `objectives` names the items of the guide that lessons
 * point to, by their number in it.
 */
export interface Exam {
  code: string
  name: string
  vendor: string
  level: 'Associate' | 'Professional' | 'Expert' | 'Consultant'
  /** Format as the vendor states it. Left out where the official page does not say. */
  format: string
  guide: string
  /** The guide's sections with their share of the exam. */
  domains: [section: string, share: string][]
  objectives: Record<string, string>
  /** Set where PyClan could not read the vendor's detailed guide. */
  unverified?: string
}

export const EXAMS: Record<string, Exam> = {
  'SAA-C03': {
    code: 'SAA-C03', name: 'AWS Certified Solutions Architect – Associate', vendor: 'AWS', level: 'Associate',
    format: '50 scored and 15 unscored questions, multiple choice and multiple response; scaled score 100–1,000, pass at 720.',
    guide: 'https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html',
    domains: [['Design Secure Architectures', '30%'], ['Design Resilient Architectures', '26%'], ['Design High-Performing Architectures', '24%'], ['Design Cost-Optimized Architectures', '20%']],
    objectives: {
      '1.1': 'Design secure access to AWS resources', '1.2': 'Design secure workloads and applications', '1.3': 'Determine appropriate data security controls',
      '2.1': 'Design scalable and loosely coupled architectures', '2.2': 'Design highly available and/or fault-tolerant architectures',
      '3.1': 'Determine high-performing and/or scalable storage solutions', '3.2': 'Design high-performing and elastic compute solutions', '3.3': 'Determine high-performing database solutions', '3.4': 'Determine high-performing and/or scalable network architectures', '3.5': 'Determine high-performing data ingestion and transformation solutions',
      '4.1': 'Design cost-optimized storage solutions', '4.2': 'Design cost-optimized compute solutions', '4.3': 'Design cost-optimized database solutions', '4.4': 'Design cost-optimized network architectures',
    },
  },
  'SAP-C02': {
    code: 'SAP-C02', name: 'AWS Certified Solutions Architect – Professional', vendor: 'AWS', level: 'Professional',
    format: '65 scored questions plus unscored ones, multiple choice and multiple response; scaled score 100–1,000, pass at 750.',
    guide: 'https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-02/solutions-architect-professional-02.html',
    domains: [['Design Solutions for Organizational Complexity', '26%'], ['Design for New Solutions', '29%'], ['Continuous Improvement for Existing Solutions', '25%'], ['Accelerate Workload Migration and Modernization', '20%']],
    objectives: {
      '1.1': 'Architect network connectivity strategies', '1.2': 'Prescribe security controls', '1.3': 'Design reliable and resilient architectures', '1.4': 'Design a multi-account AWS environment', '1.5': 'Determine cost optimization and visibility strategies',
      '2.1': 'Design a deployment strategy to meet business requirements', '2.2': 'Design a solution to ensure business continuity', '2.3': 'Determine security controls based on requirements', '2.4': 'Design a strategy to meet reliability requirements', '2.5': 'Design a solution to meet performance objectives', '2.6': 'Determine a cost optimization strategy',
      '3.1': 'Improve overall operational excellence', '3.2': 'Improve security', '3.3': 'Improve performance', '3.4': 'Improve reliability', '3.5': 'Identify opportunities for cost optimizations',
      '4.1': 'Select existing workloads and processes for potential migration', '4.2': 'Determine the optimal migration approach', '4.3': 'Determine a new architecture for existing workloads', '4.4': 'Determine opportunities for modernization and enhancements',
    },
  },
  ACE: {
    code: 'ACE', name: 'Google Cloud Associate Cloud Engineer', vendor: 'Google Cloud', level: 'Associate',
    format: '2 hours, 50–60 multiple choice and multiple select questions.',
    guide: 'https://cloud.google.com/learn/certification/cloud-engineer',
    domains: [['Setting up a cloud solution environment', '~20%'], ['Planning and implementing a cloud solution', '~30%'], ['Ensuring successful operation of a cloud solution', '~30%'], ['Configuring access and security', '~20%']],
    objectives: {
      '1.1': 'Setting up cloud projects and accounts', '1.2': 'Managing billing configuration',
      '2.1': 'Planning and implementing compute resources', '2.2': 'Planning and implementing storage and data solutions', '2.3': 'Planning and implementing networking resources', '2.4': 'Planning and implementing resources through infrastructure as code',
      '3.1': 'Managing compute resources', '3.2': 'Managing storage and database solutions', '3.3': 'Managing networking resources', '3.4': 'Monitoring and logging',
      '4.1': 'Managing Identity and Access Management (IAM)', '4.2': 'Managing service accounts',
    },
  },
  PCA: {
    code: 'PCA', name: 'Google Cloud Professional Cloud Architect', vendor: 'Google Cloud', level: 'Professional',
    format: '2 hours, 50–60 multiple choice and multiple select questions; 20–30% are about two case studies shown beside the questions.',
    guide: 'https://cloud.google.com/learn/certification/cloud-architect',
    domains: [['Designing and planning a cloud solution architecture', '~25%'], ['Managing and provisioning a solution infrastructure', '~17.5%'], ['Designing for security and compliance', '~17.5%'], ['Analyzing and optimizing technical and business processes', '~15%'], ['Managing implementation', '~12.5%'], ['Ensuring solution and operations excellence', '~12.5%']],
    objectives: {
      '1.1': 'Designing a solution infrastructure that meets business requirements', '1.2': 'Designing a solution infrastructure that meets technical requirements', '1.3': 'Designing network, storage, and compute resources', '1.4': 'Creating a migration plan', '1.5': 'Envisioning future solution improvements',
      '2.1': 'Configuring network topologies', '2.2': 'Configuring individual storage systems', '2.3': 'Configuring compute systems',
      '3.1': 'Designing for security', '3.2': 'Designing for compliance',
      '4.1': 'Analyzing and defining technical processes', '4.2': 'Analyzing and defining business processes',
      '5.1': 'Advising development and operation teams', '5.2': 'Interacting with Google Cloud programmatically',
      '6.1': 'Operational excellence', '6.2': 'Observability', '6.3': 'Deployment and release management', '6.6': 'Production reliability',
    },
  },
  'AZ-104': {
    code: 'AZ-104', name: 'Microsoft Azure Administrator', vendor: 'Microsoft', level: 'Associate',
    format: 'Pass at 700 (scaled). Skills measured as of April 17, 2026.',
    guide: 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-104',
    domains: [['Manage Azure identities and governance', '20–25%'], ['Implement and manage storage', '15–20%'], ['Deploy and manage Azure compute resources', '20–25%'], ['Implement and manage virtual networking', '15–20%'], ['Monitor and maintain Azure resources', '10–15%']],
    objectives: {
      '1.1': 'Manage Microsoft Entra users and groups', '1.2': 'Manage access to Azure resources', '1.3': 'Manage Azure subscriptions and governance',
      '2.1': 'Configure access to storage', '2.2': 'Configure and manage storage accounts', '2.3': 'Configure Azure Files and Azure Blob Storage',
      '3.1': 'Automate deployment by using ARM templates or Bicep files', '3.2': 'Create and configure virtual machines', '3.3': 'Provision and manage containers', '3.4': 'Create and configure Azure App Service',
      '4.1': 'Configure and manage virtual networks', '4.2': 'Configure secure access to virtual networks', '4.3': 'Configure name resolution and load balancing',
      '5.1': 'Monitor resources in Azure', '5.2': 'Implement backup and recovery',
    },
  },
  'AZ-305': {
    code: 'AZ-305', name: 'Designing Microsoft Azure Infrastructure Solutions (Azure Solutions Architect Expert)', vendor: 'Microsoft', level: 'Expert',
    format: 'Pass at 700 (scaled). Skills measured as of April 17, 2026.',
    guide: 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-305',
    domains: [['Design identity, governance, and monitoring solutions', '25–30%'], ['Design data storage solutions', '20–25%'], ['Design business continuity solutions', '15–20%'], ['Design infrastructure solutions', '30–35%']],
    objectives: {
      '1.1': 'Design solutions for logging and monitoring', '1.2': 'Design authentication and authorization solutions', '1.3': 'Design governance',
      '2.1': 'Design data storage solutions for relational data', '2.2': 'Design data storage for semi-structured and unstructured data', '2.3': 'Design data integration',
      '3.1': 'Design solutions for backup and disaster recovery', '3.2': 'Design for high availability',
      '4.1': 'Design compute solutions', '4.2': 'Design an application architecture', '4.3': 'Design migrations', '4.4': 'Design network solutions',
    },
  },
  C_TS4FI: {
    code: 'C_TS4FI', name: 'SAP Certified – SAP S/4HANA Cloud Private Edition, Financial Accounting', vendor: 'SAP', level: 'Associate',
    format: 'A 3-hour system-based assessment: tasks in a practice system, not multiple choice. Pass at 60%.',
    guide: 'https://learning.sap.com/certifications/sap-certified-associate-sap-s-4hana-for-financial-accounting',
    domains: [['Accounts Payable', '21–30%'], ['Create a new Document Type', '11–20%'], ['Accounts Receivable', '≤10%'], ['Value adjustments for overdue receivables', '≤10%'], ['House bank, payment run configuration and execution', '≤10%'], ['Asset Accounting customizing, acquisition and depreciation', '≤10%'], ['Asset Accounting', '≤10%'], ['Establish a new company code', '≤10%'], ['General Ledger', '≤10%']],
    objectives: { AP: 'Accounts Payable', DT: 'Create a new Document Type', AR: 'Accounts Receivable', VA: 'Perform value adjustments for overdue receivables', PAY: 'Create a house bank, configure and execute the payment run', AA: 'Asset Accounting customizing, acquisition and depreciation postings', CC: 'Establish a new company code', GL: 'General Ledger' },
    unverified: 'SAP lists topic areas only. Menu paths and transaction codes here are written from general SAP knowledge and were not checked in a live system: check them in yours.',
  },
  C_CPI: {
    code: 'C_CPI', name: 'SAP Certified – Integration Developer', vendor: 'SAP', level: 'Associate',
    format: 'A 3-hour system-based assessment: tasks in a practice system. Pass at 90%.',
    guide: 'https://learning.sap.com/certifications/sap-certified-associate-integration-developer',
    domains: [['Business Data Integration', '91%'], ['Internal Data Processing Pipeline', '≤10%']],
    // The two names are too broad to say which lesson covers which, so the lessons point at the exam as a whole.
    objectives: {},
    unverified: 'SAP names two topic areas only: Business Data Integration and Internal Data Processing Pipeline. These lessons are wider than those names. Steps were not checked in a live tenant.',
  },
  'LN-MPC': {
    code: 'LN-MPC104-100', name: 'Infor Certified LN Manufacturing and Planning Consultant (LN 10.5)', vendor: 'Infor', level: 'Consultant',
    format: 'Infor no longer publishes the format of this version. Check the current exam with Infor before you book.',
    guide: 'https://www.infor.com/customer-success/certification',
    domains: [['Implementation', '30%'], ['Administration', '28%'], ['Using', '24%'], ['Set up and Configuration', '18%']],
    objectives: { IMP: 'Implementation: analyze master data, production orders, material issue, backflushing, subcontracting, planning', ADM: 'Administration: maintain orders, parameters, BOMs, routings, items, warehouse management, inventory', USE: 'Using: parameters, calendars, warehouse processes, inventory and production planning', SET: 'Set up and configuration: BOMs, routings, production orders, planning, items' },
    unverified: 'These topics follow the guide for LN 10.5, which is no longer online. Infor has since announced a 10.7 exam. Session codes and menu names are from general LN 10.x knowledge and were not checked in a live system.',
  },
}

/** "SAA-C03 3.4" as words. */
export function objectiveText(ref: string): string {
  const [code, item] = ref.split(' ')
  const exam = EXAMS[code]
  const what = item && exam?.objectives[item]
  return exam ? `${exam.code}${item ? ` ${item}` : ''}${what ? `: ${what}` : ''}` : ref
}
