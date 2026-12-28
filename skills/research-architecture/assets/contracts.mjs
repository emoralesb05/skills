// Shared contract validation for the ensemble artifacts.
//
// One implementation, two consumers: the repository's `tests/research-architecture/validate.mjs` exercises it against the
// fixture corpus, and `gate.mjs` uses it to decide whether a published run manifest is
// trustworthy enough to vouch for a finding's snapshot provenance. Duplicating these
// rules would let the gate accept a manifest the fixtures reject.

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
export const SCHEMAS = {
  worker: JSON.parse(readFileSync(join(here, 'worker-report.schema.json'), 'utf8')),
  run: JSON.parse(readFileSync(join(here, 'run-manifest.schema.json'), 'utf8')),
  snapshot: JSON.parse(readFileSync(join(here, 'snapshot-record.schema.json'), 'utf8')),
}
export const kindOf = (name) =>
  name.startsWith('run-') ? 'run' : name.startsWith('snapshot-') ? 'snapshot' : 'worker'

/** Snapshot-record invariants the schema cannot express. */
export function crossFieldSnapshot(doc) {
  const errs = []
  if (!/^[0-9a-f]{40}$|^[0-9a-f]{64}$/.test(String(doc?.workspaceDiffHash))) {
    errs.push(`workspaceDiffHash "${doc?.workspaceDiffHash}" is not a git hash (40 or 64 hex)`)
  }
  if (doc?.workspaceHeadSha !== doc?.headSha) {
    errs.push('workspaceHeadSha !== headSha - a solo record never materializes a different commit')
  }
  const expected = `${doc?.headSha}+${String(doc?.workspaceDiffHash ?? '').slice(0, 12)}`
  if (doc?.snapshotId !== expected) {
    errs.push(`snapshotId "${doc?.snapshotId}" does not match "${expected}"`)
  }
  if (doc?.runId !== `solo-${String(doc?.workspaceDiffHash ?? '').slice(0, 16)}`) {
    errs.push(`runId "${doc?.runId}" is not derived from the diff hash - republishing the same state would create a second record`)
  }
  return errs
}

/** Draft-07 subset validator. Returns an array of error strings. */
export function validate(node, sch, path = '') {
  const errs = []
  const at = path || '(root)'

  if (sch.type) {
    const types = Array.isArray(sch.type) ? sch.type : [sch.type]
    const actual =
      node === null ? 'null' : Array.isArray(node) ? 'array' : typeof node
    const ok = types.some((t) => (t === 'integer' ? Number.isInteger(node) : t === actual))
    if (!ok) return [`${at}: expected ${types.join('|')}, got ${actual}`]
  }

  if (sch.enum && !sch.enum.includes(node)) {
    errs.push(`${at}: ${JSON.stringify(node)} not in [${sch.enum.join(', ')}]`)
  }

  if (typeof node === 'number') {
    if (sch.minimum !== undefined && node < sch.minimum) errs.push(`${at}: ${node} < minimum ${sch.minimum}`)
    if (sch.maximum !== undefined && node > sch.maximum) errs.push(`${at}: ${node} > maximum ${sch.maximum}`)
  }
  if (Array.isArray(node) && sch.minItems !== undefined && node.length < sch.minItems) {
    errs.push(`${at}: ${node.length} item(s) < minItems ${sch.minItems}`)
  }

  if (sch.type === 'object' || sch.properties) {
    if (node === null || typeof node !== 'object' || Array.isArray(node)) return errs
    for (const key of sch.required ?? []) {
      if (!(key in node)) errs.push(`${at}: missing required key "${key}"`)
    }
    if (sch.additionalProperties === false) {
      for (const key of Object.keys(node)) {
        if (!(key in (sch.properties ?? {}))) errs.push(`${at}: unexpected key "${key}"`)
      }
    }
    for (const [key, sub] of Object.entries(sch.properties ?? {})) {
      if (key in node) errs.push(...validate(node[key], sub, path ? `${path}.${key}` : key))
    }
  }

  if (sch.type === 'array' && Array.isArray(node) && sch.items) {
    node.forEach((el, i) => errs.push(...validate(el, sch.items, `${at}[${i}]`)))
  }

  return errs
}

/** Run-manifest invariants JSON Schema cannot express. */
export function crossFieldRun(doc) {
  const errs = []
  const workers = Array.isArray(doc?.workers) ? doc.workers : []

  // complete and degraded both preserve usable worker output. Correlation happens after
  // publication and is recorded in the plan, not rewritten into this immutable run.
  const writesOutputs = doc?.status === 'complete' || doc?.status === 'degraded'
  if (writesOutputs && doc.workerOutputs === null) {
    errs.push(`status "${doc.status}" with workerOutputs: null - it produced usable worker output`)
  }
  if (!writesOutputs && doc?.workerOutputs !== null) {
    errs.push(`status "${doc?.status}" with a non-null workerOutputs pointer - it produced nothing to publish`)
  }

  for (const w of workers) {
    // worker.status drives agreement counting, so a mismatch corrupts the vote.
    const last = w?.attempts?.[w.attempts.length - 1]
    if (last && w.status !== last.status) {
      errs.push(`worker "${w.workerId}": status "${w.status}" but final attempt is "${last.status}"`)
    }
    // failures[] is an exact projection of the non-ok workers - same membership, same
    // status. A degraded worker recorded as `timeout` misreports why coverage was lost.
    const entries = (doc.failures ?? []).filter((f) => f.workerId === w.workerId)
    if (w?.status !== 'ok') {
      if (entries.length === 0) errs.push(`worker "${w.workerId}": status "${w.status}" but absent from failures[]`)
      else if (entries.length > 1) errs.push(`worker "${w.workerId}": ${entries.length} failures[] entries - one per worker`)
      else if (entries[0].status !== w.status) {
        errs.push(`worker "${w.workerId}": status "${w.status}" but failures[] says "${entries[0].status}"`)
      }
    } else if (entries.length) {
      errs.push(`worker "${w.workerId}": status "ok" but listed in failures[]`)
    }
    // static and executing are not interchangeable with ok.
    if (w?.executionMode === 'static' && w.status === 'ok') {
      errs.push(`worker "${w.workerId}": executionMode "static" recorded as "ok" - a worker that could not execute is degraded`)
    }
  }

  // The pin has to hold: workers audited the SHA the run claims.
  if (doc?.headSha !== doc?.workspaceHeadSha) {
    errs.push(`headSha !== workspaceHeadSha - the worktree was not at the pinned commit`)
  }

  const ok = workers.filter((w) => w?.status === 'ok')
  const usable = workers.filter((w) => w?.status === 'ok' || w?.status === 'degraded')
  if (writesOutputs && doc?.workerOutputs?.count !== usable.length) {
    errs.push(`workerOutputs.count is ${doc?.workerOutputs?.count}; ${usable.length} usable worker output(s) were recorded`)
  }

  // complete claims an executing worker; degraded claims output without one.
  if (doc?.status === 'complete' && ok.length === 0) {
    errs.push('status "complete" with no ok worker - a run where nothing executed is "degraded", not complete')
  }
  if (doc?.status === 'degraded' && (ok.length > 0 || usable.length === 0)) {
    errs.push(`status "degraded" requires >=1 degraded and 0 ok workers (has ${ok.length} ok, ${usable.length} usable)`)
  }
  if (doc?.status === 'aborted' && usable.length > 0) {
    errs.push('status "aborted" but some worker returned usable output')
  }

  // Exactly one entry per lens, with coverage projected from worker outcomes rather than
  // trusted from the manifest. Keep this independent of the runner helper: the validator
  // is the ground truth that catches a bad helper rather than sharing its mistake.
  const seen = new Map()
  for (const l of doc?.lensCoverage ?? []) {
    if (seen.has(l.lens)) errs.push(`lensCoverage lists "${l.lens}" more than once`)
    seen.set(l.lens, l.coverage)
  }
  for (const l of ['constraint', 'evidence', 'mechanism', 'delivery', 'prior-art']) {
    if (!seen.has(l)) errs.push(`lensCoverage omits "${l}" - an unlisted lens reads as covered`)
  }
  for (const [lens, coverage] of seen) {
    const expected = ok.some((w) => w.lens === lens) ? 'primary'
      : workers.some((w) => w.status === 'degraded' && w.lens === lens) ? 'static-only'
      : usable.length ? 'baseline-only' : 'none'
    if (coverage !== expected) {
      errs.push(`lens "${lens}" declares "${coverage}" coverage; worker outcomes require "${expected}"`)
    }
  }

  // The declared topology must be the topology that ran. A manifest describing four
  // workers while recording two overstates its own coverage.
  const e = doc?.ensemble ?? {}
  const wants = { claude: e.selection === 'claude' || e.selection === 'all',
                  codex: e.selection === 'codex' || e.selection === 'all' }
  let expectedTotal = 0
  for (const [cli, rKey, pKey] of [['claude', 'claudeReplicas', 'claudePersonas'],
                                   ['codex', 'codexReplicas', 'codexPersonas']]) {
    const n = e[rKey], personas = e[pKey] ?? []
    if (wants[cli]) {
      if (!(n >= 1)) errs.push(`selection "${e.selection}" includes ${cli} but ${rKey} is ${n}`)
      if (personas.length === 0) errs.push(`selection "${e.selection}" includes ${cli} but ${pKey} is empty`)
      if (new Set(personas).size !== personas.length) errs.push(`${pKey} contains duplicates`)
      const want = personas.length * (n ?? 0)
      const got = workers.filter((w) => w?.cli === cli).length
      if (want !== got) errs.push(`${cli}: topology declares ${personas.length} persona(s) x ${n} replica(s) = ${want} worker(s), but ${got} recorded`)
      // Each declared (persona, replica) slot must actually appear.
      for (const persona of personas) {
        const slots = workers.filter((w) => w?.cli === cli && w?.persona === persona).length
        if (slots !== n) errs.push(`${cli}/${persona}: expected ${n} worker(s), found ${slots}`)
      }
      for (const w of workers.filter((x) => x?.cli === cli)) {
        if (!personas.includes(w.persona)) errs.push(`worker "${w.workerId}": persona "${w.persona}" not in ${pKey}`)
        const model = cli === 'claude' ? e.claudeModel : e.codexModel
        if (model && w.model !== model) errs.push(`worker "${w.workerId}": model "${w.model}" != declared "${model}"`)
        if (e.effort && w.effort !== e.effort) errs.push(`worker "${w.workerId}": effort "${w.effort}" != declared "${e.effort}"`)
      }
      expectedTotal += want
    } else {
      if (n !== 0) errs.push(`selection "${e.selection}" excludes ${cli} but ${rKey} is ${n} - use 0`)
      if ((e[pKey] ?? []).length) errs.push(`selection "${e.selection}" excludes ${cli} but ${pKey} is non-empty`)
    }
  }
  if (expectedTotal > 12) errs.push(`topology declares ${expectedTotal} workers - the cap is 12`)

  // A selected CLI must name the model its workers ran, or the run has no model provenance.
  for (const [cli, key] of [['claude', 'claudeModel'], ['codex', 'codexModel']]) {
    if (wants[cli] && !e[key]) errs.push(`selection "${e.selection}" includes ${cli} but ${key} is null`)
    if (!wants[cli] && e[key]) errs.push(`selection "${e.selection}" excludes ${cli} but ${key} is set`)
  }

  // Lens assignment must be BALANCED, not in a fixed order: no lens repeats while
  // another has had no pass at all. Which lens goes first carries no meaning, and
  // pinning an order would fail perfectly good topologies for cosmetic reasons.
  const ORDER = ['constraint', 'evidence', 'mechanism', 'delivery', 'prior-art']
  const assigned = workers.map((w) => w?.lens)
  const counts = new Map()
  for (const l of assigned) counts.set(l, (counts.get(l) ?? 0) + 1)
  for (const [lens, n] of counts) {
    if (n > 1) {
      const uncovered = ORDER.filter((l) => !counts.has(l))
      if (uncovered.length) errs.push(`lens "${lens}" assigned ${n}x while ${uncovered.join(', ')} got no worker - rotate before repeating`)
    }
  }
  for (const l of assigned) if (!ORDER.includes(l)) errs.push(`unknown lens "${l}"`)

  // No failures[] entry may name a worker that does not exist.
  for (const f of doc?.failures ?? []) {
    if (!workers.some((w) => w?.workerId === f.workerId)) {
      errs.push(`failures[] names unknown worker "${f.workerId}"`)
    }
  }

  // Worker ids are the join key for outputs and failures; duplicates corrupt both.
  const seenIds = new Set()
  for (const w of workers) {
    if (seenIds.has(w?.workerId)) errs.push(`duplicate workerId "${w.workerId}"`)
    seenIds.add(w?.workerId)
    // ok means it executed; degraded means it did not. They are not interchangeable.
    if (w?.status === 'ok' && w?.executionMode !== 'executing') {
      errs.push(`worker "${w.workerId}": status "ok" with executionMode "${w.executionMode}" - ok means it executed`)
    }
    if (w?.status === 'degraded' && w?.executionMode !== 'static') {
      errs.push(`worker "${w.workerId}": status "degraded" with executionMode "${w.executionMode}" - degraded means it could not execute`)
    }
  }

  // A diff hash is `git hash-object` output: 40 hex (sha1) or 64 (sha256). An arbitrary
  // string here would let any suffix masquerade as provenance.
  if (doc?.workspaceDiffHash !== null && doc?.workspaceDiffHash !== undefined) {
    if (!/^[0-9a-f]{40}$|^[0-9a-f]{64}$/.test(String(doc.workspaceDiffHash))) {
      errs.push(`workspaceDiffHash "${doc.workspaceDiffHash}" is not a git hash (40 or 64 hex)`)
    }
  }

  // The snapshot has to be representable and honest.
  if (doc?.snapshotMode === 'clean' && doc?.workspaceDiffHash !== null) {
    errs.push('snapshotMode "clean" with a non-null workspaceDiffHash - the workspace was dirty')
  }
  if (doc?.snapshotMode === 'materialized' && !doc?.workspaceDiffHash) {
    errs.push('snapshotMode "materialized" with no workspaceDiffHash - nothing identifies the state audited')
  }
  const expectedId = doc?.snapshotMode === 'clean'
    ? doc?.headSha
    : `${doc?.headSha}+${String(doc?.workspaceDiffHash ?? '').slice(0, 12)}`
  if (doc?.snapshotId !== expectedId) {
    errs.push(`snapshotId "${doc?.snapshotId}" does not match ${doc?.snapshotMode} identity "${expectedId}"`)
  }

  // CLI selection and the workers actually launched have to agree.
  const sel = doc?.ensemble?.selection
  const clis = new Set(workers.map((w) => w?.cli))
  if (sel === 'claude' && clis.has('codex')) errs.push('selection "claude" but a codex worker ran')
  if (sel === 'codex' && clis.has('claude')) errs.push('selection "codex" but a claude worker ran')
  if (sel === 'all' && workers.length && !(clis.has('claude') && clis.has('codex'))) {
    errs.push(`selection "all" but only ${[...clis].join(', ')} ran`)
  }

  return errs
}

/** Worker-report invariants the schema cannot express. */
export function crossField(doc) {
  const errs = []
  const findings = Array.isArray(doc?.findings) ? doc.findings : []

  // NOTE: a static worker CAN legitimately report `measured` findings - it may run
  // shell commands to establish facts about the repo while still being unable to run
  // the plan's own probes. That distinction cost a rejected-but-valid live worker
  // report to discover. What is never `measured` is an observation made by reading;
  // the check below catches that instead.

  for (const f of findings) {
    // `measured` is exactly the tag that requires a probe behind it.
    if (f?.tag === 'measured' && (f.probe === null || f.probe === undefined || f.probe === '')) {
      errs.push(`finding "${f.localId}": tag "measured" with no probe`)
    }
    // Reading a file is not running a probe. An observation made by reading is
    // `decided`, however careful - the correlator re-tags these (correlation rule 3).
    if (f?.tag === 'measured' && typeof f.probe === 'string' &&
        /^\s*(read|reading|reviewed|inspected|examined|compared)\b/i.test(f.probe)) {
      errs.push(`finding "${f.localId}": tag "measured" but probe describes reading, not running: ${JSON.stringify(f.probe.slice(0, 60))}`)
    }
    // disposition and existingFindingId have to agree.
    if (f?.disposition === 'new' && f.existingFindingId !== null) {
      errs.push(`finding "${f.localId}": disposition "new" with existingFindingId ${JSON.stringify(f.existingFindingId)}`)
    }
    if (f?.disposition !== 'new' && f?.existingFindingId === null) {
      errs.push(`finding "${f.localId}": disposition "${f.disposition}" requires an existingFindingId`)
    }
    // localId is worker-local; a plan-style id here means the worker invented one.
    if (typeof f?.localId === 'string' && /^F\d+$/.test(f.localId)) {
      errs.push(`finding "${f.localId}": localId must not be a plan-style finding id`)
    }
  }

  // Coverage is required for EVERY usable report, not only empty ones. A report with
  // findings but baselineCovered:false describes an incomplete brief: its findings are
  // real, but its silence about everything else means nothing, and the correlator would
  // otherwise treat that silence as coverage.
  if (doc?.summary && !(doc.summary.baselineCovered && doc.summary.lensCovered)) {
    errs.push(findings.length === 0
      ? 'empty findings with unconfirmed coverage: this is an incomplete brief, not a clean result'
      : `report has ${findings.length} finding(s) but baselineCovered=${doc.summary.baselineCovered}, lensCovered=${doc.summary.lensCovered} - an incomplete brief cannot be read as coverage`)
  }

  return errs
}


/** Validate a document against its schema plus the invariants schema cannot express. */
export function validateDoc(doc, kind) {
  if (kind === 'run') return [...validate(doc, SCHEMAS.run), ...crossFieldRun(doc)]
  if (kind === 'snapshot') return [...validate(doc, SCHEMAS.snapshot), ...crossFieldSnapshot(doc)]
  return [...validate(doc, SCHEMAS.worker), ...crossField(doc)]
}
