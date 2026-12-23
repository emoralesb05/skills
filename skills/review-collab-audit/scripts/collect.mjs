#!/usr/bin/env node
// Collect the pull requests merged in a window, with their reviews, comments, commits and files.
//
// Usage: node collect.mjs --repo owner/name --window YYYY-MM-DD..YYYY-MM-DD [--exclude-title regex] [--agents a,b]
//
// Run it from a scratch directory: the output has usernames and comment text.
// Writes prs.json and collect_meta.json there. Running it again for the same arguments
// fetches only the pull requests that are missing.
// Uses the gh CLI's login and only sends GET requests.
// Exit codes: 0 complete, 1 usage or search error, 2 some pull requests failed (run again),
// 3 complete except for lists that GitHub capped.

import { execFile } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parseArgs, promisify } from 'node:util'

const run = promisify(execFile)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const CONCURRENCY = 5
const DAY = 24 * 3600 * 1000

const { values } = parseArgs({
  options: {
    repo: { type: 'string' },
    window: { type: 'string' },
    'exclude-title': { type: 'string', default: '^chore\\(release\\)' },
    agents: { type: 'string', default: 'claude,Copilot,cursoragent' },
  },
})
const { repo, window, 'exclude-title': excludeTitle } = values
const dates = window?.match(/^(\d{4}-\d{2}-\d{2})\.\.(\d{4}-\d{2}-\d{2})$/)
if (!/^[\w.-]+\/[\w.-]+$/.test(repo ?? '') || !dates || !(Date.parse(dates[1]) <= Date.parse(dates[2]))) {
  console.error('usage: collect.mjs --repo owner/name --window YYYY-MM-DD..YYYY-MM-DD [--exclude-title regex] [--agents a,b]')
  process.exit(1)
}
const [, from, to] = dates
const excluded = new RegExp(excludeTitle)
// Coding agents that GitHub lists as ordinary users, so their commits don't read as a colleague's.
const agents = new Set(values.agents.toLowerCase().split(',').map((name) => name.trim()))

async function get(path, params = {}) {
  const args = ['api', '-X', 'GET', path]
  for (const [key, value] of Object.entries(params)) args.push('-f', `${key}=${value}`)
  for (let attempt = 1; ; attempt++) {
    try {
      return JSON.parse((await run('gh', args, { maxBuffer: 64 * 1024 * 1024 })).stdout)
    } catch (error) {
      if (attempt === 3) throw new Error((error.stderr || error.message).trim().slice(0, 300))
      await sleep(attempt * 3000)
    }
  }
}

async function list(path) {
  const items = []
  for (let page = 1; ; page++) {
    const batch = await get(path, { per_page: 100, page })
    items.push(...batch)
    if (batch.length < 100) return items
  }
}

const capped = []

// Search serves at most 1000 results a query, so search four weeks at a time.
async function search() {
  const found = new Map()
  for (let start = Date.parse(from); start <= Date.parse(to); start += 28 * DAY) {
    const end = Math.min(start + 27 * DAY, Date.parse(to))
    const range = [start, end].map((t) => new Date(t).toISOString().slice(0, 10)).join('..')
    for (let page = 1; page <= 10; page++) {
      const result = await get('search/issues', { q: `repo:${repo} is:pr merged:${range}`, per_page: 100, page })
      for (const item of result.items) found.set(item.number, item)
      if (result.incomplete_results) capped.push(`search ${range}: incomplete results`)
      if (page === 1 && result.total_count > 1000) capped.push(`search ${range}: 1000 of ${result.total_count}`)
      await sleep(2000) // the search limit is 30 requests a minute
      if (result.items.length < 100) break
    }
  }
  return [...found.values()].sort((a, b) => a.number - b.number)
}

const user = (account) => ({ login: account?.login ?? null, bot: account?.type === 'Bot' || agents.has(account?.login?.toLowerCase()) })

async function details(number) {
  const base = `repos/${repo}`
  const [pr, commits, reviews, comments, inline, files] = await Promise.all([
    get(`${base}/pulls/${number}`),
    list(`${base}/pulls/${number}/commits`),
    list(`${base}/pulls/${number}/reviews`),
    list(`${base}/issues/${number}/comments`),
    list(`${base}/pulls/${number}/comments`),
    list(`${base}/pulls/${number}/files`),
  ])
  return {
    number,
    url: pr.html_url,
    title: pr.title,
    body: pr.body ?? '',
    author: user(pr.user),
    createdAt: pr.created_at,
    mergedAt: pr.merged_at,
    additions: pr.additions,
    deletions: pr.deletions,
    totals: { commits: pr.commits, files: pr.changed_files },
    commits: commits.map((c) => ({
      author: user(c.author),
      date: c.commit.committer?.date ?? null,
      merge: c.parents.length > 1,
      subject: c.commit.message.split('\n')[0],
    })),
    reviews: reviews.map((r) => ({ author: user(r.user), at: r.submitted_at ?? null, state: r.state, body: r.body ?? '' })),
    comments: comments.map((c) => ({ author: user(c.user), at: c.created_at, body: c.body ?? '' })),
    inline: inline.map((c) => ({ author: user(c.user), at: c.created_at, path: c.path, body: c.body ?? '' })),
    files: files.map((f) => f.filename),
  }
}

let previous = []
if (existsSync('collect_meta.json') && existsSync('prs.json')) {
  const meta = JSON.parse(readFileSync('collect_meta.json', 'utf8'))
  if (meta.repo === repo && meta.window === window && meta.agents === values.agents) previous = JSON.parse(readFileSync('prs.json', 'utf8'))
}
const done = new Map(previous.map((pr) => [pr.number, pr]))

let found
try {
  found = await search()
} catch (error) {
  console.error(`search failed: ${error.message}`)
  process.exit(1)
}
const bots = found.filter((pr) => pr.user?.type === 'Bot')
const rollups = found.filter((pr) => pr.user?.type !== 'Bot' && excluded.test(pr.title))
const cohort = found.filter((pr) => pr.user?.type !== 'Bot' && !excluded.test(pr.title))

const failures = []
const queue = cohort.filter((pr) => !done.has(pr.number)).map((pr) => pr.number)
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  for (let number = queue.shift(); number !== undefined; number = queue.shift()) {
    try {
      done.set(number, await details(number))
    } catch (error) {
      failures.push({ number, error: error.message })
    }
  }
}))

const prs = cohort.map((pr) => done.get(pr.number)).filter(Boolean)
for (const pr of prs) {
  // GitHub lists at most 250 commits and 3000 files for a pull request.
  for (const kind of ['commits', 'files']) {
    if (pr[kind].length < pr.totals[kind]) capped.push(`#${pr.number} ${kind}: ${pr[kind].length} of ${pr.totals[kind]}`)
  }
}

writeFileSync('prs.json', JSON.stringify(prs, null, 1))
writeFileSync('collect_meta.json', JSON.stringify({
  repo, window, agents: values.agents, collectedAt: new Date().toISOString(), collected: prs.length,
  excluded: { bots: bots.length, titles: rollups.map((pr) => pr.number) }, capped, failures,
}, null, 2))
console.log(`${prs.length} of ${cohort.length} pull requests collected, ${bots.length + rollups.length} excluded, ${failures.length} failed, ${capped.length} capped`)
process.exitCode = failures.length ? 2 : capped.length ? 3 : 0
