import type { RequestHandler } from 'express'
import { sessions } from './sessions'

/** Roles: `admin` manages the workspace, `member` edits, `viewer` reads. */
export const requireMember: RequestHandler = async (req, res, next) => {
  const member = await sessions.member(req)
  if (!member) return res.status(401).end()
  req.member = member // { id, workspaceId, role }
  next()
}
