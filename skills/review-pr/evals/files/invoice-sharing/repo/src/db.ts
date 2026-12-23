import { pool } from './pool'
import { invoicesTable, shareLinksTable } from './tables'

/** Unfiltered access. Every table of every workspace. */
export const db = { invoices: invoicesTable(pool), shareLinks: shareLinksTable(pool) }

/** Access limited to one workspace. */
export const forWorkspace = (workspaceId: string) => ({
  invoices: invoicesTable(pool, { workspaceId }),
})
