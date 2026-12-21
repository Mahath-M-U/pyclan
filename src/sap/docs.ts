import type { DocLink } from '../explorer/types'

/** SAP Learning pages this explorer is based on. All were read when the explorer was written. */
export const SAP_DOCS = {
  o2c: {
    label: 'Getting to know the order-to-cash process',
    url: 'https://learning.sap.com/courses/discovering-the-basics-of-sap-s-4hana-sales/describing-the-order-to-cash-process_e4256fc4-3382-4545-a18e-465b69737b5f',
  },
  postings: {
    label: 'Account postings for procure-to-pay and order-to-cash',
    url: 'https://learning.sap.com/courses/configuring-cross-application-processes-in-sap-s-4hana-sales-and-procurement/identifying-account-postings-for-a-procure-to-pay-and-an-order-to-cash-process_e2728c65-9d0d-4bff-b30e-d35fba847d0e',
  },
  sdIntegration: {
    label: 'Sales and distribution integration with accounting',
    url: 'https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/understanding-sales-and-distribution-integration',
  },
  atp: {
    label: 'Available-to-promise (ATP) basics',
    url: 'https://learning.sap.com/courses/performing-the-availability-check/acquiring-a-basic-understanding-of-available-to-promise-atp-_ae470c8e-1483-46ce-b5cc-e80647e8a32b',
  },
  credit: {
    label: 'SAP Credit Management operations',
    url: 'https://learning.sap.com/courses/detailing-credit-management-processes-in-accounts-receivable/executing-the-main-sap-credit-management-operations_ef834364-0d7e-455a-8c19-e285a8b7c9a4',
  },
  p2p: {
    label: 'Exploring the procure-to-pay process',
    url: 'https://learning.sap.com/courses/explaining-payables-invoice-processing/exploring-the-procure-to-pay-process_d7a4061e-3d6a-44ff-bab5-e548bc258dfc',
  },
  variances: {
    label: 'Entering invoices with variances',
    url: 'https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/entering-invoices-with-variances-1',
  },
  release: {
    label: 'Releasing blocked invoices',
    url: 'https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/releasing-blocked-invoices-1',
  },
  aiSales: {
    label: 'SAP Joule and Business AI for sales',
    url: 'https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition-sales-fundamental-business-processes/introducing-sap-joule-for-sales_ab63b620-c693-4bb0-9ec7-251f9f787dd2',
  },
  aiProcurement: {
    label: 'SAP Business AI and Joule in procurement',
    url: 'https://learning.sap.com/courses/sap-s-4hana-sourcing-procurement-innovations/identifying-opportunities-for-sap-business-ai-and-joule_ec967790-ba5d-49ca-9db9-5e7d0e9a9e93',
  },
} satisfies Record<string, DocLink>
