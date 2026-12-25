import { withBrand } from '../seo/text'

/** The id of the data flow designs, beside the ids of the other starter designs. */
export const FLOWS = 'flows'

/** The heading, short answer and search result of /integration/designs/flows. */
export const flowsSeo = {
  title: 'Data flow designs',
  lead: 'A data flow moves records from one system to another, on its own and again and again. These designs show how to keep one running when a system is slow, down or sends the same record twice. Open a design in the simulator, switch off a safeguard, and see which records get lost or doubled.',
  seo: {
    title: withBrand('Data flow designs that survive an outage'),
    description: 'Data flow designs from one lookup to high volumes: queues, retries, idempotent writes and dead-letter queues, each to run and break in a simulator.',
  },
}
