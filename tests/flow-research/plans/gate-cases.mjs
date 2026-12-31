#!/usr/bin/env node
// Behavioural tests for gate.mjs. Each case asserts which BOXES pass and fail on a
// purpose-built mini-plan with real commit history.
//
// The schema fixtures next door test the ensemble contract. These test the checker,
// which is where every bug so far has actually lived: a parser that silently matched
// nothing, a migration that laundered dead links, a staleness rule that failed on
// unrelated churn. None of those were reachable from a JSON fixture.
//
// Run: node tests/flow-research/plans/gate-cases.mjs

import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from './build.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const GATE = join(here, '..', '..', '..', 'skills', 'flow-research', 'assets', 'gate.mjs')

// Expected: box id -> true (must pass) | false (must fail). Unlisted boxes are ignored.
const CASES = [
  { plan: 'clean', why: 'probe untouched; only unrelated commits landed since',
    expect: { staleness: true, 'probe-backed': true, 'sha-stamped': true, registration: true, 'verification-log': true } },
  { plan: 'drifted', why: 'a declared touched path changed after the measurement',
    expect: { staleness: false } },
  { plan: 'undetermined', why: 'probe declares no Touches, so currency cannot be established',
    expect: { staleness: false }, kind: { staleness: 'adoption' } },
  { plan: 'expired', why: 'production re-measure trigger is in the past',
    expect: { staleness: false, 'sha-stamped': true } },
  { plan: 'archived', why: 'a REVERSED record whose probe drifted is history, not live evidence',
    expect: { staleness: true, supersession: true } },
  { plan: 'anchors', why: 'a fragment naming no heading and no explicit anchor is dead',
    expect: { registration: false } },
  { plan: 'dirlink', why: 'directory sibling link resolves to its README; snapshot id <sha>+<diff> parses',
    expect: { registration: true, 'sha-stamped': true, staleness: true } },
  { plan: 'badpath', why: 'a misspelled Touches path resolves nowhere, which looks exactly like no drift',
    expect: { staleness: false }, kind: { staleness: 'defect' } },
  { plan: 'unvouched', why: 'a <sha>+<diff> stamp no run manifest records is not provenance',
    expect: { staleness: false } },
  // `behind` is asserted because this case's whole point is the behind === 0 branch.
  // Stamped one commit too early it still failed, for the wrong reason, and proved nothing.
  { plan: 'fresh', why: 'measured at the current snapshot with no Touches - the check must not be skipped',
    expect: { staleness: false }, behind: 0 },
  { plan: 'clean', why: 'premise check: clean is measured behind HEAD', behind: 7, expect: {} },
  { plan: 'stubvouch', why: 'a {runId, snapshotId} stub is not a manifest and vouches for nothing',
    expect: { staleness: false } },
  { plan: 'solovouch', why: 'a solo audit publishes a snapshot record, so a dirty stamp verifies without ensemble',
    expect: { staleness: true } },
  { plan: 'noevidence', why: 'a manifest advertising worker output whose file is absent is an assertion, not a trail',
    expect: { staleness: false } },
  { plan: 'verdicts', why: 'a cited finding that was refuted does not clear the box; decided is out of scope',
    expect: { 'verification-log': false } },
  { plan: 'rechecked', why: 'a later refuted row replaces an earlier holds for the same finding',
    expect: { 'verification-log': false } },
  { plan: 'mentioned', why: "another finding's row that mentions the id in a note is not its verdict",
    expect: { 'verification-log': false } },
  { plan: 'retagged', why: 'prose saying "decided" under a measured finding does not take it out of the checks',
    expect: { 'probe-backed': false, 'sha-stamped': false } },
  { plan: 'dashes', why: 'a heading with an em dash is reached by its double-hyphen anchor',
    expect: { registration: true } },
  { plan: 'dashdead', why: 'the single-hyphen form of that anchor goes nowhere',
    expect: { registration: false } },
  { plan: 'barelink', why: 'a relative link without a leading ./ is still checked',
    expect: { registration: false } },
  { plan: 'wrapped', why: 'a path on the second line of a wrapped Touches list still drifts',
    expect: { staleness: false }, kind: { staleness: 'defect' } },
  { plan: 'committed', why: 'committing a dirty-stamped plan unchanged does not stale it',
    expect: { staleness: true, 'verification-log': true }, behind: 1 },
  { plan: 'editedprobe', why: 'a probe edited after its dirty snapshot, then committed, is stale',
    expect: { staleness: false }, kind: { staleness: 'defect' } },
  { plan: 'uncommitted', why: 'a probe edited on disk after its measurement is stale before it is committed',
    expect: { staleness: false }, kind: { staleness: 'defect' } },
  { plan: 'inprogress', why: 'a dirty-stamped plan that is still uncommitted and unchanged is current',
    expect: { staleness: true } },
  { plan: 'building', why: 'building an approved plan changes the measured code without undoing the approval',
    expect: { staleness: true } },
  { plan: 'builddirty', why: 'the same holds for evidence measured before the plan was committed',
    expect: { staleness: true } },
  { plan: 'buildsquash', why: 'a squash merge leaves the measured commit out of history, and the approval still holds',
    expect: { staleness: true } },
  { plan: 'buildstale', why: 'evidence that had already drifted at approval is still stale',
    expect: { staleness: false }, kind: { staleness: 'defect' } },
  { plan: 'buildlater', why: 'evidence measured after approval is judged against the code as it is now',
    expect: { staleness: false }, kind: { staleness: 'defect' } },
  { plan: 'buildunready', why: 'an approval commit where the plan was not Ready approves nothing',
    expect: { staleness: false }, kind: { staleness: 'defect' } },
  { plan: 'buildnocommit', why: 'a Building status needs the commit it was approved at',
    expect: { staleness: false }, kind: { staleness: 'defect' } },
  { plan: 'buildelsewhere', why: 'an approval commit this repository does not have approves nothing',
    expect: { staleness: false }, kind: { staleness: 'defect' } },
  { plan: 'drawn', why: 'a Mermaid diagram is a picture, not a code block',
    expect: { 'readme-caps': true } },
  { plan: 'undrawn', why: 'a README with no diagram has one to add, which is not a defect',
    expect: { 'readme-caps': false }, kind: { 'readme-caps': 'adoption' } },
  { plan: 'drawncode', why: 'code beside a diagram is still code',
    expect: { 'readme-caps': false }, kind: { 'readme-caps': 'defect' } },
  { plan: 'wordy', why: 'few lines with too many words is still too long',
    expect: { 'readme-caps': false }, kind: { 'readme-caps': 'defect' } },
  { plan: 'longrow', why: 'a paragraph in a table cell is not a row',
    expect: { 'readme-caps': false }, kind: { 'readme-caps': 'defect' } },
  { plan: 'settled', why: 'evidence behind a current decision in DECISIONS.md is load-bearing',
    expect: { 'verification-log': false } },
  { plan: 'history', why: 'evidence cited only in the decision log is not',
    expect: { 'verification-log': true } },
  { plan: 'family', why: 'a family page is checked like any README',
    expect: { 'readme-caps': true, registration: true } },
  { plan: 'family/one', why: 'the family page is the index for its plans',
    expect: { registration: true } },
  { plan: 'family/left-out', why: 'a plan its family page does not list is unregistered',
    expect: { registration: false } },
  { plan: 'terms.md', why: 'S3 and Q3 in a flat plan with no findings are not finding ids',
    expect: { 'probe-backed': true, 'sha-stamped': true, 'verification-log': true } },
  { plan: 'unparsed', why: 'findings the parser cannot read still fail as blind',
    expect: { 'probe-backed': false, 'sha-stamped': false } },
  { plan: '../guide/0004-d.md', why: 'a guide that links one example is not an index',
    expect: { registration: true } },
  { plan: 'flat.md', why: 'a flat plan has no lower layer, so its code blocks are allowed',
    expect: { 'readme-caps': true, registration: true } },
  { plan: '../rfcs/0002-b.md', why: 'a README that explains how to write plans is not an index',
    expect: { registration: true } },
  { plan: '../listed/0002-b.md', why: 'a README that links the other plans is an index, so a missing entry fails',
    expect: { registration: false } },
]

const root = build(mkdtempSync(join(tmpdir(), 'gate-cases-')))
let failures = 0

/** How many commits the plan's stamped finding is behind HEAD. */
function behindHead(planDir) {
  const research = execFileSync('cat', [join(planDir, 'RESEARCH.md')], { encoding: 'utf8' })
  const sha = research.match(/`([0-9a-f]{7,40})(\+[0-9a-f]{12})?`/)?.[1]
  if (!sha) return null
  return Number(execFileSync('git', ['rev-list', '--count', `${sha}..HEAD`],
    { cwd: planDir, encoding: 'utf8' }).trim())
}

for (const { plan, why, expect, behind, kind } of CASES) {
  let out
  try {
    out = execFileSync('node', [GATE, join(root, 'plans', plan)], { encoding: 'utf8' })
  } catch (e) {
    out = e.stdout ?? '' // non-zero exit is normal: a failing box
  }
  // The summary names failing boxes across two categories:
  //   "  ✗ defects:  N — id, id"   "  ○ adoption: N — id, id"
  // A box that fails either way is a failing box for these assertions; cases that care
  // about the distinction assert on `kind` below.
  const idsFrom = (marker) => {
    const line = out.split('\n').find((l) => l.includes(marker)) ?? ''
    return (line.split('—')[1] ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  }
  const defectIds = idsFrom('defects:')
  const adoptionIds = idsFrom('adoption:')
  const failing = new Set([...defectIds, ...adoptionIds])

  const wrong = []
  if (behind !== undefined) {
    const actual = behindHead(join(root, 'plans', plan))
    if (actual !== behind) wrong.push(`premise: expected behind=${behind}, got ${actual} — the fixture no longer tests what it claims`)
  }
  for (const [box, shouldPass] of Object.entries(expect)) {
    const passed = !failing.has(box)
    if (passed !== shouldPass) wrong.push(`${box}: expected ${shouldPass ? 'pass' : 'FAIL'}, got ${passed ? 'pass' : 'FAIL'}`)
  }
  if (kind) {
    for (const [box, want] of Object.entries(kind)) {
      const got = defectIds.includes(box) ? 'defect' : adoptionIds.includes(box) ? 'adoption' : 'pass'
      if (got !== want) wrong.push(`${box}: expected kind "${want}", got "${got}"`)
    }
  }
  if (wrong.length) {
    failures++
    console.error(`  FAIL ${plan.padEnd(14)} ${why}`)
    wrong.forEach((w) => console.error(`         ${w}`))
    console.error(`         failing boxes: ${[...failing].join(', ') || '(none)'}`)
  } else {
    console.log(`  ok   ${plan.padEnd(14)} ${why}`)
  }
}

rmSync(root, { recursive: true, force: true })
console.log(failures ? `\n${failures} case(s) failed` : '\nall gate cases behaved as expected')
process.exit(failures ? 1 : 0)
