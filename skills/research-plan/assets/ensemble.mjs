#!/usr/bin/env node
// Executable ensemble runner: snapshot, worktree lifecycle, brief assembly, parallel
// worker launch, envelope normalization, schema validation, retry, manifest assembly,
// atomic publish, and the termination rule.
//
// These are deterministic mechanics. Described in prose, every invocation reconstructs
// them and each reconstruction is a chance to drop the locked worktree, skip the
// dependency record, or publish a staging directory. Described in code, they happen the
// same way every time and the prose keeps only what is genuinely judgment: the personas,
// the lenses, the shared baseline, and the correlation rules.
//
//   node ensemble.mjs <plan-dir> [--selection all|claude|codex] [--claude-personas a,b]
//                                [--codex-personas a,b] [--claude-replicas N]
//                                [--codex-replicas N] [--claude-model ID]
//                                [--codex-model ID] [--timeout SECONDS] [--dry-run]
//
// Correlation is NOT here: clustering, canonical tags, and agreement are judgment, and a
// script that guessed at them would be worse than an agent reading the rules.
// The runner publishes worker outputs and the manifest; the agent correlates.

import { readFileSync, writeFileSync, mkdirSync, renameSync, existsSync, statSync, realpathSync, symlinkSync, rmdirSync } from 'node:fs'
import { execFileSync, spawn } from 'node:child_process'
import { join, resolve, relative, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateDoc } from './contracts.mjs'
import {
  briefStandard, buildTopology, classifyAttempt, copyUntrackedFile, createRunId,
  LENSES, lensCoverage, normalizeClaudeEnvelope, planReadInstruction,
} from './ensemble-helpers.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const PERSONAS = ['empiricist', 'adversarial', 'advocate']

// ---------------------------------------------------------------------- arguments
const argv = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = argv.indexOf(`--${name}`)
  return i === -1 ? fallback : argv[i + 1]
}
const planArg = argv.find((a) => !a.startsWith('--') && argv[argv.indexOf(a) - 1]?.startsWith('--') !== true)
if (!planArg || !existsSync(planArg)) die(`no such plan: ${planArg ?? '(missing argument)'}`, 2)

const planPath = realpathSync(resolve(planArg))
const planIsDirectory = statSync(planPath).isDirectory()
const planDir = planIsDirectory ? planPath : dirname(planPath)
const dryRun = argv.includes('--dry-run')
const selection = flag('selection', 'all')
if (!['all', 'claude', 'codex'].includes(selection)) die(`unknown --selection "${selection}"`, 2)

const list = (v) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : [])
const wants = { claude: selection !== 'codex', codex: selection !== 'claude' }
const personas = {
  claude: wants.claude ? list(flag('claude-personas', 'empiricist')) : [],
  codex: wants.codex ? list(flag('codex-personas', 'adversarial')) : [],
}
const replicas = {
  claude: wants.claude ? Number(flag('claude-replicas', 1)) : 0,
  codex: wants.codex ? Number(flag('codex-replicas', 1)) : 0,
}
const models = { claude: flag('claude-model', 'claude-opus-5-5'), codex: flag('codex-model', 'gpt-6-sol') }
const effort = flag('effort', 'high')
const timeoutS = Number(flag('timeout', 900))

// Bounds fail rather than clamp: a silently reduced topology claims coverage it lacks.
for (const cli of ['claude', 'codex']) {
  if (!wants[cli]) continue
  if (!personas[cli].length) die(`--${cli}-personas is empty but ${cli} is selected`, 2)
  for (const p of personas[cli]) if (!PERSONAS.includes(p)) die(`unknown persona "${p}"`, 2)
  if (new Set(personas[cli]).size !== personas[cli].length) die(`--${cli}-personas has duplicates`, 2)
  if (!(replicas[cli] >= 1 && replicas[cli] <= 5)) die(`--${cli}-replicas must be 1..5`, 2)
}
const total = ['claude', 'codex'].reduce((n, c) => n + personas[c].length * replicas[c], 0)
if (total > 12) die(`topology declares ${total} workers - the cap is 12`, 2)
if (total === 0) die('topology declares no workers', 2)

function die(msg, code = 1) { console.error(`ensemble: ${msg}`); process.exit(code) }
const log = (msg) => console.error(`ensemble: ${msg}`)

// ------------------------------------------------------------------------ preflight
const sh = (cmd, args, opts = {}) => {
  try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim() }
  catch { return null }
}
const which = (bin) => sh('sh', ['-c', `command -v ${bin}`])

const TIMEOUT_BIN = which('timeout') || which('gtimeout')
if (!TIMEOUT_BIN) die("need 'timeout' or 'gtimeout' on PATH (macOS: brew install coreutils)", 2)
for (const cli of ['claude', 'codex']) {
  if (!wants[cli]) continue
  if (!which(cli)) die(`--selection "${selection}" needs ${cli} on PATH`, 2)
}
// Fail rather than degrade: a run that silently drops to one backend reports coverage it
// never had. This is the failure the standard names in anti-patterns § 5.
if (wants.claude) {
  const help = sh('claude', ['--help']) ?? ''
  for (const f of ['--json-schema', '--model', '--effort', '--safe-mode', '--permission-mode',
                   '--no-session-persistence']) {
    if (!help.includes(f)) die(`installed claude CLI does not advertise ${f}`, 2)
  }
}
if (wants.codex) {
  const help = sh('codex', ['exec', '--help']) ?? ''
  for (const f of ['--model', '--cd', '--output-schema', '--json', '--sandbox', '--config',
                   '--ignore-user-config', '--ignore-rules', '--ephemeral']) {
    if (!help.includes(f)) die(`installed codex CLI does not advertise ${f}`, 2)
  }
}
// Workers run on the existing CLI login. A logged-out CLI fails every worker it owns only
// after the worktree exists and the retries are spent; asking first costs nothing.
if (wants.claude) {
  let auth = null
  try { auth = JSON.parse(sh('claude', ['auth', 'status']) ?? 'null') } catch { /* not JSON: not a login */ }
  if (auth?.loggedIn !== true) {
    die('claude is not logged in - `claude auth status` must report loggedIn: true (run `claude auth login`)', 2)
  }
}
// `codex login status` answers on stderr; its exit code is the contract.
if (wants.codex && sh('codex', ['login', 'status']) === null) {
  die('codex is not logged in - `codex login status` must exit 0 (run `codex login`)', 2)
}

// A reference doc missing a briefed section is a broken install, not a run: fail before
// anything is created.
let standard
try { standard = briefStandard((name) => readFileSync(join(HERE, '..', 'references', name), 'utf8')) }
catch (e) { die(e.message, 2) }

// ------------------------------------------------------------------------- snapshot
const snap = JSON.parse(sh('node', [join(HERE, 'snapshot.mjs'), planPath, '--json']) ?? 'null')
if (!snap) die('could not compute the plan snapshot', 2)
const repoRoot = realpathSync(sh('git', ['rev-parse', '--show-toplevel'], { cwd: planDir }))
log(`snapshot ${snap.snapshotId} (${snap.snapshotMode})`)

// --------------------------------------------------------------------- run topology
const workers = buildTopology({ personas, replicas, models, effort })
log(`topology: ${workers.map((w) => `${w.workerId}=${w.cli}/${w.persona}/${w.lens}`).join(' ')}`)

// Every execution gets its own immutable evidence directory. The enclosing head SHA and
// the manifest carry snapshot identity; runId distinguishes legitimate re-runs of that
// same snapshot with different workers, models, or outcomes.
const runId = createRunId()
const runsRoot = join(planDir, '.research-runs', snap.headSha)
const staging = join(runsRoot, `.tmp-${runId}`)
const final = join(runsRoot, runId)
if (existsSync(final)) die(`run directory already exists: ${relative(planDir, final)} (a run is never overwritten)`, 2)

// ------------------------------------------------------------- worktree + termination
let worktree = null
let cleanupSucceeded = null
let cleanupError = null

function cleanupWorktree() {
  if (cleanupSucceeded !== null) return
  // Runs exactly once for every terminal state, as a `finally`. Cleanup happens FIRST so
  // the manifest records what actually happened - a leak recorded beats a leak hidden.
  if (worktree) {
    sh('git', ['worktree', 'unlock', worktree], { cwd: planDir })
    const removed = sh('git', ['worktree', 'remove', '--force', '--force', worktree], { cwd: planDir })
    sh('git', ['worktree', 'prune'], { cwd: planDir })
    cleanupSucceeded = removed !== null || !existsSync(worktree)
    if (!cleanupSucceeded) cleanupError = `could not remove ${worktree}`
  } else {
    cleanupSucceeded = true
  }
}

/** Setup failed before any worker launched: there is no run to record, so leave nothing. */
function abortSetup(reason) {
  cleanupWorktree()
  removeEmptyRunDirs()
  die(`setup failed, no worker launched: ${reason}${cleanupSucceeded ? '' : ` (and ${cleanupError})`}`)
}

function removeEmptyRunDirs() {
  for (const dir of [runsRoot, dirname(runsRoot)]) {
    try { rmdirSync(dir) } catch { /* preserve non-empty pre-existing audit trails */ }
  }
}

// An interrupted run must not leave paid workers going or a locked worktree behind.
const running = new Set()
let interrupted = false
for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) {
  process.on(signal, async () => {
    if (interrupted) return
    interrupted = true
    log(`${signal}: stopping ${running.size} worker(s)`)
    // `timeout` passes the signal on to the CLI it wraps.
    const closed = Promise.all([...running].map((p) => new Promise((done) => p.once('close', done))))
    for (const p of running) p.kill('SIGTERM')
    await Promise.race([closed, new Promise((done) => setTimeout(done, 10_000))])
    for (const p of running) p.kill('SIGKILL')
    cleanupWorktree()
    removeEmptyRunDirs()
    log(`interrupted, nothing published${existsSync(staging) ? `; partial output is in ${staging}` : ''}${cleanupSucceeded ? '' : ` (${cleanupError})`}`)
    process.exit(code)
  })
}

function terminate(status, extra = {}) {
  cleanupWorktree()

  // Output gathered while the head moved describes a commit the plan has left. It stays
  // under each attempt for inspection, and the manifest doesn't offer it as evidence.
  const usable = status === 'stale' ? [] : workers.filter((w) => w.status === 'ok' || w.status === 'degraded')
  const manifest = {
    runId, status, plan: relative(repoRoot, planPath) || '.',
    headSha: snap.headSha, workspaceHeadSha: snap.workspaceHeadSha,
    workspaceDiffHash: snap.workspaceDiffHash, snapshotMode: snap.snapshotMode,
    snapshotId: snap.snapshotId, changedFiles: snap.changedFiles,
    ensemble: {
      selection, claudePersonas: personas.claude, codexPersonas: personas.codex,
      claudeReplicas: replicas.claude, codexReplicas: replicas.codex,
      claudeModel: wants.claude ? models.claude : null,
      codexModel: wants.codex ? models.codex : null,
      effort,
    },
    dependencies: depRecord,
    workers: workers.map((w) => ({
      workerId: w.workerId, cli: w.cli, persona: w.persona, lens: w.lens,
      model: w.model, effort: w.effort, status: w.status ?? 'crashed',
      executionMode: w.executionMode ?? 'static', attempts: w.attempts,
    })),
    lensCoverage: lensCoverage(workers),
    coverageGaps: LENSES.filter((l) => !workers.some((w) => w.lens === l))
      .map((l) => `lens "${l}" received no dedicated pass`),
    failures: workers.filter((w) => w.status !== 'ok')
      .map((w) => ({ workerId: w.workerId, status: w.status ?? 'crashed', reason: w.reason ?? 'unknown' })),
    workerOutputs: usable.length ? { path: 'worker-outputs.json', count: usable.length } : null,
    cleanupSucceeded, cleanupError,
    ...extra,
  }

  mkdirSync(staging, { recursive: true })
  if (manifest.workerOutputs) {
    // The manifest advertises evidence, so the evidence must exist with a matching count.
    writeFileSync(join(staging, 'worker-outputs.json'),
      JSON.stringify({ outputs: usable.map((w) => ({ workerId: w.workerId, output: w.output })) }, null, 2))
  }
  writeFileSync(join(staging, 'run.json'), JSON.stringify(manifest, null, 2) + '\n')

  const errs = validateDoc(manifest, 'run')
  if (errs.length) {
    // A broken manifest is worse than an unpublished run: leave it for inspection.
    log(`manifest failed validation, NOT publishing:\n  ${errs.slice(0, 5).join('\n  ')}`)
    log(`staging left at ${staging}`)
    process.exit(1)
  }
  renameSync(staging, final)
  log(`published ${relative(planDir, final)} (${status})`)
  console.log(final)
  process.exit(status === 'aborted' || status === 'stale' ? 1 : 0)
}

let depRecord = { mode: 'none', note: 'not provisioned' }

try {
  worktree = join(runsRoot, `.wt-${runId}`)
  mkdirSync(dirname(worktree), { recursive: true })
  sh('git', ['worktree', 'add', '--detach', '--lock', worktree, snap.headSha], { cwd: planDir })
  if (!existsSync(worktree)) die('could not create the pinned worktree', 2)

  // Verified OUTSIDE the model, per the standard.
  const wtHead = sh('git', ['rev-parse', '--short', 'HEAD'], { cwd: worktree })
  if (wtHead !== snap.headSha) abortSetup(`the worktree is at ${wtHead}, not ${snap.headSha}`)

  // Materialize a dirty plan, or workers audit a version that excludes the very edits
  // being audited while findings are stamped with the snapshot that includes them.
  if (snap.snapshotMode === 'materialized') {
    // Untrimmed, unlike `sh`: a patch can end in a blank context line, and losing it is a
    // corrupt patch.
    const patch = execFileSync('git', ['diff', '--binary', '--no-ext-diff', '--src-prefix=a/', '--dst-prefix=b/', 'HEAD', '--', planPath], { cwd: planDir, maxBuffer: 1 << 28 })
    if (patch.length) execFileSync('git', ['apply', '--whitespace=nowarn'], { cwd: worktree, input: patch })
    // Same exclusion as the hash: `.research-runs` is the audit trail, not the plan, and
    // copying it in would put a previous run's records inside the tree being audited.
    // statSync guards the copy - git can list a path that is not a regular file.
    const untracked = (sh('git', ['ls-files', '-o', '--exclude-standard', '--full-name', '-z', '--', planPath,
                                  ':(exclude,glob)**/.research-runs/**', ':(exclude,glob).research-runs/**'],
                          { cwd: planDir }) ?? '').split('\0').filter(Boolean)
    for (const f of untracked) {
      const src = join(repoRoot, f)
      if (!existsSync(src) || !statSync(src).isFile()) continue
      copyUntrackedFile(src, join(worktree, f))
    }
    log('materialized the dirty plan state into the worktree')
  }

  // A worker that cannot execute degrades silently to reading; record which mode it got.
  const hostModules = join(repoRoot, 'node_modules')
  if (existsSync(hostModules)) {
    try { symlinkSync(hostModules, join(worktree, 'node_modules')); depRecord = { mode: 'symlinked', note: 'host node_modules symlinked' } }
    catch (e) { depRecord = { mode: 'none', note: `symlink failed: ${e.code}` } }
  } else {
    depRecord = { mode: 'none', note: 'no host node_modules to link; workers cannot run plan probes' }
  }
  log(`dependencies: ${depRecord.mode} (${depRecord.note})`)

  if (dryRun) {
    cleanupWorktree()
    // Dry-run proves setup only. It does not audit the plan and therefore must not leave
    // a manifest that the provenance gate could mistake for audit evidence.
    removeEmptyRunDirs()
    if (!cleanupSucceeded) die(`--dry-run cleanup failed: ${cleanupError}`)
    log('--dry-run: preflight, snapshot, worktree, materialization, and cleanup verified; nothing published')
    process.exit(0)
  }

  const schemaPath = join(HERE, 'worker-report.schema.json')
  const brief = (w) => [
    `You are an ensemble research worker auditing a design plan. Return ONLY JSON matching the provided schema.`,
    ``,
    `workerId: ${w.workerId}`, `cli: ${w.cli}`, `persona: ${w.persona}`, `lens: ${w.lens}`,
    `headSha: ${snap.headSha}`, `snapshotId: ${snap.snapshotId}`,
    `Set these fields in your output to exactly the values above.`,
    ``,
    standard,
    ``,
    `## The plan`,
    planReadInstruction(relative(repoRoot, planPath), planIsDirectory),
    ``,
    `## Constraints`,
    `- READ-ONLY. Do not modify any file.`,
    `- localId is worker-local (W1, W2...). NEVER emit a plan-style id as a localId.`,
    `- If you could not run the plan's probes, set executionMode to "static".`,
    `- summary.baselineCovered is about every item under "The shared baseline" above, and`,
    `  lensCovered about your lens's required passes. Both must honestly reflect what you covered.`,
  ].join('\n')

  const launch = (w, attempt) => new Promise((done) => {
    const dir = join(staging, w.workerId, `attempt-${attempt}`)
    mkdirSync(dir, { recursive: true })
    const t0 = Date.now()
    const args = w.cli === 'claude'
      ? [`--signal=TERM`, `--kill-after=30s`, `${timeoutS}s`, 'claude', '-p', '--output-format', 'json',
         '--json-schema', readFileSync(schemaPath, 'utf8'), '--model', w.model, '--effort', w.effort,
         '--safe-mode', '--no-session-persistence', '--permission-mode', 'plan']
      : [`--signal=TERM`, `--kill-after=30s`, `${timeoutS}s`, 'codex', 'exec', '-s', 'read-only',
         '--ephemeral', '--ignore-user-config', '--ignore-rules', '--model', w.model,
         '--config', `model_reasoning_effort="${w.effort}"`,
         '--cd', worktree, '--output-schema', schemaPath, '-o', join(dir, 'output.json'), '--json']
    const out = [], err = []
    const p = spawn(TIMEOUT_BIN, args, { cwd: worktree })
    running.add(p)
    p.stdin.end(brief(w))
    p.stdout.on('data', (d) => out.push(d))
    p.stderr.on('data', (d) => err.push(d))
    p.on('close', (code) => {
      running.delete(p)
      if (interrupted) return // the signal handler ends the run; don't start a retry
      writeFileSync(join(dir, w.cli === 'claude' ? 'envelope.json' : 'events.jsonl'), Buffer.concat(out))
      writeFileSync(join(dir, 'stderr.log'), Buffer.concat(err))
      done({ dir, code, durationMs: Date.now() - t0 })
    })
  })

  const normalize = (w, dir) => {
    if (w.cli === 'codex') {
      const f = join(dir, 'output.json')
      return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null
    }
    const payload = normalizeClaudeEnvelope(JSON.parse(readFileSync(join(dir, 'envelope.json'), 'utf8')))
    if (payload) writeFileSync(join(dir, 'output.json'), JSON.stringify(payload, null, 2))
    return payload
  }

  log(`launching ${workers.length} worker(s)...`)
  await Promise.all(workers.map(async (w) => {
    for (let attempt = 1; attempt <= 2; attempt++) {
      const { dir, code, durationMs } = await launch(w, attempt)
      const rel = (f) => relative(staging, join(dir, f))
      let output = null, normalizeError = null
      if (code === 0) {
        try { output = normalize(w, dir) } catch (e) { normalizeError = e.message }
      }
      const { status, reason } = classifyAttempt({
        exitCode: code, output, normalizeError,
        expected: { workerId: w.workerId, cli: w.cli, persona: w.persona, lens: w.lens, headSha: snap.headSha },
        timeoutSeconds: timeoutS,
        validate: (doc) => validateDoc(doc, 'worker'),
      })
      w.attempts.push({ status, reason, durationMs, exitCode: code,
                        outputPath: rel('output.json'), logPath: rel('stderr.log') })
      w.status = status; w.reason = reason
      w.executionMode = output?.executionMode ?? 'static'
      w.output = output
      if (status === 'ok' || status === 'degraded') break
    }
    log(`  ${w.workerId} ${w.cli}/${w.persona}/${w.lens} -> ${w.status}`)
  }))

  // The head must not have moved under us.
  if (sh('git', ['rev-parse', '--short', 'HEAD'], { cwd: planDir }) !== snap.headSha) terminate('stale')

  const ok = workers.filter((w) => w.status === 'ok').length
  const usable = workers.filter((w) => w.status === 'ok' || w.status === 'degraded').length
  terminate(usable === 0 ? 'aborted' : ok > 0 ? 'complete' : 'degraded')
} catch (e) {
  if (!workers.some((w) => w.attempts.length)) abortSetup(e.message)
  log(`unhandled: ${e.message}`)
  terminate('aborted')
}
