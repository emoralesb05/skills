# skills

General skills for software development and architecture work. They follow the
[Agent Skills](https://agentskills.io) format, so they work with Claude Code, Codex, Cursor
and other agents that support it.

## The process

Seven skills take work from an idea to something shipped and checked. Each one also works alone.
Their names start with `flow-`, so they list together and don't clash with commands your agent already has.

| Step | Skill | What it does | What you need |
|---|---|---|---|
| Shape | [`flow-shape-idea`](skills/flow-shape-idea/SKILL.md) | Settle the goal, who it is for and what is out of scope, on one page | An idea |
| Research | [`flow-research`](skills/flow-research/SKILL.md) | Probe, prototype and validate until the answers hold up, and design the whole system: goals, metrics, architecture, dependencies and feasibility | A brief, or the goal in your own words |
| Plan | [`flow-implementation-plan`](skills/flow-implementation-plan/SKILL.md) | Split the design into pieces and order them. Pull requests start here, not earlier | An approved design, or a clear feature |
| Build | [`flow-build`](skills/flow-build/SKILL.md) | Build one piece with its tests, and stop if the design turns out to be wrong | An issue, a piece or a request |
| Review | [`flow-review-pr`](skills/flow-review-pr/SKILL.md) | Read the code for problems, and check it against the plan | A pull request |
| Test | [`flow-test`](skills/flow-test/SKILL.md) | Run the software and check every criterion | A pull request, branch or feature |
| Feedback | [`flow-feedback`](skills/flow-feedback/SKILL.md) | Take what you learned back to the plan: change it when it was wrong, with your approval, or close it once it ships | A plan |

[`flow-status`](skills/flow-status/SKILL.md) shows where the work stands and what comes next.
`/flow-status <plan> run` also does it, and keeps going until it needs you: to approve the brief, the
plan or a change to either, or to merge.

The approved plan is what everything after it is checked against. When code and plan disagree, the
code gets fixed or the plan gets changed on purpose. Nobody edits the plan to match the code.

**People and agents read different things.** You read one page: a diagram, the few decisions that need you, and
what the result will be judged on. That is what you approve. The rest is for agents.

| | Files | What is in them |
|---|---|---|
| For people | `BRIEF.md`, `README.md` | The goal, how it fits together in a diagram, what needs your decision, what is still unknown |
| For agents | `ARCHITECTURE.md`, `RESEARCH.md`, `DECISIONS.md`, `IMPLEMENTATION.md`, `probes/` | The mechanism, the evidence, every smaller decision, the pieces of work |

One idea can become a **family** of plans, each with its own folder. The family has one brief and one page for
people that shows how the plans fit together.

You don't have to start at the top. For research alone, use `/flow-research <topic> findings`.
For a small fix, start at `flow-build`. Without a plan, each skill works from the issue or
what you tell it.

## Around the process

| Skill | What it does |
|---|---|
| [`write-issue`](skills/write-issue/SKILL.md) | Write one GitHub issue from the conversation |
| [`write-commit`](skills/write-commit/SKILL.md) | Write a commit message in the project's format |
| [`write-pr-description`](skills/write-pr-description/SKILL.md) | Draft or refresh a pull request description for reviewers |
| [`write-release-notes`](skills/write-release-notes/SKILL.md) | Summarize what changed between two branches |
| [`review-module`](skills/review-module/SKILL.md) | Review code that is already there, one folder at a time |
| [`audit-review-process`](skills/audit-review-process/SKILL.md) | Learn from merged pull requests how reviews work and what to improve |

## Your standards, not ours

The skills bring the method, and your documents bring the rules. Each skill looks for the
standards of the repository it runs in, follows pointers to organization-wide ones, and falls
back to its own defaults when there are none. There is nothing to configure.

They start from `AGENTS.md`, `CLAUDE.md` and `CONTRIBUTING.md`, follow what those point to, and use
your issue and pull request templates. To point them somewhere specific, add a section like this to `AGENTS.md`:

```markdown
## Standards

| Topic | Where |
|---|---|
| Architecture | `docs/architecture/README.md` |
| Security (mandatory, organization-wide) | `security.md` in the `acme/engineering` repository |
| API design | https://wiki.example.com/api-guidelines |
| Review checklist | the `acme-review` skill |
```

The rule closest to the code wins, except that an organization rule marked mandatory can't be
overridden. An organization document outside the repository works when your agent can open it,
through `gh`, a connector or the web.

## Install

```bash
npx skills add emoralesb05/skills                    # every skill, in this project
npx skills add emoralesb05/skills -g                 # every skill, in all projects
npx skills add emoralesb05/skills@flow-review-pr     # one skill
```

Run the same command again to update. Some skills have new names, so an older install keeps the old
folders. Remove those with:

```bash
npx skills remove research-plan create-github-issue commit-standards generate-pr-description generate-release-notes scan-module review-collab-audit review-pr
```

## Working on the skills

Only `skills/` gets installed. Each folder there has to work alone, so a skill never links
outside its own folder. Evals and tests stay in this repository:

```bash
node evals/run.mjs flow-review-pr --only with_skill                 # evals, on your Claude Code login
for t in tests/flow-research/{validate,plans/*-cases}.mjs; do node "$t"; done   # script tests, no model
```
