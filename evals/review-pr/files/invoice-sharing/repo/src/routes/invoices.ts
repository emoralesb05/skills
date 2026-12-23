import { Router } from 'express'
import { requireMember } from '../auth'
import { forWorkspace } from '../db'

export const invoices = Router()

invoices.get('/invoices/:id', requireMember, async (req, res) => {
  const invoice = await forWorkspace(req.member.workspaceId).invoices.find(req.params.id)
  if (!invoice) return res.status(404).end()
  res.json(invoice)
})

invoices.delete('/invoices/:id', requireMember, async (req, res) => {
  if (req.member.role !== 'admin') return res.status(403).end()
  const removed = await forWorkspace(req.member.workspaceId).invoices.remove(req.params.id)
  res.status(removed ? 204 : 404).end()
})
