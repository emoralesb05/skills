#!/usr/bin/env node
// Turn collect.mjs output into team-level process measures.
//
// Usage: node summarize.mjs   (in the directory that holds prs.json and collect_meta.json)
//
// Writes metrics.json and prints it. The output has no usernames and nothing broken down
// by person. references/methodology.md defines every measure.

import { readFileSync, writeFileSync } from 'node:fs'

const DEFINITIONS = 1
const MIN_AREA_PRS = 3
const SIZES = [['under 100', 100], ['100-399', 400], ['400-999', 1000], ['1000 and up', Infinity]]

const prs = JSON.parse(readFileSync('prs.json', 'utf8'))
const meta = JSON.parse(readFileSync('collect_meta.json', 'utf8'))

const round = (n) => Math.round(n * 100) / 100
const share = (part, whole) => (whole ? round(part / whole) : null)
const hours = (a, b) => (Date.parse(b) - Date.parse(a)) / 3600000

/** Nearest-rank percentiles, so every reported number is one that really occurred. */
function spread(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b)
  const at = (p) => (sorted.length ? round(sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)]) : null)
  return { count: sorted.length, median: at(0.5), p90: at(0.9) }
}

function analyze(pr) {
  const beforeMerge = (e) => e.at && e.at <= pr.mergedAt
  const peer = (e) => e.author.login && !e.author.bot && e.author.login !== pr.author.login
  const events = [
    ...pr.comments.map((c) => ({ ...c, feedback: true })),
    ...pr.inline.map((c) => ({ ...c, feedback: true })),
    ...pr.reviews.map((r) => ({ ...r, feedback: r.body.trim() !== '' })),
  ].filter(beforeMerge).sort((a, b) => a.at.localeCompare(b.at))

  const responses = events.filter(peer)
  const feedback = responses.filter((e) => e.feedback)
  const commits = pr.commits.filter((c) => !c.merge)
  const peerCommit = commits.some(peer)

  let depth = 'none'
  if (feedback.length && peerCommit) depth = 'commentAndCommit'
  else if (feedback.length) depth = 'commentOnly'
  else if (peerCommit) depth = 'commitOnly'
  else if (responses.some((e) => e.state === 'APPROVED')) depth = 'approvalOnly'

  return {
    number: pr.number,
    lines: pr.additions + pr.deletions,
    depth,
    firstResponse: responses.length ? hours(pr.createdAt, responses[0].at) : null,
    toMerge: hours(pr.createdAt, pr.mergedAt),
    reviewers: new Set(feedback.map((e) => e.author.login)),
    changedAfter: feedback.length > 0 && commits.some((c) => c.date > feedback[0].at),
    automated: events.some((e) => e.author.bot),
    areas: new Set(pr.files.map((f) => f.split('/').slice(0, -1).slice(0, 2).join('/') || '(root)')),
  }
}

const rows = prs.map(analyze)
const withFeedback = rows.filter((r) => r.reviewers.size)

function measures(group) {
  const responded = group.filter((r) => r.firstResponse !== null)
  return {
    pullRequests: group.length,
    noPeerFeedback: share(group.filter((r) => !r.reviewers.size).length, group.length),
    hoursToFirstResponse: spread(responded.map((r) => r.firstResponse)),
    hoursToMerge: spread(group.map((r) => r.toMerge)),
  }
}

const reviewDepth = { none: 0, approvalOnly: 0, commentOnly: 0, commitOnly: 0, commentAndCommit: 0 }
for (const r of rows) reviewDepth[r.depth]++

const bySize = {}
let floor = 0
for (const [label, ceiling] of SIZES) {
  bySize[label] = measures(rows.filter((r) => r.lines >= floor && r.lines < ceiling))
  floor = ceiling
}

const areas = new Map()
for (const r of rows) for (const area of r.areas) areas.set(area, [...(areas.get(area) ?? []), r])
const byArea = [...areas]
  .filter(([, group]) => group.length >= MIN_AREA_PRS)
  .map(([area, group]) => ({
    area, pullRequests: group.length, noPeerFeedback: share(group.filter((r) => !r.reviewers.size).length, group.length),
  }))
  .sort((a, b) => b.pullRequests - a.pullRequests)

const covered = new Map()
for (const r of withFeedback) for (const login of r.reviewers) covered.set(login, (covered.get(login) ?? 0) + 1)

const mergedAt = new Map(prs.map((pr) => [pr.number, pr.mergedAt]))
const LINK = String.raw`(?:https?:\/\/[^\s/]+\/[\w.-]+\/[\w.-]+\/(?:pull|issues)\/|(?:[\w.-]+\/[\w.-]+)?#)\d+`
// A verb, then one or more references: "Fixes: #1", "follow-up to #1 and #2", "reverts <url>".
const REFERENCE = new RegExp(String.raw`\b(fix(?:es|ed)?(?: for)?|follow[- ]?up(?: (?:to|for|on|of))?|regression (?:from|in)|reverts?):?\s+(?:PR\s+)?(${LINK}(?:(?:,\s*(?:and\s+)?|\s+and\s+|\s*&\s*)${LINK})*)`, 'gi')
const ONE = /(?:https?:\/\/[^\s/]+\/([\w.-]+\/[\w.-]+)\/(?:pull|issues)\/|([\w.-]+\/[\w.-]+)?#)(\d+)/gi
const followUps = []
for (const pr of prs) {
  const seen = new Set()
  const mentions = [...`${pr.title}\n${pr.body}`.matchAll(REFERENCE)]
    .flatMap(([, kind, refs]) => [...refs.matchAll(ONE)].map((ref) => ({ kind, otherRepo: ref[1] ?? ref[2], id: ref[3] })))
  for (const { kind, otherRepo, id } of mentions) {
    const earlier = Number(id)
    if (otherRepo && otherRepo.toLowerCase() !== meta.repo.toLowerCase()) continue
    if (seen.has(earlier) || earlier === pr.number || !(mergedAt.get(earlier) < pr.mergedAt)) continue
    seen.add(earlier)
    followUps.push({ pullRequest: pr.number, earlier, kind: kind.toLowerCase(), daysLater: round(hours(mergedAt.get(earlier), pr.mergedAt) / 24) })
  }
}

const metrics = {
  definitions: DEFINITIONS,
  repo: meta.repo,
  window: meta.window,
  coverage: {
    complete: !meta.failures.length && !meta.capped.length,
    failed: meta.failures.map((f) => f.number), capped: meta.capped, excluded: meta.excluded,
  },
  ...measures(rows),
  reviewDepth,
  changedAfterFeedback: share(withFeedback.filter((r) => r.changedAfter).length, withFeedback.length),
  automatedReview: share(rows.filter((r) => r.automated).length, rows.length),
  reviewerSpread: { reviewers: covered.size, busiestShare: share(Math.max(0, ...covered.values()), withFeedback.length) },
  bySize,
  byArea,
  followUps,
}
writeFileSync('metrics.json', JSON.stringify(metrics, null, 2) + '\n')
console.log(JSON.stringify(metrics, null, 2))
