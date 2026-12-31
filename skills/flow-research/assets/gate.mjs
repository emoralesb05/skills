#!/usr/bin/env node
// Mechanical half of the flow-research gate.
//
// Seven of the rubric's boxes are arithmetic, not opinion. This checks those and prints
// the numbers. The graded boxes are listed by id but never guessed at - so a Ready stamp
// always shows how much of it was measured and how much was believed, and the loop can
// count a combined work queue rather than only the mechanical half.
//
// Zero dependencies. Read-only: never writes to the plan.
//
// Run: node <skill>/assets/gate.mjs <plan-dir-or-file>

import { readFileSync, existsSync, readdirSync, statSync, realpathSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, resolve, relative, dirname, basename } from 'node:path'
import { validateDoc } from './contracts.mjs'

// realpath, because `git rev-parse --show-toplevel` resolves symlinks (/var -> /private/var
// on macOS) and a mismatch turns every pathspec into an outside-repository error - which
// git reports by failing, which reads as "nothing changed".
const requested = resolve(process.argv[2] ?? '.')
if (!existsSync(requested)) {
  console.error(`gate: no such plan: ${requested}`)
  process.exit(2)
}
// realpath AFTER the existence check - it throws a raw stack trace on a missing path.
// resolves symlinks (/var -> /private/var on macOS); a mismatch with git's toplevel
// turns every pathspec into an outside-repository error, which git reports by failing,
// which reads as "nothing changed".
const planPath = realpathSync(requested)
const isDir = statSync(planPath).isDirectory()
const planDir = isDir ? planPath : dirname(planPath) // flat plans: git/link cwd is the parent

const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null)
const ids = (arr, n = 8) => {
  const list = arr.map((f) => (typeof f === 'string' ? f : f.id))
  return list.slice(0, n).join(', ') + (list.length > n ? `, +${list.length - n} more` : '')
}

const README = isDir ? read(join(planPath, 'README.md')) : read(planPath)
const RESEARCH = isDir ? read(join(planPath, 'RESEARCH.md')) : README
if (README === null) {
  console.error(`gate: no README.md in ${planPath}`)
  process.exit(2)
}

const gitIn = (cwd, args) => {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return null
  }
}
const git = (args) => gitIn(planDir, args)
// `Touches:` paths are repo-root-relative, so path diffs run from the root - not the
// plan directory, where they would silently match nothing and read as "no drift".
const repoRoot = (() => {
  const r = gitIn(planDir, ['rev-parse', '--show-toplevel'])
  return r ? realpathSync(r) : planDir
})()
const gitRoot = (args) => gitIn(repoRoot, args)

/**
 * Anchor targets a fragment can legitimately reach: GitHub heading slugs, plus explicit
 * anchors. GitHub slugifies the WHOLE heading, so `### F1 - claim` is reachable as
 * `#f1---claim`, never as `#f1` - a finding you want to link by id needs an explicit
 * anchor, which is why the template emits one.
 */
function slugs(md) {
  const out = new Set()
  const body = unfenced(md)
  for (const line of body.split('\n')) {
    const m = line.match(/^#{1,6}\s+(.+?)\s*$/)
    // One hyphen per space: dropping the dash from `Why — now` leaves two, and GitHub's
    // anchor is `#why--now`.
    if (m) out.add(m[1].toLowerCase().replace(/\s+/g, ' ').replace(/[^\p{L}\p{M}\p{N}_\s-]/gu, '').trim().replace(/\s/g, '-'))
  }
  for (const m of body.matchAll(/<a\s+(?:id|name)=["']([^"']+)["']/gi)) out.add(m[1].toLowerCase())
  for (const m of body.matchAll(/\{#([\w-]+)\}/g)) out.add(m[1].toLowerCase())
  return out
}

/** A link target may name a directory; a directory plan is its README.md. */
function resolveTarget(from, rel) {
  const p = resolve(from, rel)
  if (existsSync(p) && statSync(p).isDirectory()) {
    const readme = join(p, 'README.md')
    return existsSync(readme) ? readme : null
  }
  return existsSync(p) ? p : null
}

function unfenced(md) {
  let out = [], fence = false
  for (const line of md.split('\n')) {
    if (line.trimStart().startsWith('```')) { fence = !fence; continue }
    if (!fence) out.push(line)
  }
  return out.join('\n')
}

const todayISO = new Date(Number(process.env.GATE_TODAY_MS ?? Date.now())).toISOString().slice(0, 10)

/**
 * Snapshot ids recorded by published ensemble runs. A finding stamped
 * `<sha>+<diffHash12>` names a workspace state that no longer exists; the only thing
 * that can still vouch for it is a preserved run manifest. Accepting the suffix on
 * sight would let any 12 hex characters pass as provenance.
 */
/**
 * Whether a published record actually vouches for its snapshot. A structurally valid
 * assertion is not a preserved audit trail: the record has to sit where it claims, name
 * this plan, and - for an ensemble run - have its raw worker-output file present with the count
 * it advertises. Otherwise any well-formed JSON vouches for anything.
 */
function vouches(m, file) {
  const dir = dirname(file)
  const idOK = m?.snapshotMode === 'materialized' &&
    /^[0-9a-f]{40}$|^[0-9a-f]{64}$/.test(String(m?.workspaceDiffHash)) &&
    m?.snapshotId === `${m.headSha}+${String(m.workspaceDiffHash).slice(0, 12)}`
  if (!idOK) return false
  // The record must live under .research-runs/<headSha>/<runId>/.
  if (basename(dir) !== m.runId || basename(dirname(dir)) !== m.headSha) return false
  // ...and describe THIS plan, not a sibling that happened to share a commit.
  const claimed = m.plan && resolve(repoRoot, m.plan)
  if (!claimed || claimed !== planPath) return false

  if (m.kind === 'snapshot-record') return validateDoc(m, 'snapshot').length === 0

  // Full ensemble manifest: same validator the fixtures run, plus its evidence.
  if (validateDoc(m, 'run').length) return false
  if (m.status !== 'complete' && m.status !== 'degraded') return false
  if (!m.workerOutputs) return false
  // A workerOutputs.path of "../../../etc/passwd" must not be read just because it exists.
  const evidence = resolve(dir, m.workerOutputs.path)
  if (relative(dir, evidence).startsWith('..')) return false
  if (!existsSync(evidence)) return false
  try {
    const f = JSON.parse(readFileSync(evidence, 'utf8'))
    const n = Array.isArray(f) ? f.length : Array.isArray(f?.outputs) ? f.outputs.length : null
    if (n !== m.workerOutputs.count) return false
  } catch { return false }
  return true
}

/**
 * The commit a plan was approved at, from `Approved at: \`<sha>\`` in its header. Building the
 * plan changes the code its probes measured, so evidence is judged as of approval. It counts
 * only when that commit is in this branch's history and already held this plan at Ready:
 * otherwise writing any SHA there would switch the staleness check off.
 */
const approval = (() => {
  const header = []
  for (const l of README.split('\n')) {
    if (l.startsWith('>')) header.push(l)
    else if (header.length) break
  }
  const text = header.join('\n')
  const started = /Status:\W*(?:Building|Shipped)\b/iu.test(text)
  const line = text.match(/Approved at:\W*([^\n]*)/i)
  if (!line) return started ? { error: 'status says building or shipped, but there is no `Approved at:` commit' } : null
  const sha = text.match(/Approved at:[*\s`]*([0-9a-f]{7,64})\b/i)?.[1]
  if (!sha) return { error: '`Approved at:` names no commit' }
  const full = git(['rev-parse', '--verify', '--quiet', `${sha}^{commit}`])
  if (!full) return { error: `approved commit ${sha} is not in this repo` }
  if (git(['merge-base', '--is-ancestor', full, 'HEAD']) === null) return { error: `approved commit ${sha} is not in this branch's history` }
  const file = relative(repoRoot, isDir ? join(planPath, 'README.md') : planPath)
  const then = gitRoot(['show', `${full}:${file}`])
  if (then === null) return { error: `this plan did not exist at approved commit ${sha}` }
  if (!/^>.*Status:\W*(?:Ready\b(?! for)|Accepted|Approved|Building|Shipped)\b/imu.test(then)) return { error: `this plan was not Ready at approved commit ${sha}` }
  return { sha: full }
})()

/** Published snapshot ids, each with the plan files that differed from its base commit. */
function knownSnapshots() {
  const out = new Map()
  const runs = join(planDir, '.research-runs')
  if (!existsSync(runs)) return out
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const full = join(d, e.name)
      if (e.isDirectory()) { if (!e.name.startsWith('.tmp-')) walk(full) }
      else if (e.name === 'run.json' || e.name === 'snapshot.json') {
        let m
        try { m = JSON.parse(readFileSync(full, 'utf8')) } catch { continue }
        if (!vouches(m, full)) continue
        out.set(m.snapshotId, m.changedFiles ?? out.get(m.snapshotId) ?? null)
      }
    }
  }
  walk(runs)
  return out
}

/** Paths a probe declares it reads, from a `Touches:` line in its header. */
function probeTouches(file) {
  if (!file || !existsSync(file) || statSync(file).isDirectory()) return null
  const head = readFileSync(file, 'utf8').slice(0, 4000)
  const lines = head.split('\n')
  const at = lines.findIndex((l) => /^[\s*/#-]*Touches:/i.test(l))
  if (at === -1) return null
  let declared = lines[at].replace(/^[\s*/#-]*Touches:/i, '').trim()
  // A list wraps after a comma. Its next line carries on without the comment marker.
  for (let i = at + 1; declared.endsWith(',') && i < lines.length; i++) {
    declared += lines[i].replace(/^\s*(?:\*|\/\/|#|--)?\s*/, '').trimEnd()
  }
  const paths = declared.split(',').map((x) => x.trim().replace(/[.;]$/, '')).filter(Boolean)
  return paths.length ? paths : null
}

/** Resolve `probe 14` / `probes/14-foo.ts` to a real file under the plan, or null. */
function findProbeFile(ref) {
  const dir = join(planDir, 'probes')
  if (!existsSync(dir)) return null
  const direct = ref.match(/probes\/([\w.-]+)/)?.[1]
  if (direct && existsSync(join(dir, direct))) return join(dir, direct)
  const n = ref.match(/(\d+)/)?.[1]
  if (!n) return null
  const pad = n.padStart(2, '0')
  const hit = readdirSync(dir).find((f) => f.startsWith(`${pad}-`) || f.startsWith(`${n}-`))
  return hit ? join(dir, hit) : null
}

const ID = /\b([A-Z]{1,3}\d+)\b/g
const TAG = /(measured|decided|asserted|build-gated)/gi
const lastTag = (text) => [...text.matchAll(TAG)].at(-1)?.[1].toLowerCase() ?? null
const PROBE = /(?:`|\[|\b)probes?[\s/-]*\d+|probes\/[\w.-]+/i

/**
 * Tolerant of the shapes real plans use:
 *   ## F1 — claim · **measured**              (tag on the heading)
 *   ### G1 — claim [probe 01]                 (probe on the heading, no tag)
 *   ### F1 — claim  +  `> probe 01 · **measured** · `sha` · date · **LIVE**`
 * Compound tags (`**measured → decided**`) resolve to the LAST tag named. The first line
 * with a bold tag settles it, so prose in the same blockquote ("we decided to wait") can't
 * retag the finding. Without a bold tag anywhere, the first line naming one does.
 */
function parseFindings(md) {
  if (!md) return []
  const lines = md.split('\n')
  const found = []
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(/^#{2,4}\s+([A-Z]{1,3}\d+)\s*[—\-–:]\s*(.+?)\s*$/)
    if (!h) continue
    const meta = { id: h[1], claim: h[2], tag: null, sha: null, status: null, probe: null, trigger: null, snapshotId: null, refs: [] }
    let boldSeen = false
    const scan = (l) => {
      const bold = [...l.matchAll(/\*\*([^*]+)\*\*/g)].map((b) => b[1]).join(' ')
      const boldTag = lastTag(bold)
      if (boldTag && !boldSeen) { meta.tag = boldTag; boldSeen = true }
      else if (!meta.tag) meta.tag = lastTag(l)
      // Provenance is a snapshot identity: `<sha>` when the workspace was clean,
      // `<sha>+<diffHash12>` when a dirty state was materialized. Git resolves the base
      // SHA; the full id is what the finding is stamped with.
      const snap = l.match(/`([0-9a-f]{7,64})(\+[0-9a-f]{12})?`/i)
      if (snap && !meta.sha) { meta.sha = snap[1]; meta.snapshotId = snap[0].replace(/`/g, '') }
      const st = l.match(/\b(LIVE|STALE|SUPERSEDED|REVERSED|RETIRED)\b/)
      if (st && !meta.status) meta.status = st[1]
      const pr = l.match(PROBE)
      if (pr && !meta.probe) meta.probe = pr[0]
      // Production numbers no commit governs carry a trigger instead of a SHA:
      //   `production sweep 2026-03-10 — re-measure by 2026-06-10`
      const tr = l.match(/re-?measure\s+(?:by|before|at)\s+(\d{4}-\d{2}-\d{2})/i)
      if (tr && !meta.trigger) meta.trigger = { date: tr[1], raw: tr[0] }
      for (const r of l.matchAll(ID)) if (r[1] !== meta.id) meta.refs.push(r[1])
    }
    scan(lines[i].slice(h[0].indexOf(h[2])))
    for (let j = i + 1; j < Math.min(i + 8, lines.length); j++) {
      if (/^#{2,4}\s/.test(lines[j])) break
      if (lines[j].trimStart().startsWith('>')) scan(lines[j])
    }
    found.push(meta)
  }
  return found
}

/**
 * Probe backing declared in the `## Probe → finding map` table rather than on the
 * finding line. The template prescribes that table, and real plans use it - reading only
 * the finding line makes a plan that follows the template exactly fail `probe-backed`.
 */
function probeMap(md) {
  const out = new Map()
  if (!md) return out
  const section = md.split(/^##\s+/m).find((s) => /^probe\s*(→|->|to)\s*finding/i.test(s))
  if (!section) return out
  for (const line of section.split('\n')) {
    if (!line.trim().startsWith('|')) continue
    const cells = line.split('|').map((c) => c.trim())
    const probe = cells.find((c) => /\d/.test(c) && /probe|\.ts|\.js|\.py|^\D*\d{2}/i.test(c))
    if (!probe) continue
    for (const m of cells.join(' ').matchAll(ID)) out.set(m[1], probe)
  }
  return out
}

const findings = parseFindings(RESEARCH)
{
  // Fold the probe map in: a finding backed there is backed, wherever it is declared.
  const map = probeMap(RESEARCH)
  for (const f of findings) if (!f.probe && map.has(f.id)) f.probe = map.get(f.id)
}
const boxes = []
// A box fails as a DEFECT (the plan is wrong by its own lights) or as ADOPTION (the plan
// predates a convention). The rule: zero instances of a convention is one migration task;
// partial adoption is a defect, because someone started and missed cases. Without this
// split, every plan written before the standard reads as dozens of failures and the
// checker is unusable on the only plans that exist.
const box = (id, name, pass, detail, kind = 'defect') =>
  boxes.push({ id, name, pass, detail, kind: pass ? null : kind })
const adoption = (total, adopted) => (total > 0 && adopted === 0 ? 'adoption' : 'defect')

// The README keeps only the decisions a person needs. The rest sit under "Current decisions" in
// DECISIONS.md, and what they cite is just as load-bearing. The dated log below it is history.
const settled = isDir ? (read(join(planPath, 'DECISIONS.md'))?.split(/^##\s+/m).find((s) => /^current decisions/i.test(s)) ?? '') : ''
const citedIds = new Set([...unfenced(`${README}\n\n${settled}`).matchAll(ID)].map((m) => m[1]))
// A checker that parsed nothing must say so. `0/0` is never a pass - see anti-patterns § 10.
// `S3`, `Q3` and `P95` look like finding ids too, so a citation alone isn't proof that
// findings exist. A bold provenance tag is, and so is an entry that starts with an id in a
// RESEARCH.md, which exists to hold findings.
const holdsFindings = RESEARCH && (/\*\*[^*\n]*\b(?:measured|decided|asserted|build-gated)\b[^*\n]*\*\*/i.test(unfenced(RESEARCH)) ||
  (isDir && /^(?:#{1,6}|[-*|])\s*(?:finding\s+)?\**[A-Z]{1,3}\d+\b/im.test(unfenced(RESEARCH))))
const blind = holdsFindings && findings.length === 0 && citedIds.size > 0
const blindMsg = `BLIND: parsed 0 findings from RESEARCH.md but README cites ${citedIds.size} id(s) — ` +
  `the checker could not read this plan's finding format, so nothing here was checked`

// ---------------------------------------------------------------- readme-caps
{
  const lines = README.split('\n')
  // A Mermaid diagram is a picture for the reader, not code.
  const drawn = README.replace(/^```mermaid\b[\s\S]*?^```[ \t]*$/gm, '')
  const fences = (drawn.match(/^```/gm) ?? []).length
  const count = (s) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
  const words = count(drawn)
  const longRows = drawn.split('\n').filter((l) => l.startsWith('|') && count(l) > 60).length
  const pictured = drawn !== README || /!\[[^\]]*\]\([^)]+\)|<img\b/i.test(README)
  const header = []
  for (const l of lines) {
    if (l.startsWith('>')) header.push(l)
    else if (header.length) break
  }
  const headerWords = header.join(' ').split(/\s+/).filter(Boolean).length
  const bad = []
  if (lines.length > 150) bad.push(`${lines.length} lines (cap ~150)`)
  // A flat plan has no lower layer to move code into.
  if (isDir && fences > 0) bad.push(`${fences / 2 | 0} fenced block(s) (cap 0)`)
  if (headerWords > 120) bad.push(`${headerWords}-word status header (cap 120)`)
  if (isDir && words > 1000) bad.push(`${words} words (cap 1000)`)
  if (isDir && longRows) bad.push(`${longRows} table row(s) over 60 words`)
  // A plan written before diagrams were asked for has one thing to add, not a defect.
  const onlyPicture = isDir && !pictured && bad.length === 0
  if (isDir && !pictured) bad.push('no diagram')
  box('readme-caps', 'README within human-layer caps', bad.length === 0,
    bad.length ? bad.join('; ') : `${lines.length} lines, ${words} words, ${isDir ? '0 code fences, ' : ''}${headerWords}-word header`,
    onlyPicture ? 'adoption' : 'defect')
}

// --------------------------------------------------------------- probe-backed
// `measured` is the tag that means a probe ran. Without one it is `asserted`.
{
  if (blind) box('probe-backed', 'Every `measured` finding names a probe', false, blindMsg)
  else {
    const measured = findings.filter((f) => f.tag === 'measured')
    const unbacked = measured.filter((f) => !f.probe)
    const kind = adoption(measured.length, measured.length - unbacked.length)
    box('probe-backed', 'Every `measured` finding names a probe', unbacked.length === 0,
      !RESEARCH ? 'no RESEARCH.md — nothing to check'
        : kind === 'adoption' ? `no finding names a probe — adopt the probe→finding map (${measured.length} findings)`
        : unbacked.length ? `${unbacked.length} of ${measured.length} measured with no probe: ${ids(unbacked)}`
        : `${measured.length}/${measured.length} probe-backed`, kind)
  }
}

// ---------------------------------------------------------------- sha-stamped
{
  if (blind) box('sha-stamped', 'Every `measured` finding is SHA-stamped and resolvable', false, blindMsg)
  else {
    const measured = findings.filter((f) => f.tag === 'measured')
    const missing = measured.filter((f) => !f.sha && !f.trigger)
    const unresolvable = measured.filter((f) => f.sha && git(['cat-file', '-e', `${f.sha}^{commit}`]) === null)
    const bad = []
    if (missing.length) bad.push(`${missing.length} unstamped (${ids(missing)})`)
    if (unresolvable.length) bad.push(`${unresolvable.length} with a SHA not in this repo (${ids(unresolvable)})`)
    const kind = adoption(measured.length, measured.length - missing.length)
    box('sha-stamped', 'Every `measured` finding is SHA-stamped and resolvable', bad.length === 0,
      !RESEARCH ? 'no RESEARCH.md — nothing to check'
        : kind === 'adoption' ? `no finding carries a snapshot stamp — adopt provenance (${measured.length} findings)`
        : bad.length ? bad.join('; ')
        : (() => {
            const trig = measured.filter((f) => !f.sha && f.trigger).length
            return `${measured.length - trig}/${measured.length} SHA-stamped` +
                   (trig ? `, ${trig} governed by a re-measure trigger` : '')
          })(), kind)
  }
}

// ------------------------------------------------------------------ staleness
// Staleness follows the paths a probe DECLARES it touches, not the calendar. Unrelated
// commits do not invalidate a measurement. But when currency cannot be determined at
// all, that is a failure - a green box would claim currency nobody established.
// Archived records (SUPERSEDED / REVERSED / RETIRED) are history, not live evidence.
{
  const ARCHIVED = new Set(['SUPERSEDED', 'REVERSED', 'RETIRED'])
  const live = findings.filter((f) => !ARCHIVED.has(f.status))
  const loadBearing = (f) => citedIds.has(f.id)

  const citedStale = live.filter((f) => f.status === 'STALE' && loadBearing(f))
  const stamped = live.filter((f) => f.tag === 'measured' && f.sha && f.status !== 'STALE')

  const drifted = [], undetermined = [], badPaths = [], unverifiableSnap = []
  const knownSnaps = knownSnapshots()
  const approvedStamps = new Map(!approval?.sha ? [] : parseFindings(
    gitRoot(['show', `${approval.sha}:${relative(repoRoot, isDir ? join(planPath, 'RESEARCH.md') : planPath)}`]))
    .map((f) => [f.id, f.snapshotId]))
  for (const f of stamped) {
    // A dirty-workspace stamp is only provenance if some published run recorded it.
    if (f.snapshotId?.includes('+') && !knownSnaps.has(f.snapshotId)) {
      unverifiableSnap.push(f)
      continue
    }
    // Probe metadata is checked for EVERY measured finding, not only ones behind HEAD.
    // A finding measured at the current snapshot is the common mid-loop case, and it
    // would otherwise be free to omit or misspell `Touches:` and pass.
    const probeFile = f.probe && findProbeFile(f.probe)
    const touches = probeTouches(probeFile)
    // No declared touched paths means currency can never be computed - not now, and not
    // on the next pass either. A green box would claim currency nobody established.
    if (!touches) { undetermined.push(f); continue }
    // A misspelled path matches nothing, and matching nothing looks exactly like
    // "nothing changed". Resolve every declared path before trusting any diff.
    const unresolved = touches.filter((t) =>
      gitRoot(['ls-files', '--error-unmatch', '--', t]) === null &&
      gitRoot(['cat-file', '-e', `${f.sha}:${t}`]) === null &&
      !existsSync(resolve(repoRoot, t)))
    if (unresolved.length) { badPaths.push({ f, paths: unresolved }); continue }

    if (git(['cat-file', '-e', `${f.sha}^{commit}`]) === null) continue // sha-stamped owns it
    const rel = relative(repoRoot, planDir)
    const probeRel = rel.startsWith('..') ? null : join(rel, relative(planDir, probeFile))
    const paths = [...touches, ...(probeRel ? [probeRel] : [])]
    // Compare what is on disk, not only what is committed: a fix pass edits probes before
    // anyone commits them. A dirty stamp's base commit predates the measured files, so its
    // record says what they were. One that is still byte-for-byte that has not drifted.
    const list = (args) => (gitRoot(args) ?? '').split('\0').filter(Boolean)
    const measuredAs = f.snapshotId?.includes('+') ? knownSnaps.get(f.snapshotId) : {}
    const under = (p) => paths.some((t) => p === t || p.startsWith(`${t.replace(/\/$/, '')}/`))
    const onDisk = (p) => (existsSync(join(repoRoot, p)) ? gitRoot(['hash-object', '--', p]) : null)
    // Evidence the approved plan already carried is judged at the approved commit. Anything
    // stamped since is new, and is judged against the code as it is now. The stamp decides,
    // not ancestry: after a squash merge the measured commit is not in the base's history.
    const at = approval?.sha
    if (at && approvedStamps.get(f.id) === f.snapshotId) {
      const then = (p) => gitRoot(['rev-parse', '--verify', '--quiet', `${at}:${p}`])
      const moved = list(['diff', '--name-only', '--no-renames', '-z', f.sha, at, '--', ...paths])
      const changed = measuredAs
        ? [...new Set([...moved, ...Object.keys(measuredAs).filter(under)])].filter((p) => !(p in measuredAs) || measuredAs[p] !== then(p))
        : moved
      if (changed.length) drifted.push({ f, first: changed[0] })
      continue
    }
    const changed = measuredAs
      ? [...new Set([
          ...list(['diff', '--name-only', '--no-renames', '-z', f.sha, '--', ...paths]),
          ...list(['ls-files', '-o', '--exclude-standard', '-z', '--', ...paths]),
          ...Object.keys(measuredAs).filter(under),
        ])].filter((p) => !(p in measuredAs) || measuredAs[p] !== onDisk(p))
      // A record from before changedFiles existed can only be compared by commit.
      : list(['diff', '--name-only', '--no-renames', '-z', `${f.sha}..HEAD`, '--', ...paths])
    if (changed.length) drifted.push({ f, first: changed[0] })
  }

  const expired = live.filter((f) => f.trigger?.date && f.trigger.date < todayISO)

  // Everything is reported; only live load-bearing evidence blocks Ready.
  const blocking = [
    ...(approval?.error ? [approval.error] : []),
    ...citedStale.map((f) => `${f.id} marked STALE but cited`),
    ...drifted.filter((d) => loadBearing(d.f)).map((d) => `${d.f.id} (${d.first} changed)`),
    // Structural defects block whether or not the finding is cited: they are about
    // whether the record is well-formed at all, not about how current it is.
    ...undetermined.map((f) => `${f.id} (no declared touched paths)`),
    ...badPaths.map((b) => `${b.f.id} (Touches path resolves nowhere: ${b.paths[0]})`),
    ...unverifiableSnap.map((f) => `${f.id} (snapshot ${f.snapshotId} vouched for by no valid run manifest)`),
    ...expired.filter(loadBearing).map((f) => `${f.id} (${f.trigger.raw})`),
  ]
  const nonBlocking = [
    ...drifted.filter((d) => !loadBearing(d.f)).map((d) => d.f.id),
    ...expired.filter((f) => !loadBearing(f)).map((f) => f.id),
  ]
  // Nothing declaring Touches anywhere is a convention nobody has adopted yet, not N defects.
  // The standard permits probes/shared/ and fixture directories, so walk files only -
  // readFileSync on a directory entry throws EISDIR and takes the whole gate down.
  const probeFiles = (d) => {
    if (!existsSync(d)) return []
    return readdirSync(d, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? probeFiles(join(d, e.name)) : [join(d, e.name)])
  }
  const anyTouches = probeFiles(join(planDir, 'probes')).some((f) => probeTouches(f))
  const onlyUndetermined = blocking.length > 0 && blocking.length === undetermined.length
  const kind = (!anyTouches && onlyUndetermined) ? 'adoption' : 'defect'
  const note = nonBlocking.length ? ` — also stale but not load-bearing: ${ids(nonBlocking)}` : ''
  if (kind === 'adoption') {
    box('staleness', 'Evidence is current', false,
      `no probe declares \`Touches:\` — adopt probe path metadata (${undetermined.length} findings)`, 'adoption')
  } else
  box('staleness', 'Evidence is current', blocking.length === 0,
    blocking.length ? `${blocking.length} load-bearing: ${ids(blocking)}${note}`
      : stamped.length ? `no declared touched path changed since its finding's snapshot${approval?.sha ? `, as of approval at ${approval.sha.slice(0, 7)}` : ''}${note}`
      : `nothing stamped to check${note}`)
}

// ---------------------------------------------------------------- supersession
{
  const needPointer = findings.filter((f) => f.status === 'SUPERSEDED' || f.status === 'REVERSED')
  const dangling = needPointer.filter((f) => f.refs.length === 0)
  box('supersession', 'Superseded/reversed findings point at their successor', dangling.length === 0,
    dangling.length ? `${ids(dangling)} ${dangling.length === 1 ? 'has' : 'have'} no successor reference`
      : `${needPointer.length} checked`)
}

// ---------------------------------------------------------------- registration
{
  const problems = []
  // Every markdown file in the plan, not just the README: the README migration moves
  // blocks down, and checking only the README would turn dead links green by relocating them.
  const mdFiles = []
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue
      const full = join(d, e.name)
      if (e.isDirectory()) walk(full)
      else if (e.name.endsWith('.md')) mdFiles.push(full)
    }
  }
  isDir ? walk(planPath) : mdFiles.push(planPath)

  for (const file of mdFiles) {
    const from = dirname(file)
    const where = relative(planDir, file) || basename(file)
    const body = unfenced(readFileSync(file, 'utf8'))
    const links = body.replace(/`[^`\n]*`/g, '``')
    for (const m of links.matchAll(/\]\(([^)\s]+)(?:\s+["'][^)]*)?\)/g)) {
      // External URLs and site-absolute paths can't be resolved from here.
      if (/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(m[1])) continue
      const [path, frag] = [m[1].split('#')[0], m[1].split('#')[1]]
      // Pure in-page anchor: the heading must exist in THIS file.
      if (!path) {
        if (frag && !slugs(body).has(frag.toLowerCase())) {
          problems.push(`dead anchor #${frag} (${where})`)
        }
        continue
      }
      const target = resolveTarget(from, path)
      if (!target) { problems.push(`dead link ${m[1]} (${where})`); continue }
      // A fragment on a real file must name a real heading, or it lands nowhere.
      if (frag && target.endsWith('.md')) {
        if (!slugs(readFileSync(target, 'utf8')).has(frag.toLowerCase())) {
          problems.push(`dead anchor ${m[1]} (${where})`)
        }
      }
    }
  }

  const plansRoot = dirname(planPath)
  // A README is an index only when it lists at least half of the other plans. Otherwise it is
  // a guide to writing them, perhaps with an example, and asking for an entry there would be
  // this skill's rule, not the project's.
  const plans = readdirSync(plansRoot, { withFileTypes: true })
    .filter((e) => !e.name.startsWith('.') && (e.isDirectory() || e.name.endsWith('.md')) && !['INDEX.md', 'README.md'].includes(e.name))
    .map((e) => e.name.replace(/\.md$/, ''))
  const others = plans.filter((p) => p !== basename(planPath).replace(/\.md$/, ''))
  const isIndex = (f) => {
    if (!existsSync(f)) return false
    if (basename(f) === 'INDEX.md') return true
    const linked = new Set([...readFileSync(f, 'utf8').matchAll(/\]\(([^)\s]+)/g)]
      .map((m) => m[1].replace(/^\.\//, '').split(/[/#]/)[0].replace(/\.md$/, '')))
    return others.length > 0 && others.filter((p) => linked.has(p)).length * 2 >= others.length
  }
  const index = ['INDEX.md', 'README.md'].map((f) => join(plansRoot, f)).find(isIndex)
  const name = basename(planPath).replace(/\.md$/, '')
  if (index && resolve(index) !== resolve(planPath)) {
    if (!readFileSync(index, 'utf8').includes(name)) problems.push(`not listed in ${basename(index)}`)
  }
  // Siblings are plan directories as often as single files; a directory's front door
  // is its README.md. Checking only *.md misses every directory-shaped sibling.
  for (const m of unfenced(README).matchAll(/\]\((\.\.\/[^)\s]+?)\)/g)) {
    const sib = resolveTarget(planDir, m[1].split('#')[0])
    if (!sib || !sib.endsWith('.md')) continue
    if (!readFileSync(sib, 'utf8').includes(name)) problems.push(`no backlink from ${relative(plansRoot, sib)}`)
  }
  box('registration', 'Registration: links resolve, indexed, backlinks reciprocal', problems.length === 0,
    problems.length ? problems.slice(0, 4).join('; ') + (problems.length > 4 ? ` (+${problems.length - 4})` : '')
      : 'links resolve, indexed, backlinks reciprocal')
}

// ------------------------------------------------------------ verification-log
// Presence is not a verdict. `refuted` and `inconclusive` do not clear the box.
{
  // Only findings with empirical content get verified. The standard skips `decided`,
  // `asserted`, and `build-gated` - there is nothing to re-run - but a REVERSED finding
  // always qualifies: it is a claim about two results.
  const cited = [...citedIds]
    .map((id) => findings.find((f) => f.id === id))
    .filter((f) => f && (f.tag === 'measured' || f.status === 'REVERSED'))
    .map((f) => f.id)
  const logSection = RESEARCH?.split(/^##\s+/m).find((s) => /^verification log/i.test(s)) ?? ''
  const logLines = logSection.split('\n')
  // The row whose Finding cell names the id, not one that mentions it in a note, and the
  // last such row, because a re-check is appended below the check it replaces.
  const logRow = (id) => logLines.findLast((l) => {
    const subject = l.trim().startsWith('|') ? l.split('|')[1] : l.split(/\b(?:holds|refuted|inconclusive)\b/i)[0]
    return new RegExp(`\\b${id}\\b`).test(subject)
  })
  const unlogged = [], bad = []
  for (const id of cited) {
    const line = logRow(id)
    if (!line) { unlogged.push(id); continue }
    const verdict = line.match(/\b(holds|refuted|inconclusive)\b/i)?.[1]?.toLowerCase()
    if (!verdict) bad.push(`${id} (no verdict)`)
    else if (verdict !== 'holds') bad.push(`${id} (${verdict})`)
  }
  const problems = []
  if (unlogged.length) problems.push(`${unlogged.length} cited but unlogged: ${ids(unlogged)}`)
  if (bad.length) problems.push(`${bad.length} not \`holds\`: ${ids(bad)}`)
  // 0/0 fails when the checker is BLIND, not when the eligible set is genuinely empty.
  // A plan of pure judgment calls has nothing to re-run and must be allowed to pass.
  box('verification-log', 'Load-bearing findings blind-checked and hold',
    blind ? false : problems.length === 0,
    !RESEARCH ? 'no RESEARCH.md — nothing to check'
      : cited.length === 0 ? 'no measured or reversed findings cited in README — nothing to verify'
      : !logSection ? `no "Verification log" section — adopt blind checks (${cited.length} load-bearing findings)`
      : problems.length ? problems.join('; ')
      : `${cited.length}/${cited.length} measured/reversed findings verified \`holds\``,
    !logSection ? 'adoption' : 'defect')
}

// ------------------------------------------------------------------------- report
// Graded boxes carry ids so the loop counts one combined work queue. Fixing a graded
// failure has to move the count, or the loop declares itself stuck while making progress.
const GRADED = [
  ['principles', 'Project principles and repo practice respected'],
  ['prior-art', 'Prior art checked before inventing'],
  ['forks-resolved', 'Every design fork resolved with evidence'],
  ['real-data', 'Real-data-checkable claims actually checked'],
  ['gaps-honest', 'Coverage gaps are honest and complete'],
  ['gate-measurable', 'Goals are genuinely measurable'],
  ['feasibility', 'Dependencies mapped and feasibility shown'],
  ['no-schedule', 'No pull requests, order of work, sizes or dates'],
]

const defects = boxes.filter((b) => b.kind === 'defect')
const adoptions = boxes.filter((b) => b.kind === 'adoption')
const failed = boxes.filter((b) => !b.pass)
const W = Math.max(...boxes.map((b) => b.name.length), ...GRADED.map((g) => g[1].length))
const rel = relative(process.cwd(), planPath) || '.'

console.log(`\n  plan: ${rel.startsWith('..') && rel.length > planPath.length ? planPath : rel}`)
console.log(`  head: ${git(['rev-parse', '--short', 'HEAD']) ?? '(not a git repo)'}\n`)
console.log('  MEASURED — arithmetic, not opinion')
for (const b of boxes) {
  const mark = b.pass ? '✓' : b.kind === 'adoption' ? '○' : '✗'
  console.log(`    ${mark} ${b.name.padEnd(W)}  ${b.detail}`)
}
console.log('\n  GRADED — the model decides; this script cannot check them')
for (const [id, name] of GRADED) console.log(`    ? ${name.padEnd(W)}  [${id}]`)

console.log(`\n  ✗ defects:  ${defects.length}${defects.length ? ` — ${ids(defects.map((b) => b.id), 9)}` : ''}`)
console.log(`  ○ adoption: ${adoptions.length}${adoptions.length ? ` — ${ids(adoptions.map((b) => b.id), 9)}` : ''}`)
console.log(`  ? graded:   ${GRADED.length} — the audit judges these and adds them to the queue`)
console.log(`\n  Defects are the plan wrong by its own lights. Adoption items are conventions this`)
console.log(`  plan predates — each is ONE migration task, not one per finding. Ready needs both`)
console.log(`  clear, but fix defects first: adoption is mechanical and defects are not.`)
console.log(`  Work queue = defects + adoption + graded failures; count all three across passes.\n`)

process.exit(failed.length ? 1 : 0)
