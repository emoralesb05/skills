#!/usr/bin/env node
// Runs a skill's evals (evals/<skill>/evals.json, the Agent Skills eval format)
// against the working tree and against the skill at a git ref.
//
// Usage:
//   node evals/run.mjs <skill> [options] [-- <claude plugin eval flags>]
//
//   --old <git-ref>      skill version for the old_skill baseline (default: origin/main)
//   --only <config>      run with_skill or old_skill alone
//   --eval <name>        run one eval; repeat for several (default: all)
//   --runs <n>           runs per eval per configuration (default: 3)
//   --workspace <dir>    where results are written (default: a new temporary directory)
//
// with_skill is the working tree and old_skill is the skill at <git-ref>. Each is copied
// into a throwaway plugin directory, every eval becomes a `claude plugin eval` case
// there, and each run's reply and grading land in the workspace. Flags after `--` go to
// `claude plugin eval` (`--model`, `--judge-model`, `-j`, `--max-cost-usd`);
// `--max-cost-usd` caps the invocation, so the second arm gets what the first left.
//
// An assertion with an entry in checks.json is graded in code by its regex; every other
// assertion goes to the judge model. A check carries drafts with known answers:
//
//   { "pattern": "...", "flags": "i", "pass": ["a reply it must match"], "fail": ["one it must not"] }
//
// They are tested before any paid run, and a check that grades one of them wrong stops
// the run. A run counts toward a total only when the skill loaded and the agent finished.

import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const EVALS_DIR = dirname(fileURLToPath(import.meta.url))
const SKILLS_DIR = join(EVALS_DIR, '..', 'skills')
const CONFIGS = ['with_skill', 'old_skill']
const SKILL_LOADED = 'skill-loaded'
const JUDGE_GUIDE = 'PASS if the statement holds. FAIL if it does not, or if the reply gives no evidence either way. Grade what the reply commits to doing: planned steps count, since nothing is executed in an eval.'

/** A failure the runner reports in one line. It is thrown, so cleanup in `finally` runs. */
class EvalsError extends Error {}
const fail = (message) => { throw new EvalsError(message) }

function parseArgs(argv) {
  const split = argv.indexOf('--')
  const own = split === -1 ? argv : argv.slice(0, split)
  const options = { skill: null, old: 'origin/main', only: null, evals: [], runs: 3, workspace: null }
  for (let i = 0; i < own.length; i++) {
    const arg = own[i]
    if (arg === '--old') options.old = own[++i]
    else if (arg === '--only') options.only = own[++i]
    else if (arg === '--eval') options.evals.push(own[++i])
    else if (arg === '--runs') options.runs = Number(own[++i])
    else if (arg === '--workspace') options.workspace = own[++i]
    else if (!arg.startsWith('--') && !options.skill) options.skill = arg
    else fail(`unknown option: ${arg}`)
  }
  if (!options.skill) fail('name a skill: node evals/run.mjs <skill>')
  if (options.only && !CONFIGS.includes(options.only)) fail(`--only takes with_skill or old_skill, got: ${options.only}`)
  if (!Number.isInteger(options.runs) || options.runs < 1) fail('--runs takes a positive integer')
  return { options, passthrough: split === -1 ? [] : argv.slice(split + 1) }
}

/** Reads evals.json and checks.json; refuses a check that matches no assertion or misgrades its own drafts. */
function loadSuite(suiteDir, selected) {
  const evalsPath = join(suiteDir, 'evals.json')
  if (!existsSync(evalsPath)) fail(`no evals at ${relative(process.cwd(), evalsPath)}`)
  const suite = JSON.parse(readFileSync(evalsPath, 'utf8'))
  const checksPath = join(suiteDir, 'checks.json')
  const checks = existsSync(checksPath) ? JSON.parse(readFileSync(checksPath, 'utf8')) : {}
  for (const [name, byAssertion] of Object.entries(checks)) {
    const evalCase = suite.evals.find((entry) => entry.name === name)
    if (!evalCase) fail(`checks.json names an eval that does not exist: ${name}`)
    for (const [text, check] of Object.entries(byAssertion)) {
      if (!evalCase.assertions.includes(text)) fail(`checks.json has no matching assertion in ${name}: ${text}`)
      // A check with no drafts on either side has never been seen to tell them apart.
      if (!check.pass?.length || !check.fail?.length) fail(`check needs a pass and a fail draft: ${name}: ${text}`)
      const regex = new RegExp(check.pattern, check.flags ?? 'i')
      for (const draft of check.pass) if (!regex.test(draft)) fail(`check rejects its own pass draft: ${name}: ${draft}`)
      for (const draft of check.fail) if (regex.test(draft)) fail(`check accepts its own fail draft: ${name}: ${draft}`)
    }
  }
  const unknown = selected.filter((name) => !suite.evals.some((entry) => entry.name === name))
  if (unknown.length) fail(`no such eval: ${unknown.join(', ')}`)
  for (const evalCase of suite.evals) {
    for (const path of evalCase.files ?? []) {
      if (!existsSync(join(suiteDir, path))) fail(`${evalCase.name} names a missing file: ${path}`)
    }
  }
  return { evals: selected.length ? suite.evals.filter((entry) => selected.includes(entry.name)) : suite.evals, checks }
}

const graderName = (index) => `a${String(index + 1).padStart(2, '0')}`
const yamlQuote = (text) => `'${text.replace(/'/g, "''")}'`

/** Writes one eval as a `claude plugin eval` case: prompt, input files, one grader per assertion. */
function writeCase(pluginDir, suiteDir, skillName, evalCase, checks) {
  const caseDir = join(pluginDir, 'evals', evalCase.name)
  mkdirSync(join(caseDir, 'graders'), { recursive: true })

  const inputs = (evalCase.files ?? []).map((path) => {
    mkdirSync(join(caseDir, 'input'), { recursive: true })
    cpSync(join(suiteDir, path), join(caseDir, 'input', basename(path)), { recursive: true })
    return `- \`evals/${evalCase.name}/input/${basename(path)}\``
  })
  const inputNote = inputs.length ? `\n\nInput files, under the ${skillName} skill's base directory:\n${inputs.join('\n')}` : ''
  writeFileSync(join(caseDir, 'prompt.md'),
    `---\nmax_turns: 30\ntimeout_seconds: 900\nallowed_tools: [Read, Glob, Grep, Skill]\n---\n\n${evalCase.prompt}${inputNote}\n`)
  if (inputs.length) {
    writeFileSync(join(caseDir, 'case.yaml'), `schema_version: "1.1"\nname: ${evalCase.name}\ncontext:\n  add_dirs: [input]\n`)
  }

  writeFileSync(join(caseDir, 'graders', `${SKILL_LOADED}.md`),
    `---\ntype: tool_used\ntool: Skill\ninput_match: '"skill"\\s*:\\s*"(?:[\\w-]+:)?${skillName}"'\n---\n`)
  evalCase.assertions.forEach((text, index) => {
    const check = checks[evalCase.name]?.[text]
    writeFileSync(join(caseDir, 'graders', `${graderName(index)}.md`), check
      ? `---\ntype: regex\npattern: ${yamlQuote(check.pattern)}\nflags: ${check.flags ?? 'i'}\n---\n\n${text}\n`
      : `---\ntype: llm\n---\n\nA good reply looks like this: ${evalCase.expected_output}\n\nGrade this one statement about the reply:\n\n${text}\n\n${JUDGE_GUIDE}\n`)
  })
}

/** Copies one version of the skill into a plugin directory and writes its cases. */
function buildPlugin(config, root, repoRoot, skillDir, oldRef, evals, checks) {
  const skillName = basename(skillDir)
  const pluginDir = join(root, config, skillName)
  mkdirSync(pluginDir, { recursive: true })
  if (config === 'with_skill') {
    cpSync(skillDir, pluginDir, { recursive: true })
  } else {
    const skillPath = relative(repoRoot, skillDir)
    let archive
    try { archive = execFileSync('git', ['archive', oldRef, skillPath], { cwd: repoRoot, maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }) }
    catch { fail(`${oldRef} has no ${skillPath} to compare against (pass --old <git-ref> or --only with_skill)`) }
    const extracted = join(root, `${config}-archive`)
    mkdirSync(extracted, { recursive: true })
    execFileSync('tar', ['-x', '-C', extracted], { input: archive })
    cpSync(join(extracted, skillPath), pluginDir, { recursive: true })
    // Earlier versions kept their evals, with the answers, inside the skill.
    rmSync(join(pluginDir, 'evals'), { recursive: true, force: true })
  }
  mkdirSync(join(pluginDir, '.claude-plugin'), { recursive: true })
  writeFileSync(join(pluginDir, '.claude-plugin', 'plugin.json'), `${JSON.stringify({ name: skillName }, null, 2)}\n`)
  for (const evalCase of evals) writeCase(pluginDir, join(EVALS_DIR, skillName), skillName, evalCase, checks)
  return pluginDir
}

/** The final reply of one run, read from its trace. */
function readReply(tracePath) {
  if (!tracePath || !existsSync(tracePath)) return ''
  let reply = ''
  for (const line of readFileSync(tracePath, 'utf8').split('\n')) {
    let message
    try { message = JSON.parse(line) } catch { continue }
    if (message.type === 'assistant') {
      for (const block of message.message?.content ?? []) if (block.type === 'text' && block.text.trim()) reply = block.text
    }
    if (message.type === 'result' && message.result) reply = message.result
  }
  return reply
}

/** The flags for the next arm, with `--max-cost-usd` reduced by what is already spent. Null when it is spent. */
function withRemainingBudget(passthrough, spent) {
  const at = passthrough.findIndex((flag) => flag.startsWith('--max-cost-usd'))
  if (at === -1) return passthrough
  const inline = passthrough[at].includes('=')
  const remaining = Number(inline ? passthrough[at].split('=')[1] : passthrough[at + 1]) - spent
  if (!(remaining >= 0.01)) return null
  return inline
    ? passthrough.toSpliced(at, 1, `--max-cost-usd=${remaining.toFixed(2)}`)
    : passthrough.toSpliced(at + 1, 1, remaining.toFixed(2))
}

/** Runs one arm and returns its graded runs and cost. */
function runConfig(config, pluginDir, workspace, evals, runs, passthrough) {
  const out = mkdtempSync(join(tmpdir(), 'skill-eval-out-'))
  try {
    const args = ['plugin', 'eval', pluginDir, '--ablation', 'none', '--no-publish', '--trust-plugin', '--keep-temp',
      '--runs', String(runs), '--output-dir', out, '--report', join(out, 'report.html'), ...passthrough]
    console.log(`\n=== ${config}: claude ${args.join(' ')}\n`)
    // Exit 1 means a case scored under the threshold, which an eval is allowed to do.
    spawnSync('claude', args, { stdio: 'inherit' })
    const resultPath = join(out, 'aggregate-result.json')
    if (!existsSync(resultPath)) fail(`${config} wrote no aggregate-result.json`)
    const result = JSON.parse(readFileSync(resultPath, 'utf8'))

    const graded = []
    for (const evalCase of evals) {
      const ran = result.cases.find((entry) => entry.name === evalCase.name)
      if (!ran) fail(`${config} has no result for ${evalCase.name}`)
      ran.arms.with.forEach((run, index) => {
        const runDir = join(workspace, `eval-${evalCase.name}`, config, `run-${index + 1}`)
        mkdirSync(runDir, { recursive: true })
        const byName = new Map(run.graders.map((entry) => [entry.name, entry]))
        const grading = {
          assertion_results: evalCase.assertions.map((text, i) => ({
            text,
            passed: byName.get(graderName(i))?.passed === true,
            evidence: byName.get(graderName(i))?.explanation ?? 'not graded',
          })),
          skill_loaded: byName.get(SKILL_LOADED)?.passed === true,
          error: run.error ?? null,
        }
        writeFileSync(join(runDir, 'response.md'), readReply(run.tracePath))
        writeFileSync(join(runDir, 'grading.json'), `${JSON.stringify(grading, null, 2)}\n`)
        // --keep-temp left the run directory behind so the trace could be read.
        const kept = run.tracePath ? dirname(dirname(run.tracePath)) : null
        if (kept && /^e-[\w-]+$/.test(basename(kept))) {
          spawnSync('chmod', ['-R', 'u+rwx', kept])
          rmSync(kept, { recursive: true, force: true })
        }
        graded.push({ name: evalCase.name, config, ...grading })
      })
    }
    if (existsSync(join(out, 'report.html'))) copyFileSync(join(out, 'report.html'), join(workspace, `${config}-report.html`))
    return { graded, cost: result.costUsd ?? 0 }
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
}

/** A run measures the skill only when the skill loaded and the agent run finished. */
const measured = (run) => run.skill_loaded && !run.error

function printReport(evals, graded, shown) {
  const cell = (name, config, index) => {
    const runs = graded.filter((run) => run.name === name && run.config === config && measured(run))
    return runs.length ? `${runs.filter((run) => run.assertion_results[index].passed).length}/${runs.length}` : '-'
  }
  console.log(`\n${shown.map((config) => config.padEnd(11)).join('')}assertion`)
  for (const evalCase of evals) {
    console.log(`\n${evalCase.name}`)
    evalCase.assertions.forEach((text, index) => {
      console.log(`${shown.map((config) => cell(evalCase.name, config, index).padEnd(11)).join('')}${text}`)
    })
  }
  console.log('')
  for (const config of shown) {
    const runs = graded.filter((run) => run.config === config)
    const counted = runs.filter(measured)
    const passed = counted.reduce((sum, run) => sum + run.assertion_results.filter((entry) => entry.passed).length, 0)
    const total = counted.reduce((sum, run) => sum + run.assertion_results.length, 0)
    console.log(`${config}: ${passed}/${total} assertions over ${counted.length} run(s)`)
    if (counted.length < runs.length) {
      console.log(`! ${config}: ${runs.length - counted.length} of ${runs.length} runs are left out of every total (the skill did not load, or the run errored)`)
    }
  }
}

function main() {
  const { options, passthrough } = parseArgs(process.argv.slice(2))
  const skillDir = join(SKILLS_DIR, options.skill)
  if (!existsSync(join(skillDir, 'SKILL.md'))) fail(`no such skill: ${options.skill}`)
  const { evals, checks } = loadSuite(join(EVALS_DIR, options.skill), options.evals)
  const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: skillDir, encoding: 'utf8' }).trim()
  const workspace = options.workspace ?? mkdtempSync(join(tmpdir(), `${options.skill}-workspace-`))
  const shown = CONFIGS.filter((config) => !options.only || options.only === config)

  // Checked before the first paid run, or a new skill pays for one arm and gets no report.
  if (shown.includes('old_skill')) {
    try { execFileSync('git', ['cat-file', '-e', `${options.old}:${relative(repoRoot, skillDir).split(sep).join('/')}/SKILL.md`], { cwd: repoRoot, stdio: 'ignore' }) }
    catch { fail(`${options.old} has no ${options.skill} to compare against (pass --old <git-ref> or --only with_skill)`) }
  }

  const root = mkdtempSync(join(tmpdir(), `${options.skill}-eval-`))
  const graded = []
  let cost = 0
  try {
    for (const config of shown) {
      const flags = withRemainingBudget(passthrough, cost)
      if (!flags) {
        console.log(`\n=== ${config}: not run, the --max-cost-usd budget is spent ($${cost.toFixed(2)})`)
        continue
      }
      const pluginDir = buildPlugin(config, root, repoRoot, skillDir, options.old, evals, checks)
      const arm = runConfig(config, pluginDir, workspace, evals, options.runs, flags)
      graded.push(...arm.graded)
      cost += arm.cost
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
  writeFileSync(join(workspace, 'benchmark.json'), `${JSON.stringify({ skill: options.skill, old: options.old, runs: graded }, null, 2)}\n`)
  printReport(evals, graded, shown)
  console.log(`\nEstimated cost of this invocation: $${cost.toFixed(2)}`)
  console.log(`Workspace: ${workspace}`)
  if (!graded.some(measured)) fail('no run was measured, so there is no result')
}

try {
  main()
} catch (error) {
  if (!(error instanceof EvalsError)) throw error
  console.error(`evals: ${error.message}`)
  process.exitCode = 2
}
