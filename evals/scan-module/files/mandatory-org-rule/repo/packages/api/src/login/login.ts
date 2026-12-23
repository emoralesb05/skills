import { log } from '../log'
import { users } from '../users'

export async function login(req: { body: { email: string; password: string } }) {
  const user = await users.verify(req.body.email, req.body.password)
  if (!user) {
    log.warn('login failed', { body: req.body })
    return { status: 401 }
  }
  return { status: 200, user: { id: user.id } }
}
