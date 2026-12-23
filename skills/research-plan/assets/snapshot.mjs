#!/usr/bin/env node
// Computes a plan snapshot identity and publishes the record that vouches for it.
//
// Every audit needs this, not just ensemble runs. A solo write -> audit -> fix pass
// edits an uncommitted plan and stamps findings `<sha>+<diffHash12>`; without a
// published record the gate has no way to verify that stamp, and the plan fails its own
// gate with no permitted route to pass. This is that route.
//
//   node snapshot.mjs <plan-dir>            # print the identity
//   node snapshot.mjs <plan-dir> --json     # print every snapshot field (compute only)
//   node snapshot.mjs <plan-dir> --publish  # print it and write a solo record
//
// --publish is for SOLO audits only: it writes a `mode: "solo"` record. An ensemble run
// publishes a full run manifest instead, and uses --json to read the fields it copies
// onto that manifest. Calling --publish from an ensemble run would leave a solo record
// claiming provenance the ensemble already owns.
//
// The record is deliberately minimal: an ensemble run publishes a full manifest with
// worker evidence, and this publishes only what provenance needs.
//
// ORDER MATTERS. Publish BEFORE stamping findings. A snapshot describes the state the
// measurement was taken at, and writing the id into RESEARCH.md changes the tree - so a
// hash taken after stamping describes a state that never produced anything. Publish,
// then stamp with what was published.

import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, realpathSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, resolve, relative, dirname } from 'node:path'

const arg = process.argv[2]
if (!arg || !existsSync(arg)) {
  console.error(`snapshot: no such plan: ${arg ?? '(missing argument)'}`)
  process.exit(2)
}
const planPath = realpathSync(resolve(arg))
const planDir = statSync(planPath).isDirectory() ? planPath : dirname(planPath)
const publish = process.argv.includes('--publish')
const asJson = process.argv.includes('--json')
if (publish && asJson) {
  console.error('snapshot: --json is compute-only; use one or the other')
  process.exit(2)
}

const git = (args, opts = {}) =>
  execFileSync('git', args, { cwd: planDir, encoding: 'utf8', ...opts }).trim()

const headSha = git(['rev-parse', '--short', 'HEAD'])
const repoRoot = realpathSync(git(['rev-parse', '--show-toplevel']))
const planRel = relative(repoRoot, planPath) || '.'

// Cleanliness is decided BEFORE hashing: `git hash-object` returns a hash for empty
// input too, so a hash can never tell you the tree was clean.
// `.research-runs/` is excluded everywhere below: it is the audit trail, not the plan.
// Including it would make the hash change every time a record is published, so no
// published record could ever describe the state that produced it.
const EXCLUDE = [':(exclude,glob)**/.research-runs/**', ':(exclude,glob).research-runs/**']
const dirty = git(['status', '--porcelain', '--', planPath, ...EXCLUDE])

let workspaceDiffHash = null
let snapshotMode = 'clean'
// Path -> blob hash (null when deleted) for each plan file that differs from headSha. Once
// the plan is committed, this is what tells a probe that was measured from one edited since.
const changedFiles = {}
if (dirty) {
  snapshotMode = 'materialized'
  // --binary so two different binary edits cannot produce identical textual diffs.
  const diff = git(['diff', '--binary', 'HEAD', '--', planPath, ...EXCLUDE], { maxBuffer: 1 << 28 })
  const blob = (f) => (existsSync(join(repoRoot, f)) ? git(['hash-object', join(repoRoot, f)]) : null)
  const names = (args) => git([...args, '--', planPath, ...EXCLUDE]).split('\0').filter(Boolean)
  for (const f of [
    ...names(['diff', '--name-only', '--no-renames', '-z', 'HEAD']),
    ...names(['ls-files', '-o', '--exclude-standard', '--full-name', '-z']),
  ].sort()) changedFiles[f] = blob(f)
  // Untracked files contribute path + mode + blob hash. Contents alone would hash two
  // swapped files identically, and `git ls-files -s --others` prints only the name.
  // --full-name: git prints paths relative to CWD by default, and CWD is the nested
  // plan directory - resolving those from repoRoot yields ENOENT on every untracked
  // file, which is the normal state of a newly scaffolded plan.
  // -z: paths may contain spaces or newlines.
  const others = git(['ls-files', '-o', '--exclude-standard', '--full-name', '-z', '--', planPath, ...EXCLUDE])
    .split('\0').filter(Boolean).sort()
    .map((f) => {
      const abs = join(repoRoot, f)
      const mode = (statSync(abs).mode & 0o111) ? '100755' : '100644'
      return `${f} ${mode} ${git(['hash-object', abs])}\n`
    }).join('')
  workspaceDiffHash = execFileSync('git', ['hash-object', '--stdin'], {
    cwd: planDir, encoding: 'utf8', input: diff + (diff ? '\n' : '') + others,
  }).trim()
}

const snapshotId = snapshotMode === 'clean' ? headSha : `${headSha}+${workspaceDiffHash.slice(0, 12)}`

if (asJson) {
  // Every field an ensemble manifest needs, so it never re-derives them.
  console.log(JSON.stringify({
    plan: planRel, headSha, workspaceHeadSha: headSha,
    workspaceDiffHash, snapshotMode, snapshotId, changedFiles,
  }, null, 2))
  process.exit(0)
}

console.log(snapshotId)
if (!publish) process.exit(0)
if (snapshotMode === 'clean') {
  console.error('snapshot: workspace is clean — the bare SHA needs no record')
  process.exit(0)
}

// runId is derived from the content, not the clock: the same state republishes to the
// same place instead of accumulating near-duplicate records every audit pass.
const runId = `solo-${workspaceDiffHash.slice(0, 16)}`
const dir = join(planDir, '.research-runs', headSha, runId)
mkdirSync(dir, { recursive: true })
const record = {
  kind: 'snapshot-record',
  schemaVersion: '1',
  runId,
  mode: 'solo',
  plan: planRel,
  headSha,
  workspaceHeadSha: headSha,
  workspaceDiffHash,
  snapshotMode,
  snapshotId,
  changedFiles,
}
writeFileSync(join(dir, 'snapshot.json'), JSON.stringify(record, null, 2) + '\n')
console.error(`published ${relative(planDir, join(dir, 'snapshot.json'))}`)
