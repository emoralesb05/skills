#!/usr/bin/env node
// Builds the throwaway git repo the gate cases run against. Cases need real commit
// history (staleness diffs paths across commits), so they cannot be static files.
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SNAPSHOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'skills', 'flow-research', 'assets', 'snapshot.mjs')

/** A manifest that passes the shared contract validator - the only kind that vouches. */
function manifest(sha, diff12) {
  const worker = (id, cli, persona, lens, model) => ({
    workerId: id, cli, persona, lens, model, effort: 'high',
    status: 'degraded', executionMode: 'static',
    attempts: [{ status: 'degraded', reason: 'static: fixture', durationMs: 1000, exitCode: 0,
                 outputPath: `${id}/attempt-1/output.json`, logPath: `${id}/attempt-1/stderr.log` }],
  })
  return {
    runId: '20260827T000000Z-aaaa', status: 'degraded', plan: 'plans/dirlink',
    headSha: sha, workspaceHeadSha: sha, workspaceDiffHash: diff12 + 'a'.repeat(40 - diff12.length),
    snapshotMode: 'materialized', snapshotId: `${sha}+${diff12}`,
    ensemble: { selection: 'claude', claudePersonas: ['empiricist'], codexPersonas: [],
                claudeReplicas: 1, codexReplicas: 0, claudeModel: 'claude-sonnet-5',
                codexModel: null, effort: 'high' },
    dependencies: { mode: 'none', note: 'fixture' },
    workers: [worker('w1', 'claude', 'empiricist', 'constraint', 'claude-sonnet-5')],
    lensCoverage: ['constraint', 'evidence', 'mechanism', 'delivery', 'prior-art']
      .map((lens) => ({ lens, coverage: lens === 'constraint' ? 'static-only' : 'baseline-only' })),
    coverageGaps: ['fixture run'],
    failures: [{ workerId: 'w1', status: 'degraded', reason: 'static: fixture' }],
    workerOutputs: { path: 'worker-outputs.json', count: 1 },
    cleanupSucceeded: true, cleanupError: null,
  }
}

export function build(root) {
  rmSync(root, { recursive: true, force: true })
  mkdirSync(root, { recursive: true })
  // stderr is inherited on failure: a silent `git commit` failure would look like a
  // broken checker rather than a broken fixture, and cost an hour to find.
  const git = (...a) => {
    try {
      return execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    } catch (e) {
      throw new Error(`fixture git failed: git ${a.join(' ')}\n${e.stderr ?? e.message}`)
    }
  }
  git('init', '-q', '.')
  git('config', 'user.email', 'fixtures@example.invalid')
  git('config', 'user.name', 'fixtures')
  // Fixtures must not inherit the developer's signing config. A global commit.gpgsign
  // makes every fixture commit fail on any machine without a usable key, including CI.
  git('config', 'commit.gpgsign', 'false')
  git('config', 'tag.gpgsign', 'false')

  const w = (p, body) => {
    const full = join(root, p)
    mkdirSync(join(full, '..'), { recursive: true })
    writeFileSync(full, body)
  }
  const P = 'plans'

  w(`${P}/INDEX.md`, `# Plans\n\n- [clean](./clean/README.md)\n- [drifted](./drifted/README.md)\n- [undetermined](./undetermined/README.md)\n- [expired](./expired/README.md)\n- [archived](./archived/README.md)\n- [anchors](./anchors/README.md)\n- [dirlink](./dirlink/README.md)\n- [verdicts](./verdicts/README.md)\n- [badpath](./badpath/README.md)\n- [unvouched](./unvouched/README.md)\n- [fresh](./fresh/README.md)\n- [stubvouch](./stubvouch/README.md)\n- [solovouch](./solovouch/README.md)\n- [noevidence](./noevidence/README.md)\n- [sibling](./sibling/README.md)\n- rechecked, mentioned, retagged, dashes, dashdead, barelink, wrapped, committed, editedprobe, flat, uncommitted, inprogress, terms, unparsed, building, builddirty, buildlater, buildstale, buildunready, buildnocommit, buildelsewhere, buildsquash, drawn, undrawn, drawncode, wordy, longrow, settled, history, family\n`)
  w(`${P}/sibling/README.md`, `# Sibling\n\n> **Status:** 📋 Plan\n> **Related:** [dirlink](../dirlink)\n`)

  const research = (id, extra, probe = 'probe 01') =>
    `# Research\n\n### ${id} — a claim <a id="${id.toLowerCase()}"></a>\n> \`${probe}\` · **measured** · SNAP · **LIVE**\n${extra}\n\n## Verification log\n\n| Finding | Verdict |\n|---|---|\n| ${id} | \`holds\` |\n`

  const readme = (title, body) =>
    `# ${title}\n\n> **Status:** 📋 Plan\n> **Owner:** TBD\n\n${body}\n`

  const probe = (touches) =>
    `/**\n * Probe 01 — does it hold? (pure compute).\n * Touches: ${touches}\n * PASS = the value is 42.\n */\n`

  // --- clean: probe untouched by later commits
  w(`${P}/clean/README.md`, readme('Clean', 'Decided per [F1](./RESEARCH.md#f1).'))
  w(`${P}/clean/RESEARCH.md`, research('F1', ''))
  w(`${P}/clean/probes/01-a.ts`, probe('src/kept.ts'))

  // --- drifted: a declared touched path changes after the measurement
  w(`${P}/drifted/README.md`, readme('Drifted', 'Decided per [F1](./RESEARCH.md#f1).'))
  w(`${P}/drifted/RESEARCH.md`, research('F1', ''))
  w(`${P}/drifted/probes/01-a.ts`, probe('src/drifts.ts'))

  // --- undetermined: probe exists but declares no Touches
  w(`${P}/undetermined/README.md`, readme('Undetermined', 'Decided per [F1](./RESEARCH.md#f1).'))
  w(`${P}/undetermined/RESEARCH.md`, research('F1', ''))
  w(`${P}/undetermined/probes/01-a.ts`, `/**\n * Probe 01 — no Touches line.\n */\n`)

  // --- expired: production trigger in the past
  w(`${P}/expired/README.md`, readme('Expired', 'Decided per [P1](./RESEARCH.md#p1).'))
  w(`${P}/expired/RESEARCH.md`,
    `# Research\n\n### P1 — a production number <a id="p1"></a>\n> **measured** · production sweep 2026-01-01 — re-measure by 2026-06-01 · **LIVE**\n\n## Verification log\n\n| Finding | Verdict |\n|---|---|\n| P1 | \`holds\` |\n`)

  // --- archived: a REVERSED record whose probe drifted must not block
  w(`${P}/archived/README.md`, readme('Archived', 'Decided per [F2](./RESEARCH.md#f2).'))
  w(`${P}/archived/RESEARCH.md`,
    `# Research\n\n### F1 — old claim <a id="f1"></a>\n> \`probe 01\` · **measured** · SNAP · **REVERSED** by [F2](#f2)\n\n### F2 — the replacement <a id="f2"></a>\n> \`probe 02\` · **measured** · SNAP · **LIVE**\n\n## Verification log\n\n| Finding | Verdict |\n|---|---|\n| F2 | \`holds\` |\n`)
  w(`${P}/archived/probes/01-a.ts`, probe('src/drifts.ts'))
  w(`${P}/archived/probes/02-b.ts`, probe('src/kept.ts'))

  // --- anchors: a fragment that names no heading and no explicit anchor
  w(`${P}/anchors/README.md`, readme('Anchors', 'See [F1](./RESEARCH.md#nope) and [top](#anchors).'))
  w(`${P}/anchors/RESEARCH.md`, research('F1', ''))
  w(`${P}/anchors/probes/01-a.ts`, probe('src/kept.ts'))

  // --- dirlink: directory-style sibling link; sibling backlinks correctly
  w(`${P}/dirlink/README.md`, readme('Dirlink', 'Related: [sibling](../sibling).\n\nDecided per [F1](./RESEARCH.md#f1).'))
  w(`${P}/dirlink/RESEARCH.md`, research('F1', ''))
  w(`${P}/dirlink/probes/01-a.ts`, probe('src/kept.ts'))

  // --- badpath: a misspelled Touches path must not read as "nothing changed"
  w(`${P}/badpath/README.md`, readme('Badpath', 'Decided per [F1](./RESEARCH.md#f1).'))
  w(`${P}/badpath/RESEARCH.md`, research('F1', ''))
  w(`${P}/badpath/probes/01-a.ts`, probe('src/driftz.ts'))

  // --- unvouched: a <sha>+<diff> stamp with no run manifest recording it
  w(`${P}/unvouched/README.md`, readme('Unvouched', 'Decided per [F1](./RESEARCH.md#f1).'))
  w(`${P}/unvouched/RESEARCH.md`, research('F1', ''))
  w(`${P}/unvouched/probes/01-a.ts`, probe('src/kept.ts'))

  // --- fresh: measured AT HEAD with no Touches - must still fail, not skip the check
  w(`${P}/fresh/README.md`, readme('Fresh', 'Decided per [F1](./RESEARCH.md#f1).'))
  w(`${P}/fresh/RESEARCH.md`, research('F1', ''))
  w(`${P}/fresh/probes/01-a.ts`, `/**\n * Probe 01 — measured at the current snapshot, declares nothing.\n */\n`)

  // --- stubvouch: a {runId, snapshotId} stub manifest must not vouch for anything
  w(`${P}/stubvouch/README.md`, readme('Stubvouch', 'Decided per [F1](./RESEARCH.md#f1).'))
  w(`${P}/stubvouch/RESEARCH.md`, research('F1', ''))
  w(`${P}/stubvouch/probes/01-a.ts`, probe('src/kept.ts'))

  // --- solovouch: a solo audit's snapshot record vouches without an ensemble run
  w(`${P}/solovouch/README.md`, readme('Solovouch', 'Decided per [F1](./RESEARCH.md#f1).'))
  w(`${P}/solovouch/RESEARCH.md`, research('F1', ''))
  w(`${P}/solovouch/probes/01-a.ts`, probe('src/kept.ts'))

  // --- noevidence: a manifest advertising worker output whose file is absent must not vouch
  w(`${P}/noevidence/README.md`, readme('Noevidence', 'Decided per [F1](./RESEARCH.md#f1).'))
  w(`${P}/noevidence/RESEARCH.md`, research('F1', ''))
  w(`${P}/noevidence/probes/01-a.ts`, probe('src/kept.ts'))

  // --- verdicts: cited finding was refuted; a decided finding needs no verdict
  w(`${P}/verdicts/README.md`, readme('Verdicts', 'Decided per [F1](./RESEARCH.md#f1) and [D1](./RESEARCH.md#d1).'))
  w(`${P}/verdicts/RESEARCH.md`,
    `# Research\n\n### F1 — measured claim <a id="f1"></a>\n> \`probe 01\` · **measured** · SNAP · **LIVE**\n\n### D1 — a judgment call <a id="d1"></a>\n> **decided** · **LIVE**\n\n## Verification log\n\n| Finding | Verdict |\n|---|---|\n| F1 | \`refuted\` |\n`)
  w(`${P}/verdicts/probes/01-a.ts`, probe('src/kept.ts'))

  // --- the human layer: a diagram is asked for, Mermaid isn't code, and long rows aren't short lines
  const drawing = '```mermaid\nflowchart LR\n  A[Orders] --> B[Report]\n```'
  const long = Array(70).fill('word').join(' ')
  for (const [name, body] of [
    ['drawn', drawing],
    ['undrawn', 'Nothing drawn.'],
    ['drawncode', `${drawing}\n\n\`\`\`sql\nselect 1\n\`\`\``],
    ['wordy', `${drawing}\n\n${Array(16).fill(long).join('\n')}`],
    ['longrow', `${drawing}\n\n| # | Decision |\n|---|---|\n| 1 | ${long} |`],
  ]) w(`${P}/${name}/README.md`, readme(name, body))

  // --- settled / history: DECISIONS.md backs the plan by its current decisions, not by its log
  for (const [name, heading] of [['settled', 'Current decisions'], ['history', '2026-01-02 — an old choice']]) {
    w(`${P}/${name}/README.md`, readme(name, drawing))
    w(`${P}/${name}/DECISIONS.md`, `# Decisions\n\n## ${heading}\n\nBacked by [F1](./RESEARCH.md#f1).\n`)
    w(`${P}/${name}/RESEARCH.md`, research('F1', '').replace('`holds`', '`refuted`'))
    w(`${P}/${name}/probes/01-a.ts`, probe('src/kept.ts'))
  }

  // --- family: the family page is the index of its plans, and the group has one entry in the main index
  w(`${P}/family/README.md`, readme('Family', `${drawing}\n\n- [one](./one/README.md)`))
  for (const name of ['one', 'left-out']) w(`${P}/family/${name}/README.md`, readme(name, `Part of [the family](../README.md).\n\n${drawing}`))

  // --- rechecked / mentioned: which row of the verification log is the finding's verdict
  const logged = (rows) => research('F1', '').replace(/\| F1 \| `holds` \|\n$/, rows)
  for (const [name, rows] of [
    ['rechecked', '| F1 | `holds` |\n| F1 | `refuted` |\n'],
    ['mentioned', '| F2 | `holds`, builds on F1 |\n| F1 | `refuted` |\n'],
  ]) {
    w(`${P}/${name}/README.md`, readme(name, 'Decided per [F1](./RESEARCH.md#f1).'))
    w(`${P}/${name}/RESEARCH.md`, logged(rows))
    w(`${P}/${name}/probes/01-a.ts`, probe('src/kept.ts'))
  }

  // --- retagged: measured, unstamped and unbacked, with prose that uses another tag's word
  w(`${P}/retagged/README.md`, readme('Retagged', 'Decided per [F1](./RESEARCH.md#f1).'))
  w(`${P}/retagged/RESEARCH.md`,
    `# Research\n\n### F1 — a claim <a id="f1"></a>\n> **measured** · **LIVE**\n> The second PR was decided on this number.\n\n## Verification log\n\n| Finding | Verdict |\n|---|---|\n| F1 | \`holds\` |\n`)

  // --- dashes / dashdead / barelink: link forms
  w(`${P}/dashes/README.md`, readme('Dashes', 'See [why](#why--now).\n\n## Why — now\n\nBecause.'))
  w(`${P}/dashdead/README.md`, readme('Dashdead', 'See [why](#why-now).\n\n## Why — now\n\nBecause.'))
  w(`${P}/barelink/README.md`, readme('Barelink', 'See [this](MISSING.md).'))

  // --- wrapped: the drifting path is on the second line of the list
  w(`${P}/wrapped/README.md`, readme('Wrapped', 'Decided per [F1](./RESEARCH.md#f1).'))
  w(`${P}/wrapped/RESEARCH.md`, research('F1', ''))
  w(`${P}/wrapped/probes/01-a.ts`, probe('src/kept.ts,\n *          src/drifts.ts'))

  // --- rfcs / listed: a plans README that is a writing guide, and one that is an index
  w('rfcs/README.md', '# RFCs\n\nNumber them in order. See the [template](https://example.invalid/t).\n')
  w('listed/README.md', '# Plans\n\n- [A](./0001-a.md)\n')
  w('guide/README.md', '# RFCs\n\nFor an example, see [A](./0001-a.md).\n')
  for (const name of ['0001-a', '0002-b', '0003-c', '0004-d']) w(`guide/${name}.md`, readme(name, 'Body.'))
  for (const dir of ['rfcs', 'listed']) for (const name of ['0001-a', '0002-b']) w(`${dir}/${name}.md`, readme(name, 'Body.'))

  // --- terms / unparsed: ids that aren't findings, and findings that aren't parsed
  w(`${P}/terms.md`, readme('Terms', 'Move the files to S3 in Q3.'))
  w(`${P}/unparsed/README.md`, readme('Unparsed', 'Decided per F1.'))
  w(`${P}/unparsed/RESEARCH.md`, '# Research\n\n- F1: the queue drops messages (**measured**)\n')

  // --- flat: one file, with a code block
  w(`${P}/flat.md`, readme('Flat', '```sql\nselect 1;\n```'))

  w('src/kept.ts', 'export const kept = 1\n')
  w('src/drifts.ts', 'export const drifts = 1\n')

  git('add', '-A'); git('commit', '-qm', 'plans')
  const sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()

  // Stamp every SNAP placeholder. `dirlink` gets a dirty-workspace snapshot id to prove
  // `<sha>+<diffHash12>` parses and resolves via its base SHA.
  for (const p of ['clean', 'drifted', 'undetermined', 'archived', 'anchors', 'verdicts', 'rechecked', 'mentioned', 'wrapped']) {
    const f = join(root, P, p, 'RESEARCH.md')
    writeFileSync(f, execFileSync('cat', [f], { encoding: 'utf8' }).replaceAll('SNAP', '`' + sha + '`'))
  }
  // dirlink's dirty-workspace stamp is vouched for by a preserved run manifest.
  const dl = join(root, P, 'dirlink', 'RESEARCH.md')
  writeFileSync(dl, execFileSync('cat', [dl], { encoding: 'utf8' }).replaceAll('SNAP', '`' + sha + '+3f9a17c04be2`'))
  w(`${P}/dirlink/.research-runs/${sha}/20260827T000000Z-aaaa/run.json`,
    JSON.stringify(manifest(sha, '3f9a17c04be2'), null, 2))
  // The manifest advertises workerOutputs.count: 1, so the evidence must exist and match.
  w(`${P}/dirlink/.research-runs/${sha}/20260827T000000Z-aaaa/worker-outputs.json`,
    JSON.stringify({ outputs: [{ workerId: 'w1', output: { findings: [] } }] }, null, 2))
  // stubvouch carries the same snapshot id behind a manifest STUB - it must not vouch.
  w(`${P}/stubvouch/.research-runs/${sha}/20260827T000000Z-bbbb/run.json`,
    JSON.stringify({ runId: '20260827T000000Z-bbbb', snapshotId: `${sha}+3f9a17c04be2` }, null, 2))
  // unvouched carries the same shape with NO manifest behind it.
  const uv = join(root, P, 'unvouched', 'RESEARCH.md')
  writeFileSync(uv, execFileSync('cat', [uv], { encoding: 'utf8' }).replaceAll('SNAP', '`' + sha + '+ffffffffffff`'))
  // badpath is stamped like the rest.
  const sv = join(root, P, 'stubvouch', 'RESEARCH.md')
  writeFileSync(sv, execFileSync('cat', [sv], { encoding: 'utf8' }).replaceAll('SNAP', '`' + sha + '+3f9a17c04be2`'))
  const D = '3f9a17c04be2', DH = D + 'a'.repeat(40 - D.length)
  const sol = join(root, P, 'solovouch', 'RESEARCH.md')
  writeFileSync(sol, execFileSync('cat', [sol], { encoding: 'utf8' }).replaceAll('SNAP', '`' + sha + '+' + D + '`'))
  w(`${P}/solovouch/.research-runs/${sha}/solo-${D}aaaa/snapshot.json`, JSON.stringify({
    kind: 'snapshot-record', schemaVersion: '1', runId: `solo-${D}aaaa`, mode: 'solo',
    plan: `plans/solovouch`, headSha: sha, workspaceHeadSha: sha,
    workspaceDiffHash: DH, snapshotMode: 'materialized', snapshotId: `${sha}+${D}`,
  }, null, 2))
  const ne = join(root, P, 'noevidence', 'RESEARCH.md')
  writeFileSync(ne, execFileSync('cat', [ne], { encoding: 'utf8' }).replaceAll('SNAP', '`' + sha + '+' + D + '`'))
  const nem = manifest(sha, D); nem.plan = 'plans/noevidence'; nem.runId = '20260827T000000Z-cccc'
  w(`${P}/noevidence/.research-runs/${sha}/20260827T000000Z-cccc/run.json`, JSON.stringify(nem, null, 2))
  const bp = join(root, P, 'badpath', 'RESEARCH.md')
  writeFileSync(bp, execFileSync('cat', [bp], { encoding: 'utf8' }).replaceAll('SNAP', '`' + sha + '`'))
  git('add', '-A'); git('commit', '-qm', 'stamp')

  // Later commit touching only src/drifts.ts -> drifted/archived-F1 drift, clean does not.
  w('src/drifts.ts', 'export const drifts = 2\n')
  w('unrelated.txt', 'churn\n')
  git('add', '-A'); git('commit', '-qm', 'edit drifts + unrelated churn')

  // Approved plans. Four commits: measure, approve, build, and one more change to the code.
  // Building edits the code the probes measured, which must not undo the approval.
  const approved = (name, status, extra = '') =>
    w(`${P}/${name}/README.md`, readme(name, 'Decided per [F1](./RESEARCH.md#f1).').replace('📋 Plan', status).replace('> **Owner:** TBD', `> **Owner:** TBD${extra}`))
  const commit = (message) => { git('add', '-A'); git('commit', '-qm', message); return git('rev-parse', 'HEAD').trim() }
  const touches = { building: 'src/app.ts', builddirty: 'src/app.ts', buildlater: 'src/late.ts', buildstale: 'src/early.ts',
    buildunready: 'src/app.ts', buildnocommit: 'src/app.ts', buildelsewhere: 'src/app.ts', buildsquash: 'src/app.ts' }
  for (const f of ['app', 'late', 'early']) w(`src/${f}.ts`, 'export const v = 1\n')
  for (const [name, path] of Object.entries(touches)) w(`${P}/${name}/probes/01-a.ts`, probe(path))
  const measuredAt = commit('code and probes the approved plans measure')
  // buildsquash was measured on a branch whose commits never reach the base branch.
  const base = git('rev-parse', '--abbrev-ref', 'HEAD').trim()
  git('checkout', '-q', '-b', 'side')
  git('commit', '-q', '--allow-empty', '-m', 'measured on a branch')
  const branchSha = git('rev-parse', 'HEAD').trim()
  git('checkout', '-q', base)
  for (const name of Object.keys(touches)) {
    approved(name, name === 'buildunready' ? '📋 Plan — not Ready yet' : name === 'buildsquash' ? '✅ Ready to ticket' : '✅ Ready') // the squash case keeps the older wording
    w(`${P}/${name}/RESEARCH.md`, research('F1', '').replaceAll('SNAP', '`' + (name === 'buildsquash' ? branchSha : measuredAt) + '`'))
  }
  const dirtyId = execFileSync('node', [SNAPSHOT, join(root, P, 'builddirty'), '--publish'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  w(`${P}/builddirty/RESEARCH.md`, research('F1', '').replaceAll('SNAP', '`' + dirtyId + '`'))
  w('src/early.ts', 'export const v = 2\n') // moved before the approval, so buildstale was never current
  const approvedAt = commit('approve the plans')
  for (const name of Object.keys(touches)) {
    const at = { buildnocommit: '', buildelsewhere: '\n> **Approved at:** `0123456789abcdef`' }[name] ?? `\n> **Approved at:** \`${approvedAt}\``
    approved(name, '🏗️ Building', at)
  }
  w('src/app.ts', 'export const v = 2\n')
  const builtAt = commit('build the first change')
  w(`${P}/buildlater/RESEARCH.md`, research('F1', '').replaceAll('SNAP', '`' + builtAt + '`')) // re-measured after approval
  w('src/late.ts', 'export const v = 2\n')
  commit('change code measured after the approval')

  // committed / editedprobe: the documented flow for a new plan. Measure it uncommitted,
  // publish the snapshot, stamp, then commit. editedprobe changes its probe in between.
  for (const name of ['committed', 'editedprobe']) {
    w(`${P}/${name}/README.md`, readme(name, 'Decided per [F1](./RESEARCH.md#f1).'))
    w(`${P}/${name}/RESEARCH.md`, research('F1', ''))
    w(`${P}/${name}/probes/01-a.ts`, probe('src/kept.ts'))
    const id = execFileSync('node', [SNAPSHOT, join(root, P, name), '--publish'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    w(`${P}/${name}/RESEARCH.md`, research('F1', '').replaceAll('SNAP', '`' + id + '`'))
  }
  w(`${P}/editedprobe/probes/01-a.ts`, probe('src/kept.ts') + 'export const threshold = 43\n')
  git('add', '-A'); git('commit', '-qm', 'new plans')

  // `fresh` is stamped with the FINAL head, so behind === 0 and the early-return branch
  // is genuinely exercised. Stamped after the last commit and deliberately left
  // uncommitted - the gate reads the working tree, which is the mid-loop reality this
  // case represents. Stamping it earlier made the fixture pass under the old code too,
  // proving nothing.
  for (const name of ['uncommitted', 'inprogress']) {
    w(`${P}/${name}/README.md`, readme(name, 'Decided per [F1](./RESEARCH.md#f1).'))
    w(`${P}/${name}/RESEARCH.md`, research('F1', ''))
    w(`${P}/${name}/probes/01-a.ts`, probe('src/kept.ts'))
    const id = execFileSync('node', [SNAPSHOT, join(root, P, name), '--publish'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    w(`${P}/${name}/RESEARCH.md`, research('F1', '').replaceAll('SNAP', '`' + id + '`'))
  }
  w(`${P}/uncommitted/probes/01-a.ts`, probe('src/kept.ts') + 'export const threshold = 43\n')

  const headNow = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
  const fr = join(root, P, 'fresh', 'RESEARCH.md')
  writeFileSync(fr, execFileSync('cat', [fr], { encoding: 'utf8' }).replaceAll('SNAP', '`' + headNow + '`'))

  return root
}
