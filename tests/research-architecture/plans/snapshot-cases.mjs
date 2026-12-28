#!/usr/bin/env node
// Behavioural tests for snapshot.mjs — it must actually RUN.
//
// The gate's `solovouch` case hand-authors a snapshot record, so it exercises the gate's
// reader and never the writer. Both of the writer's crashes (untracked paths resolved
// from the wrong root, and a byte-shape mismatch against the documented algorithm) were
// invisible to it for exactly that reason.
//
// Run: node tests/research-architecture/plans/snapshot-cases.mjs

import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, chmodSync, existsSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const SNAP = join(here, '..', '..', '..', 'skills', 'research-architecture', 'assets', 'snapshot.mjs')

function repo() {
  const root = mkdtempSync(join(tmpdir(), 'snap-cases-'))
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  git('init', '-q', '.')
  git('config', 'user.email', 'fixtures@example.invalid')
  git('config', 'user.name', 'fixtures')
  git('config', 'commit.gpgsign', 'false')
  const w = (p, body) => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), body) }
  w('plans/p/README.md', '# P\n\n> **Status:** 📋 Plan\n')
  w('plans/INDEX.md', 'p\n')
  w('src/a.ts', 'export const a = 1\n')
  git('add', '-A'); git('commit', '-qm', 'init')
  return { root, git, w }
}

const snap = (root, plan, ...extra) =>
  execFileSync('node', [SNAP, join(root, plan), ...extra], { encoding: 'utf8', cwd: root }).trim()

const CASES = []
const test = (name, fn) => CASES.push({ name, fn })

test('clean plan yields the bare head sha', ({ root, git }) => {
  const id = snap(root, 'plans/p')
  const head = git('rev-parse', '--short', 'HEAD').trim()
  if (id !== head) throw new Error(`expected ${head}, got ${id}`)
})

test('tracked dirty plan yields <sha>+<12 hex>', ({ root, w, git }) => {
  w('plans/p/README.md', '# P\n\nedited\n')
  const id = snap(root, 'plans/p')
  const head = git('rev-parse', '--short', 'HEAD').trim()
  if (!new RegExp(`^${head}\\+[0-9a-f]{12}$`).test(id)) throw new Error(`bad id: ${id}`)
})

test('untracked-only nested plan does not crash and is dirty', ({ root, w, git }) => {
  w('plans/p/RESEARCH.md', '# Research\n')   // untracked, nested — the ENOENT case
  const id = snap(root, 'plans/p')
  const head = git('rev-parse', '--short', 'HEAD').trim()
  if (!id.includes('+')) throw new Error(`untracked file did not register as dirty: ${id}`)
  if (!id.startsWith(head)) throw new Error(`bad base: ${id}`)
})

test('untracked path with a space is handled', ({ root, w }) => {
  w('plans/p/a note.md', 'x\n')
  const id = snap(root, 'plans/p')
  if (!id.includes('+')) throw new Error(`spaced path did not register: ${id}`)
})

test('flat plan hashes the file, not the directory', ({ root, w, git }) => {
  w('plans/flat.md', '# Flat\n')
  git('add', '-A'); git('commit', '-qm', 'flat')
  const clean = snap(root, 'plans/flat.md')
  if (clean !== git('rev-parse', '--short', 'HEAD').trim()) throw new Error(`flat clean: ${clean}`)
  w('plans/flat.md', '# Flat\n\nedited\n')
  if (!snap(root, 'plans/flat.md').includes('+')) throw new Error('flat dirty not detected')
})

test('an executable-bit change alters the hash', ({ root, w }) => {
  w('plans/p/run.sh', '#!/bin/sh\necho hi\n')
  const before = snap(root, 'plans/p')
  chmodSync(join(root, 'plans/p/run.sh'), 0o755)
  const after = snap(root, 'plans/p')
  if (before === after) throw new Error('mode change did not affect the hash')
})

test('.research-runs is excluded, so publishing is idempotent', ({ root, w }) => {
  w('plans/p/README.md', '# P\n\nedited for publish\n')
  const before = snap(root, 'plans/p')
  snap(root, 'plans/p', '--publish')
  const after = snap(root, 'plans/p')
  if (before !== after) throw new Error(`publishing changed the hash: ${before} -> ${after}`)
  const second = snap(root, 'plans/p', '--publish')
  if (second !== before) throw new Error('second publish changed the id')
  const runs = join(root, 'plans/p/.research-runs')
  const dirs = readdirSync(runs).flatMap((d) => readdirSync(join(runs, d)))
  if (dirs.length !== 1) throw new Error(`republishing created ${dirs.length} records, expected 1`)
})

test('the published record round-trips and matches the printed id', ({ root, w }) => {
  w('plans/p/README.md', '# P\n\nround trip\n')
  const id = snap(root, 'plans/p', '--publish')
  const runs = join(root, 'plans/p/.research-runs')
  const dir = readdirSync(runs).map((d) => join(runs, d))[0]
  const file = join(dir, readdirSync(dir)[0], 'snapshot.json')
  const rec = JSON.parse(readFileSync(file, 'utf8'))
  if (rec.snapshotId !== id) throw new Error(`record ${rec.snapshotId} != printed ${id}`)
  if (rec.snapshotId !== `${rec.headSha}+${rec.workspaceDiffHash.slice(0, 12)}`) throw new Error('record is internally inconsistent')
  if (!/^[0-9a-f]{40}$|^[0-9a-f]{64}$/.test(rec.workspaceDiffHash)) throw new Error(`diff hash is not a git hash: ${rec.workspaceDiffHash}`)
  if (rec.plan !== 'plans/p') throw new Error(`plan is ${rec.plan}`)
})

test('a clean tree publishes nothing', ({ root }) => {
  const id = snap(root, 'plans/p')
  snap(root, 'plans/p', '--publish')
  if (existsSync(join(root, 'plans/p/.research-runs'))) throw new Error('published a record for a clean tree')
  if (id.includes('+')) throw new Error('clean tree produced a diff suffix')
})

let failures = 0
for (const { name, fn } of CASES) {
  const ctx = repo()
  try {
    fn(ctx)
    console.log(`  ok   ${name}`)
  } catch (e) {
    failures++
    console.error(`  FAIL ${name}\n         ${e.message.split('\n')[0]}`)
  } finally {
    rmSync(ctx.root, { recursive: true, force: true })
  }
}
console.log(failures ? `\n${failures} case(s) failed` : '\nall snapshot cases behaved as expected')
process.exit(failures ? 1 : 0)
