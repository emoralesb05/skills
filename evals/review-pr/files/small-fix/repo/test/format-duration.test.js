import test from 'node:test'
import assert from 'node:assert/strict'
import { formatDuration } from '../src/format-duration.js'

test('hours and minutes', () => assert.equal(formatDuration(4500), '1h 15m'))
