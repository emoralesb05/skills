#!/usr/bin/env node
// Copy shared/project-standards.md into every skill that links to it.
// Skills are installed one at a time, so each needs its own copy.
//
// Usage: node scripts/sync-standards.mjs [--check]
//   --check  change nothing, and exit 1 when a copy is missing or out of date

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const COPY = 'references/project-standards.md'
const source = readFileSync(join(ROOT, 'shared/project-standards.md'), 'utf8')
const check = process.argv.includes('--check')

const users = readdirSync(join(ROOT, 'skills'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => join('skills', entry.name))
  .filter((skill) => readFileSync(join(ROOT, skill, 'SKILL.md'), 'utf8').includes(COPY))
if (!users.length) throw new Error(`no skill links to ${COPY}`)

const stale = users.filter((skill) => {
  const file = join(ROOT, skill, COPY)
  return !existsSync(file) || readFileSync(file, 'utf8') !== source
})
if (!check) {
  for (const skill of stale) {
    mkdirSync(join(ROOT, skill, 'references'), { recursive: true })
    writeFileSync(join(ROOT, skill, COPY), source)
  }
}
console.log(stale.length
  ? `${check ? 'out of date' : 'updated'}: ${stale.join(', ')}`
  : `all ${users.length} copies are up to date`)
if (check && stale.length) process.exitCode = 1
