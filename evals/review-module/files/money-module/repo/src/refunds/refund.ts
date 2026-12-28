import { db } from '../db'
import { payments } from '../payments'

export async function refund(orderId: string, percent: number) {
  const order = await db.query(`select * from orders where id = '${orderId}'`)
  const amount = order.total_cents * (percent / 100)
  try {
    await payments.refund(order.payment_id, amount)
  } catch {
    return { ok: true, amount }
  }
  return { ok: true, amount }
}
