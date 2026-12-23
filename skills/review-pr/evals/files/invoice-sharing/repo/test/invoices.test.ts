import request from 'supertest'
import { app } from '../src/app'
import { signIn } from './helpers'

test('a member of another workspace gets a 404', async () => {
  const outsider = await signIn({ workspace: 'other' })
  await request(app).get('/invoices/inv_1').set(outsider).expect(404)
})
