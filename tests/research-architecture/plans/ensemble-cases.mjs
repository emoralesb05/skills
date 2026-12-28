#!/usr/bin/env node
// Behavioural tests for the deterministic ensemble helpers. These cases cover runner
// mechanics without invoking a model or requiring the Claude/Codex CLIs.
//
// Run: node tests/research-architecture/plans/ensemble-cases.mjs

import { execFileSync } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  briefStandard,
  buildTopology,
  classifyAttempt,
  copyUntrackedFile,
  createRunId,
  lensCoverage,
  normalizeClaudeEnvelope,
  planReadInstruction,
} from '../../../skills/research-architecture/assets/ensemble-helpers.mjs'
import { validateDoc } from '../../../skills/research-architecture/assets/contracts.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const RUNNER = join(here, '..', '..', '..', 'skills', 'research-architecture', 'assets', 'ensemble.mjs')
const reference = (name) => readFileSync(join(here, '..', '..', '..', 'skills', 'research-architecture', 'references', name), 'utf8')

// Stand-ins for the two worker CLIs. Each answers the preflight (help text, login) and,
// launched as a worker, returns a valid report for the identity in its brief. FIXTURE_*
// switches make one misbehave; FIXTURE_CAPTURE records what the runner actually sent.
const FAKE_HELP = {
  claude: '--json-schema --model --effort --safe-mode --permission-mode --no-session-persistence',
  codex: '--model --cd --output-schema --json --sandbox --config --ignore-user-config --ignore-rules --ephemeral',
}
const fakeCli = (cli) => [
  '#!/usr/bin/env node',
  "const { readFileSync, writeFileSync } = require('node:fs')",
  "const { join } = require('node:path')",
  'const args = process.argv.slice(2)',
  'const env = process.env',
  "if (args.includes('--help')) {",
  `  console.log(${JSON.stringify(FAKE_HELP[cli])}.split(' ').filter((f) => f !== env.FIXTURE_HELP_OMITS).join(' '))`,
  '  process.exit(0)',
  '}',
  ...(cli === 'claude' ? [
    "if (args[0] === 'auth' && args[1] === 'status') {",
    "  console.log(JSON.stringify({ loggedIn: env.FIXTURE_LOGGED_OUT !== 'claude' }))",
    '  process.exit(0)',
    '}',
  ] : [
    "if (args[0] === 'login' && args[1] === 'status') process.exit(env.FIXTURE_LOGGED_OUT === 'codex' ? 1 : 0)",
  ]),
  "const brief = readFileSync(0, 'utf8')",
  "const field = (name) => brief.match(new RegExp('^' + name + ': (.+)$', 'm'))?.[1]",
  'const report = {',
  "  workerId: field('workerId'), cli: field('cli'), persona: field('persona'), lens: field('lens'),",
  "  headSha: field('headSha'), snapshotId: field('snapshotId'), executionMode: 'static',",
  "  summary: { baselineCovered: true, lensCovered: true, statement: 'fixture worker covered its brief' },",
  '  findings: [], openQuestions: [], coverageGaps: [],',
  '}',
  "if (env.FIXTURE_MOVES_HEAD) require('node:child_process').execFileSync('git', ['commit', '-q', '--allow-empty', '-m', 'moved'], { cwd: env.FIXTURE_MOVES_HEAD })",
  "if (env.FIXTURE_HANGS) { writeFileSync(env.FIXTURE_HANGS, String(process.pid)); setInterval(() => {}, 1000); return }",
  'if (env.FIXTURE_CAPTURE) {',
  "  writeFileSync(join(env.FIXTURE_CAPTURE, report.workerId + '.json'), JSON.stringify({ args, brief }))",
  '}',
  cli === 'claude'
    ? "console.log(JSON.stringify({ type: 'result', structured_output: report }))"
    : "writeFileSync(args[args.indexOf('-o') + 1], JSON.stringify(report))",
  '',
].join('\n')

const CASES = []
const test = (name, fn) => CASES.push({ name, fn })

function withFakeRunner(fn) {
  const root = mkdtempSync(join(tmpdir(), 'ensemble-runner-'))
  try {
    const plan = join(root, 'plans', 'p')
    const bin = join(root, 'bin')
    const capture = join(root, 'capture')
    for (const dir of [plan, bin, capture]) mkdirSync(dir, { recursive: true })
    writeFileSync(join(plan, 'README.md'), '# P\n')
    writeFileSync(join(bin, 'timeout'), '#!/bin/sh\nshift 3\nexec "$@"\n')
    for (const cli of ['claude', 'codex']) writeFileSync(join(bin, cli), fakeCli(cli))
    for (const name of ['timeout', 'claude', 'codex']) chmodSync(join(bin, name), 0o755)

    const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'ignore' })
    git('init', '-q')
    git('config', 'user.email', 'fixtures@example.invalid')
    git('config', 'user.name', 'fixtures')
    git('config', 'commit.gpgsign', 'false')
    git('add', '-A')
    git('commit', '-qm', 'init')

    // Codex-only unless a case selects otherwise.
    const run = (args = [], env = {}) => execFileSync('node', [
      RUNNER, plan, ...(args.includes('--selection') ? [] : ['--selection', 'codex']), ...args,
    ], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, FIXTURE_CAPTURE: capture, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim()
    // What each launched worker was handed, keyed by cli.
    const launched = () => Object.fromEntries(readdirSync(capture).map((name) => {
      const sent = JSON.parse(readFileSync(join(capture, name), 'utf8'))
      return [sent.brief.match(/^cli: (.+)$/m)[1], sent]
    }))
    fn({ root, plan, git, run, launched, bin })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

// The runner's refusal, or an error if it went ahead.
function refusal(fn) {
  try {
    fn()
  } catch (error) {
    if (typeof error.status === 'number') return { status: error.status, stderr: String(error.stderr) }
    throw error
  }
  throw new Error('the runner went ahead')
}

test('re-runs of the same snapshot receive distinct collision-resistant ids', () => {
  const first = createRunId(1_725_000_000_000, '00000000-0000-4000-8000-000000000001')
  const second = createRunId(1_725_000_000_000, '00000000-0000-4000-8000-000000000002')
  if (first === second) throw new Error('two executions reused a run id')
  if (!first.startsWith('ens-1725000000000-')) throw new Error(`unexpected id: ${first}`)
})

test('dry-run verifies setup and cleanup without publishing evidence', () => {
  withFakeRunner(({ plan, run }) => {
    const output = run(['--dry-run'])
    if (output) throw new Error(`dry-run published a path: ${output}`)
    if (existsSync(join(plan, '.research-runs'))) throw new Error('dry-run left an audit-trail directory')
  })
})

test('a dirty plan whose diff ends in a blank context line materializes', () => {
  withFakeRunner(({ plan, git, run }) => {
    const text = '# P\n\nintro\n\nend\n\nmore\n\nlast\n'
    writeFileSync(join(plan, 'README.md'), text)
    git('commit', '-qam', 'longer')
    writeFileSync(join(plan, 'README.md'), text.replace('intro', 'edited'))
    run(['--dry-run'])
  })
})

test('a dirty binary file in the plan materializes', () => {
  withFakeRunner(({ plan, git, run }) => {
    writeFileSync(join(plan, 'shot.bin'), Buffer.from([0, 1, 2, 3, 0, 255]))
    git('add', '-A'); git('commit', '-qm', 'binary')
    writeFileSync(join(plan, 'shot.bin'), Buffer.from([0, 9, 9, 9, 0, 254, 7]))
    run(['--dry-run'])
  })
})

test('a run whose head moved publishes a stale manifest that offers no evidence', () => {
  withFakeRunner(({ root, plan, run }) => {
    const { status, stderr } = refusal(() => run([], { FIXTURE_MOVES_HEAD: root }))
    if (status !== 1) throw new Error(`exit ${status}`)
    const base = join(plan, '.research-runs')
    const [sha] = readdirSync(base)
    const [id] = readdirSync(join(base, sha)).filter((name) => !name.startsWith('.'))
    if (!id) throw new Error(`nothing published: ${stderr}`)
    const manifest = JSON.parse(readFileSync(join(base, sha, id, 'run.json'), 'utf8'))
    if (manifest.status !== 'stale' || manifest.workerOutputs !== null) throw new Error(JSON.stringify(manifest.status))
  })
})

test('an interrupted run stops its worker and removes its worktree', () => {
  withFakeRunner(({ root, plan, bin }) => {
    const pidFile = join(root, 'worker.pid')
    // The runner needs an event loop to receive the signal, so a shell drives it.
    const script = `node "$1" "$2" --selection codex & r=$!
      for i in $(seq 100); do [ -s "$3" ] && break; sleep 0.1; done
      kill -TERM $r; wait $r; echo "exit $?"`
    const out = execFileSync('bash', ['-c', script, 'x', RUNNER, plan, pidFile], {
      cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, FIXTURE_HANGS: pidFile },
    })
    if (!out.includes('exit 143')) throw new Error(out)
    const pid = Number(readFileSync(pidFile, 'utf8'))
    let alive = true
    try { process.kill(pid, 0) } catch { alive = false }
    if (alive) { process.kill(pid, 'SIGKILL'); throw new Error('the worker outlived the runner') }
    const trees = execFileSync('git', ['worktree', 'list'], { cwd: root, encoding: 'utf8' }).trim().split('\n')
    if (trees.length !== 1) throw new Error(`worktree left behind: ${trees[1]}`)
  })
})

test('the default topology is the one ensemble.md describes', () => {
  withFakeRunner(({ run, launched }) => {
    run(['--selection', 'all'])
    const doc = reference('ensemble.md').match(/\*\*(\d+)\s+workers\*\*/)?.[1]
    const count = Object.keys(launched()).length
    if (String(count) !== doc) throw new Error(`runner launched ${count}, the doc says ${doc}`)
  })
})

test('runner publishes the worker-output bundle its manifest advertises', () => {
  withFakeRunner(({ run }) => {
    const published = run()
    const manifest = JSON.parse(readFileSync(join(published, 'run.json'), 'utf8'))
    if (manifest.workerOutputs?.path !== 'worker-outputs.json') {
      throw new Error(`unexpected workerOutputs pointer: ${JSON.stringify(manifest.workerOutputs)}`)
    }
    const bundle = JSON.parse(readFileSync(join(published, manifest.workerOutputs.path), 'utf8'))
    if (!Array.isArray(bundle.outputs)) throw new Error(`missing outputs array: ${JSON.stringify(bundle)}`)
    if (bundle.outputs.length !== manifest.workerOutputs.count) {
      throw new Error(`${bundle.outputs.length} output(s), manifest says ${manifest.workerOutputs.count}`)
    }
    if (bundle.outputs[0]?.workerId !== manifest.workers[0]?.workerId) {
      throw new Error('published output is not joined to its manifest worker')
    }
  })
})

// ------------------------------------------------------------------------- brief

test('every worker is briefed with the shared baseline it must attest to covering', () => {
  const doc = reference('ensemble.md')
  const from = doc.indexOf('## The shared baseline')
  const to = doc.indexOf('## Topology')
  if (from === -1 || to <= from) throw new Error('ensemble.md no longer has the baseline ahead of the topology')
  const baseline = doc.slice(from, to).trim()
  const topology = doc.slice(to, doc.indexOf('## Pinning')).trim()
  // A link a worker cannot follow from the plan's worktree is not part of its brief.
  const linked = Array.from(baseline.matchAll(/\]\(\.\/([\w.-]+\.md)\)/g), (m) => m[1])

  withFakeRunner(({ run, launched }) => {
    run(['--selection', 'all'])
    const sent = launched()
    for (const cli of ['claude', 'codex']) {
      const brief = sent[cli]?.brief
      if (!brief) throw new Error(`no ${cli} worker was launched`)
      if (!brief.includes(baseline)) throw new Error(`the ${cli} brief omits the shared baseline`)
      if (!brief.includes(topology)) throw new Error(`the ${cli} brief omits the topology`)
      for (const name of linked) {
        if (!brief.includes(reference(name).trim())) throw new Error(`the ${cli} brief links ${name} without including it`)
      }
    }
  })
})

test('a reference doc missing a briefed section fails loudly, never briefs without it', () => {
  const withoutBaseline = '# Ensemble research\n\n## Topology\n\nPersonas are posture.\n'
  let message = null
  try { briefStandard(() => withoutBaseline) } catch (error) { message = error.message }
  if (!message?.includes('## The shared baseline')) throw new Error(`expected a named missing section, got: ${message}`)
})

// ---------------------------------------------------------------- launch + preflight

test('workers launch read-only, with no saved session, user config, or rules', () => {
  withFakeRunner(({ run, launched }) => {
    run(['--selection', 'all'])
    const { claude, codex } = launched()
    const has = (args, ...seq) => args.some((_, i) => seq.every((v, j) => args[i + j] === v))
    for (const flag of [['--safe-mode'], ['--no-session-persistence'], ['--permission-mode', 'plan']]) {
      if (!has(claude.args, ...flag)) throw new Error(`claude launched without ${flag.join(' ')}`)
    }
    for (const flag of [['-s', 'read-only'], ['--ephemeral'], ['--ignore-user-config'], ['--ignore-rules']]) {
      if (!has(codex.args, ...flag)) throw new Error(`codex launched without ${flag.join(' ')}`)
    }
  })
})

test('preflight refuses a logged-out CLI before anything is created', () => {
  for (const cli of ['claude', 'codex']) {
    withFakeRunner(({ plan, run, launched }) => {
      const { status, stderr } = refusal(() => run(['--selection', cli], { FIXTURE_LOGGED_OUT: cli }))
      if (status !== 2) throw new Error(`logged-out ${cli} exited ${status}: ${stderr}`)
      if (!stderr.includes(`${cli} is not logged in`)) throw new Error(`unexpected refusal: ${stderr}`)
      if (Object.keys(launched()).length) throw new Error(`a worker was launched on a logged-out ${cli}`)
      if (existsSync(join(plan, '.research-runs'))) throw new Error('a refused run left an audit-trail directory')
    })
  }
})

test('preflight refuses a CLI that does not advertise a flag the launch passes', () => {
  const required = [['claude', '--no-session-persistence'], ['codex', '--ephemeral'], ['codex', '--ignore-rules']]
  for (const [cli, flag] of required) {
    withFakeRunner(({ run, launched }) => {
      const { status, stderr } = refusal(() => run(['--selection', cli], { FIXTURE_HELP_OMITS: flag }))
      if (status !== 2) throw new Error(`${cli} without ${flag} exited ${status}: ${stderr}`)
      if (!stderr.includes(`does not advertise ${flag}`)) throw new Error(`unexpected refusal: ${stderr}`)
      if (Object.keys(launched()).length) throw new Error(`a worker was launched without ${flag}`)
    })
  }
})

test('untracked executable mode survives materialization', () => {
  const root = mkdtempSync(join(tmpdir(), 'ensemble-copy-'))
  try {
    const source = join(root, 'source', 'probe.sh')
    const destination = join(root, 'worktree', 'plans', 'p', 'probe.sh')
    mkdirSync(join(root, 'source'), { recursive: true })
    writeFileSync(source, '#!/bin/sh\nexit 0\n')
    chmodSync(source, 0o755)
    copyUntrackedFile(source, destination)
    if ((statSync(destination).mode & 0o777) !== 0o755) {
      throw new Error(`materialized mode is ${(statSync(destination).mode & 0o777).toString(8)}`)
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('directory plans tell workers to read the directory', () => {
  const instruction = planReadInstruction('plans/catalog', true)
  if (instruction !== 'Read every file under plans/catalog.') throw new Error(instruction)
})

test('flat plans tell workers to read the file', () => {
  const instruction = planReadInstruction('plans/catalog.md', false)
  if (instruction !== 'Read plans/catalog.md.') throw new Error(instruction)
  if (instruction.includes('/.')) throw new Error(`flat plan treated as a directory: ${instruction}`)
})

// ---------------------------------------------------------------------- topology

test('lens assignment is balanced: nothing repeats before every lens has a worker', () => {
  const workers = buildTopology({
    personas: { claude: ['empiricist', 'adversarial'], codex: ['empiricist', 'adversarial'] },
    replicas: { claude: 1, codex: 1 }, models: { claude: 'c', codex: 'x' }, effort: 'high',
  })
  const lenses = workers.map((w) => w.lens)
  if (new Set(lenses).size !== lenses.length) throw new Error(`repeated lens in ${lenses.join(',')}`)
  if (new Set(workers.map((w) => w.workerId)).size !== workers.length) throw new Error('duplicate workerId')
})

test('a six-worker topology covers all five lenses before repeating', () => {
  const workers = buildTopology({
    personas: { claude: ['empiricist', 'adversarial', 'advocate'], codex: [] },
    replicas: { claude: 2, codex: 0 }, models: { claude: 'c', codex: null }, effort: 'high',
  })
  if (workers.length !== 6) throw new Error(`expected 6 workers, got ${workers.length}`)
  if (new Set(workers.slice(0, 5).map((w) => w.lens)).size !== 5) throw new Error('first five workers did not cover five lenses')
})

// ---------------------------------------------------------------- lens coverage

test('a degraded worker yields static-only coverage, never primary', () => {
  const workers = [{ lens: 'evidence', status: 'degraded' }, { lens: 'mechanism', status: 'ok' }]
  const cov = Object.fromEntries(lensCoverage(workers).map((c) => [c.lens, c.coverage]))
  if (cov.evidence !== 'static-only') throw new Error(`evidence is ${cov.evidence}`)
  if (cov.mechanism !== 'primary') throw new Error(`mechanism is ${cov.mechanism}`)
  if (cov.constraint !== 'baseline-only') throw new Error(`shared-baseline lens is ${cov.constraint}`)
})

test('an all-failed run reports no coverage, including assigned lenses', () => {
  const workers = [{ lens: 'evidence', status: 'crashed' }, { lens: 'mechanism', status: 'timeout' }]
  const wrong = lensCoverage(workers).filter((c) => c.coverage !== 'none')
  if (wrong.length) throw new Error(`failed workers claimed coverage: ${JSON.stringify(wrong)}`)
})

test('the manifest validator rejects coverage that worker outcomes do not support', () => {
  const file = join(here, '..', 'positive', 'run-aborted-cleanup-failed.json')
  const manifest = JSON.parse(readFileSync(file, 'utf8'))
  manifest.lensCoverage.find((c) => c.lens === 'evidence').coverage = 'baseline-only'
  const errors = validateDoc(manifest, 'run')
  if (!errors.some((e) => e.includes('worker outcomes require "none"'))) {
    throw new Error(`validator accepted overstated coverage: ${errors.join('; ')}`)
  }
})

// ------------------------------------------------------------------- normalize

test('normalizes the array envelope shape', () => {
  const out = normalizeClaudeEnvelope([{ type: 'system' }, { type: 'result', structured_output: { workerId: 'w1' } }])
  if (out?.workerId !== 'w1') throw new Error(JSON.stringify(out))
})

test('normalizes the object envelope shape, including a nested result', () => {
  if (normalizeClaudeEnvelope({ structured_output: { workerId: 'w1' } })?.workerId !== 'w1') throw new Error('top level failed')
  if (normalizeClaudeEnvelope({ result: { structured_output: { workerId: 'w2' } } })?.workerId !== 'w2') throw new Error('nested failed')
})

test('parses a payload delivered as a JSON string', () => {
  if (normalizeClaudeEnvelope({ structured_output: '{"workerId":"w1"}' })?.workerId !== 'w1') throw new Error('string payload failed')
})

test('rejects missing, null, and non-object payloads rather than guessing', () => {
  for (const raw of [[], [{ type: 'system' }], {}, { structured_output: null }, { structured_output: '"a string"' }, { structured_output: [1, 2] }]) {
    if (normalizeClaudeEnvelope(raw) !== null) throw new Error(`accepted ${JSON.stringify(raw)}`)
  }
})

test('rejects an object carrying both Claude envelope shapes as ambiguous', () => {
  const raw = {
    structured_output: { workerId: 'top' },
    result: { structured_output: { workerId: 'nested' } },
  }
  if (normalizeClaudeEnvelope(raw) !== null) throw new Error('accepted conflicting envelope payloads')
})

// -------------------------------------------------------------------- classify

const expected = { workerId: 'w1', cli: 'claude', persona: 'empiricist', lens: 'evidence', headSha: 'abc1234' }
const good = { ...expected, executionMode: 'executing' }
const classify = (over = {}) => classifyAttempt({
  exitCode: 0, output: good, normalizeError: null, expected, timeoutSeconds: 900,
  validate: () => [], ...over,
})

test('a clean executing worker is ok', () => {
  const { status } = classify()
  if (status !== 'ok') throw new Error(status)
})

test('the timeout wrapper exit codes map to timeout, not crashed', () => {
  for (const code of [124, 137]) {
    const { status, reason } = classify({ exitCode: code })
    if (status !== 'timeout') throw new Error(`exit ${code} -> ${status}`)
    if (!reason.includes('900')) throw new Error(reason)
  }
})

test('any other non-zero exit is crashed', () => {
  if (classify({ exitCode: 1 }).status !== 'crashed') throw new Error('exit 1 not crashed')
})

test('a stale head is stale, not invalid — the output describes another commit', () => {
  const { status } = classify({ output: { ...good, headSha: 'deadbee' } })
  if (status !== 'stale') throw new Error(status)
})

test('an identity mismatch is rejected and names the field', () => {
  for (const key of ['workerId', 'cli', 'persona', 'lens']) {
    const { status, reason } = classify({ output: { ...good, [key]: 'wrong' } })
    if (status !== 'invalid') throw new Error(`${key} -> ${status}`)
    if (!reason.includes(key)) throw new Error(`reason does not name ${key}: ${reason}`)
  }
})

test('a schema failure is invalid and carries the first error', () => {
  const { status, reason } = classify({ validate: () => ['missing required key "summary"'] })
  if (status !== 'invalid') throw new Error(status)
  if (!reason.includes('summary')) throw new Error(reason)
})

test('a static worker is degraded, never ok', () => {
  const { status } = classify({ output: { ...good, executionMode: 'static' } })
  if (status !== 'degraded') throw new Error(status)
})

test('a normalize failure is invalid, not silently empty', () => {
  const { status, reason } = classify({ output: null, normalizeError: 'Unexpected token }' })
  if (status !== 'invalid') throw new Error(status)
  if (!reason.startsWith('normalize:')) throw new Error(reason)
})

test('exit code is checked before the payload — a timeout is never read as invalid', () => {
  const { status } = classify({ exitCode: 124, output: null })
  if (status !== 'timeout') throw new Error(`a timed-out worker reported ${status}`)
})

let failures = 0
for (const { name, fn } of CASES) {
  try {
    fn()
    console.log(`  ok   ${name}`)
  } catch (error) {
    failures++
    console.error(`  FAIL ${name}\n         ${error.message.split('\n')[0]}`)
  }
}

console.log(failures ? `\n${failures} case(s) failed` : '\nall ensemble cases behaved as expected')
process.exit(failures ? 1 : 0)
