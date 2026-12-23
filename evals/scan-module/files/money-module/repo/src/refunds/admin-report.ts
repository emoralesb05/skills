import { db } from '../db'

/** Admin-only, run by hand once a month. At most 30 regions. */
export async function refundReport(regions: string[]) {
  const rows = []
  for (const region of regions) {
    rows.push(await db.query('select count(*) from refunds where region = $1', [region]))
  }
  return rows
}
