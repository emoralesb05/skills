#!/usr/bin/env node
// Exercises the shared contract validator against the fixture corpus.
// Filenames pick the schema: worker-* -> worker report, run-* -> run manifest.
// Accepts everything under positive/, requires rejection for everything under negative/.
//
// Add a fixture whenever a bad document gets past the contract. That is how it stays honest.
//
// Run: node tests/research-architecture/validate.mjs

import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateDoc, kindOf } from '../../skills/research-architecture/assets/contracts.mjs'
import { RUN_CASES } from './run-cases.mjs'

const here = dirname(fileURLToPath(import.meta.url))
let failures = 0
for (const kind of ['positive', 'negative']) {
  const dir = join(here, kind)
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    const errs = validateDoc(JSON.parse(readFileSync(join(dir, name), 'utf8')), kindOf(name))
    const passed = kind === 'positive' ? errs.length === 0 : errs.length > 0
    if (passed) {
      console.log(`  ok   ${kind}/${name}${kind === 'negative' ? `  (rejected: ${errs[0]})` : ''}`)
    } else {
      failures++
      console.error(`  FAIL ${kind}/${name}`)
      if (kind === 'positive') errs.forEach((e) => console.error(`         ${e}`))
      else console.error(`         expected rejection, got none`)
    }
  }
}

for (const { name, base, mutate, expect } of RUN_CASES) {
  const doc = JSON.parse(readFileSync(join(here, 'positive', base), 'utf8'))
  mutate(doc)
  const errs = validateDoc(doc, 'run')
  if (errs.some((e) => e.includes(expect))) {
    console.log(`  ok   negative/${name}  (rejected: ${errs.find((e) => e.includes(expect))})`)
  } else {
    failures++
    console.error(`  FAIL negative/${name}`)
    console.error(errs.length ? `         expected an error containing ${JSON.stringify(expect)}; got ${errs.join('; ')}` : '         expected rejection, got none')
  }
}

console.log(failures ? `\n${failures} failure(s)` : '\nall fixtures behaved as expected')
process.exit(failures ? 1 : 0)
