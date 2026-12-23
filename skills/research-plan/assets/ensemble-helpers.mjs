// Deterministic mechanics extracted from the runner so they can be exercised without a
// model, a CLI, or a spend. The runner's remaining body is I/O and orchestration; every
// decision it makes is here.

import { chmodSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { dirname } from 'node:path'

export const LENSES = ['constraint', 'evidence', 'mechanism', 'delivery', 'prior-art']

export function createRunId(now = Date.now(), uuid = randomUUID()) {
  return `ens-${now}-${uuid}`
}

export function planReadInstruction(plan, isDirectory) {
  return isDirectory
    ? `Read every file under ${plan}.`
    : `Read ${plan}.`
}

// The sections of ensemble.md every worker is briefed with, heading included.
export const BRIEF_SECTIONS = ['## The shared baseline', '## Topology']

/**
 * The standard a worker is briefed with. A worker attests `summary.baselineCovered`, so
 * the baseline travels with the topology - a brief without it asks for an attestation
 * about a list the worker was never shown. A missing section throws: an empty slice
 * would launch that brief silently.
 *
 * The briefed sections link to sibling reference docs, and a worker runs in the plan's
 * worktree where those links resolve to nothing. Each linked doc is appended whole (one
 * level - its own links are see-alsos, not obligations).
 *
 * `readReference(name)` returns the text of `references/<name>`.
 */
export function briefStandard(readReference) {
  const sections = readReference('ensemble.md').split(/^(?=## )/m)
  const briefed = BRIEF_SECTIONS.map((heading) => {
    const section = sections.find((s) => s.startsWith(`${heading}\n`))
    if (!section) {
      throw new Error(`references/ensemble.md has no "${heading}" section to brief workers with`)
    }
    return section.trim()
  })
  const links = briefed.join('\n').matchAll(/\]\(\.\/([\w.-]+\.md)\)/g)
  const linked = [...new Set(Array.from(links, (m) => m[1]))]
  return [
    ...briefed,
    ...linked.map((name) => [
      `## Reference: ${name}`,
      `Linked from the sections above. Included in full: the link does not resolve where you run.`,
      ``,
      readReference(name).trim(),
    ].join('\n')),
  ].join('\n\n')
}

export function copyUntrackedFile(source, destination) {
  const sourceMode = statSync(source).mode & 0o777
  mkdirSync(dirname(destination), { recursive: true })
  writeFileSync(destination, readFileSync(source))
  chmodSync(destination, sourceMode)
}

/**
 * Assign workers across the selected CLIs. Lens assignment is BALANCED - it rotates so
 * no lens gets a second worker while another has had none. Which lens goes first carries
 * no meaning; only the balance does.
 */
export function buildTopology({ personas, replicas, models, effort }) {
  const workers = []
  let n = 0
  for (const cli of ['claude', 'codex']) {
    for (const persona of personas[cli] ?? []) {
      for (let r = 0; r < (replicas[cli] ?? 0); r++) {
        workers.push({
          workerId: `w${++n}`, cli, persona,
          lens: LENSES[(n - 1) % LENSES.length],
          model: models[cli], effort, attempts: [],
        })
      }
    }
  }
  return workers
}

/**
 * A lens is `primary` only when an executing worker held it. A degraded worker read the
 * lens; it did not exercise it, and recording that as primary overstates the run.
 */
export function lensCoverage(workers) {
  const hasUsableWorker = workers.some((w) => w.status === 'ok' || w.status === 'degraded')
  return LENSES.map((lens) => {
    const held = workers.filter((w) => w.lens === lens)
    const coverage = held.some((w) => w.status === 'ok') ? 'primary'
      : held.some((w) => w.status === 'degraded') ? 'static-only'
      : hasUsableWorker ? 'baseline-only' : 'none'
    return { lens, coverage }
  })
}

/**
 * Claude's `--output-format json` has emitted two envelope shapes across CLI versions:
 * an array of events whose final `result` carries `structured_output`, or an object
 * carrying it at the top level. The payload is sometimes a JSON string. Reject a
 * missing, null, or ambiguous payload rather than guessing - a guess here becomes a
 * finding in the plan.
 */
export function normalizeClaudeEnvelope(raw) {
  let payload
  if (Array.isArray(raw)) {
    payload = raw.filter((e) => e?.type === 'result').pop()?.structured_output
  } else {
    const owns = (value, key) => value !== null && typeof value === 'object' && Object.hasOwn(value, key)
    const hasTopLevel = owns(raw, 'structured_output')
    const hasNested = owns(raw?.result, 'structured_output')
    if (hasTopLevel && hasNested) return null
    payload = hasTopLevel ? raw.structured_output
      : hasNested ? raw.result.structured_output
      : undefined
  }
  if (typeof payload === 'string') payload = JSON.parse(payload)
  if (payload === undefined || payload === null) return null
  if (typeof payload !== 'object' || Array.isArray(payload)) return null
  return payload
}

/**
 * Map one worker attempt to its terminal status. This is the runner's most consequential
 * decision - it determines whether a run is complete, degraded, or aborted, and whether
 * a worker's findings count toward coverage at all.
 *
 * `expected` is the identity tuple assigned by the topology. A worker's own report of
 * that tuple is output, not trusted routing metadata: a mismatch means the output does
 * not describe the work that was commissioned.
 */
export function classifyAttempt({ exitCode, output, normalizeError, expected, timeoutSeconds, validate }) {
  if (exitCode === 124 || exitCode === 137) return { status: 'timeout', reason: `timeout:${timeoutSeconds}s` }
  if (exitCode !== 0) return { status: 'crashed', reason: `exit:${exitCode}` }
  if (normalizeError) return { status: 'invalid', reason: `normalize: ${String(normalizeError).slice(0, 60)}` }
  if (!output) return { status: 'invalid', reason: 'no structured output' }
  if (output.headSha !== expected.headSha) return { status: 'stale', reason: 'headSha mismatch' }
  for (const key of ['workerId', 'cli', 'persona', 'lens']) {
    if (output[key] !== expected[key]) {
      return { status: 'invalid', reason: `identity tuple does not match the assignment (${key})` }
    }
  }
  const errs = validate(output)
  if (errs.length) return { status: 'invalid', reason: `schema: ${errs[0].slice(0, 60)}` }
  // A worker that could not run the plan's probes is degraded, never ok - it read the
  // plan without testing it, and treating that as clean coverage is anti-patterns § 5.
  if (output.executionMode === 'static') return { status: 'degraded', reason: 'could not run plan probes' }
  return { status: 'ok', reason: null }
}
