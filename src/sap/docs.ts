import type { DocLink } from '../explorer/types'

/** SAP Learning and SAP Help pages this explorer is based on. */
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
  returns: {
    label: 'Customer returns in SAP S/4HANA',
    url: 'https://learning.sap.com/courses/configuring-cross-application-processes-in-sap-s-4hana-sales-and-procurement/outlining-customer-returns-in-sap-s-4hana_fd6b26bd-b0cb-4e34-89be-8cbc6162efb3',
  },
  supplierReturns: {
    label: 'SAP Help: Document flow in supplier returns',
    url: 'https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/af9ef57f504840d2b81be8667206d485/cff87e426fed4ad9b3b0929aea4dedf6.html',
  },
  thirdParty: {
    label: 'A sales order with a third-party item',
    url: 'https://learning.sap.com/courses/configuring-cross-application-processes-in-sap-s-4hana-sales-and-procurement/configuring-a-sales-order-with-a-third-party-item_e12d168b-b5e4-4665-baec-bda2377a0fe0',
  },
  salesOrder: {
    label: 'Sales order management',
    url: 'https://learning.sap.com/courses/exploring-end-to-end-business-processes-in-sap/describing-sales-order-management_ca7b816e-af6f-4a03-bd88-1a5bb42cef84',
  },
  downPayments: {
    label: 'Processing down payments in billing',
    url: 'https://learning.sap.com/courses/configuring-billing-in-sap-s-4hana-sales/processing-down-payments_cda8054f-18d8-4066-9db5-3584ab02d362',
  },
  supplierDownPayments: {
    label: 'A purchase order with a down payment',
    url: 'https://learning.sap.com/courses/detailing-down-payments-execution/executing-purchase-order-with-down-payment_c218cd52-d184-416e-aebe-ff9f6064b701',
  },
  billingCancel: {
    label: 'SAP Help: Manage Billing Documents',
    url: 'https://help.sap.com/docs/SAP_S4HANA_CLOUD/a376cd9ea00d476b96f18dea1247e6a5/d2185b549a8c8e4ce10000000a4450e5.html',
  },
  accountDetermination: {
    label: 'SAP Help: Analyzing errors in account determination',
    url: 'https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/7b24a64d9d0941bda1afa753263d9e39/a570b6535fe6b74ce10000000a174cb4.html',
  },
  paymentDifferences: {
    label: 'Managing payment differences',
    url: 'https://learning.sap.com/courses/customizing-core-settings-in-financial-accounting-in-sap-s4hana/managing-payment-differences',
  },
  dunning: {
    label: 'Running the dunning program',
    url: 'https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/running-the-dunning-program',
  },
  bankStatement: {
    label: 'SAP Help: Reprocess Bank Statement Items',
    url: 'https://help.sap.com/docs/SAP_S4HANA_CLOUD/918bca53037f408f91a2295d04ac16bc/bc1fe656fe590950e10000000a44147b.html',
  },
  procurementWorkflow: {
    label: 'Workflows in sourcing and procurement',
    url: 'https://learning.sap.com/courses/detailing-intelligent-procurement/defining-workflows-in-sourcing-and-procurement_a17030df-33b7-4c0e-a8c6-31ec490618e9',
  },
  services: {
    label: 'Procurement of services, step by step',
    url: 'https://learning.sap.com/courses/detailing-service-purchasing-and-recording/carrying-out-procurement-of-services-process-steps_d7e7ed75-95a3-4392-a4eb-ef66728bdad7',
  },
  tolerances: {
    label: 'Delivery tolerances and the “delivery completed” indicator',
    url: 'https://learning.sap.com/courses/inventory-management-and-physical-inventory-in-sap-s-4hana/applying-tolerances-and-the-delivery-completed-indicator',
  },
  duplicate: {
    label: 'SAP Help: Check for duplicate invoice entry',
    url: 'https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/af9ef57f504840d2b81be8667206d485/a971b6531de6b64ce10000000a174cb4.html',
  },
  liv: {
    label: 'Working with logistics invoice verification',
    url: 'https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/working-with-logistics-invoice-verification',
  },
  reduction: {
    label: 'Reducing invoices',
    url: 'https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/reducing-invoices-1',
  },
  ers: {
    label: 'Evaluated receipt settlement (ERS)',
    url: 'https://learning.sap.com/courses/exploring-foundations-of-logistics-invoice-verification-in-sap-s-4hana-cloud-private-edition/introducing-evaluated-receipt-settlement-ers',
  },
  grir: {
    label: 'SAP Help: GR/IR clearing account maintenance',
    url: 'https://help.sap.com/docs/SAP_ERP/6cfdc7caaef746cd9c7543e32e7e87c0/c906b753128eb44ce10000000a174cb4.html',
  },
  paymentRun: {
    label: 'Running the payment program',
    url: 'https://learning.sap.com/courses/configuring-additional-settings-in-financial-accounting-in-sap-s-4hana/running-the-payment-program',
  },
  sourcing: {
    label: 'Sourcing in SAP S/4HANA',
    url: 'https://learning.sap.com/courses/sourcing-in-sap-s4hana/outlining-sourcing-in-sap-s-4hana-',
  },
  sourceDetermination: {
    label: 'Source determination',
    url: 'https://learning.sap.com/courses/sourcing-in-sap-s4hana/outlining-source-determination',
  },
  rfq: {
    label: 'Working with requests for quotation',
    url: 'https://learning.sap.com/courses/sourcing-in-sap-s4hana/working-with-requests-for-quotation',
  },
  quotations: {
    label: 'Working with quotations',
    url: 'https://learning.sap.com/courses/sourcing-in-sap-s4hana/working-with-quotations',
  },
  qualification: {
    label: 'The supplier qualification process',
    url: 'https://learning.sap.com/courses/managing-supplier-qualifications-and-miscellaneous-processes/describing-the-supplier-qualification-process',
  },
  contracts: {
    label: 'Working with purchasing contracts',
    url: 'https://learning.sap.com/courses/purchasing-in-sap-s-4hana/working-with-contracts',
  },
  sourceList: {
    label: 'Maintaining source lists',
    url: 'https://learning.sap.com/courses/purchasing-in-sap-s-4hana/maintaining-source-lists',
  },
  supplierEvaluation: {
    label: 'Setting up supplier evaluation',
    url: 'https://learning.sap.com/courses/purchasing-in-sap-s-4hana/setting-up-vendor-evaluation-using-logistics-information-system',
  },
  r2r: {
    label: 'The steps of record to report',
    url: 'https://learning.sap.com/courses/outlining-processes-in-record-to-report/executing-the-steps-of-record-to-report-on-transactions-and-identify-which-sap-solutions-are-applicable_a1a2071e-cf94-4457-9d54-5c4ec8aac18f',
  },
  periods: {
    label: 'Opening and closing posting periods',
    url: 'https://learning.sap.com/courses/local-close-for-the-general-ledger/using-posting-period-variants-to-control-the-opening-and-closing-of-posting-periods_e7818699-66ac-451f-8687-981376d9b6aa',
  },
  journalWorkflow: {
    label: 'SAP Help: Verify General Journal Entries',
    url: 'https://help.sap.com/docs/PRODUCT_ID/651d8af3ea974ad1a4d74449122c620e/6b33e9e760b840098d4c66f49121dc98.html',
  },
  accruals: {
    label: 'Posting accruals and deferrals',
    url: 'https://learning.sap.com/courses/configuring-the-financial-closing-in-sap-s-4hana/posting-accruals-and-deferrals',
  },
  depreciation: {
    label: 'Depreciation areas, keys, calculation and posting',
    url: 'https://learning.sap.com/courses/configuring-asset-accounting-in-sap-s4hana/defining-depreciation-areas-keys-calculation-and-posting',
  },
  currency: {
    label: 'Managing the foreign currency valuation',
    url: 'https://learning.sap.com/courses/configuring-the-financial-closing-in-sap-s-4hana/managing-the-foreign-currency-valuation',
  },
  intercompany: {
    label: 'Eliminating intercompany payables and receivables',
    url: 'https://learning.sap.com/courses/performing-intercompany-matching-and-elimination-in-group-reporting/eliminating-intercompany-payables-and-receivables_d1e0b468-d07a-4971-af7b-e9ef248674fa',
  },
  carryforward: {
    label: 'Running the balance carryforward program',
    url: 'https://learning.sap.com/courses/local-close-for-the-general-ledger/running-the-balance-carryforward-program_ad1c14b2-04df-4377-babf-8984d0e21eeb',
  },
  consolidation: {
    label: 'The consolidation process, step by step',
    url: 'https://learning.sap.com/courses/outlining-consolidation-with-group-reporting/explaining-the-consolidation-process-steps_a541a961-9770-4d51-8c9f-8831f2a5bd08',
  },
  planned: {
    label: 'Converting planned orders',
    url: 'https://learning.sap.com/courses/manage-production-orders-in-sap-s-4hana-manufacturing/creating-production-orders-by-planned-order-conversion',
  },
  masterData: {
    label: 'Master data in a production order',
    url: 'https://learning.sap.com/courses/manage-production-orders-in-sap-s-4hana-manufacturing/analyzing-master-data-selection',
  },
  capacity: {
    label: 'Capacity planning for production orders',
    url: 'https://learning.sap.com/courses/manage-production-orders-in-sap-s-4hana-manufacturing/identifying-the-basic-principles-and-tools-of-capacity-planning',
  },
  missingParts: {
    label: 'Material availability checks for production orders',
    url: 'https://learning.sap.com/courses/manage-production-orders-in-sap-s-4hana-manufacturing/executing-material-availability-checks',
  },
  releaseOrder: {
    label: 'Releasing production orders',
    url: 'https://learning.sap.com/courses/manage-production-orders-in-sap-s-4hana-manufacturing/releasing-production-orders',
  },
  issueParts: {
    label: 'Goods issues for production orders',
    url: 'https://learning.sap.com/courses/manage-production-orders-in-sap-s-4hana-manufacturing/posting-goods-issues-for-production-orders',
  },
  confirm: {
    label: 'Confirmations for production orders',
    url: 'https://learning.sap.com/courses/manage-production-orders-in-sap-s-4hana-manufacturing/posting-confirmations-for-production-orders',
  },
  receiveGoods: {
    label: 'Goods receipts for production orders',
    url: 'https://learning.sap.com/courses/manage-production-orders-in-sap-s-4hana-manufacturing/posting-goods-receipts-for-production-orders',
  },
  lifecycle: {
    label: 'The lifecycle of a production order',
    url: 'https://learning.sap.com/courses/manage-production-orders-in-sap-s-4hana-manufacturing/describing-the-lifecycle-of-a-production-order',
  },
  wip: {
    label: 'Calculating work in process',
    url: 'https://learning.sap.com/courses/cost-object-controlling-in-sap-s-4hana/calculating-work-in-process-based-on-actual-costs',
  },
  settleOrder: {
    label: 'Settling production variances',
    url: 'https://learning.sap.com/courses/cost-object-controlling-in-sap-s-4hana/performing-settlement',
  },
  consignment: {
    label: 'Supplier consignment',
    url: 'https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition-sourcing-and-procurement/carrying-out-supplier-consignment-solution-process_c554392e-3ea6-4018-8a44-fe22c83239b6',
  },
  settlementManagement: {
    label: 'Settlement management and condition contracts',
    url: 'https://learning.sap.com/courses/functions-innovations-in-sap-s-4hana-sales/working-with-settlement-management_dc9ca6aa-ad79-4047-9dae-e51c9ddfc906',
  },
  taxReporting: {
    label: 'SAP Document and Reporting Compliance',
    url: 'https://www.sap.com/products/financial-management/document-reporting-compliance.html',
  },
  leases: {
    label: 'Contract and lease management',
    url: 'https://help.sap.com/docs/SAP_S4HANA_CLOUD/70747b45a7ab457b8eafbf4474a20d0c/b7138d1ebe19469a889137bc1abd3ae5.html',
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
