# skills

General skills for software development and architecture work. They follow the
[Agent Skills](https://agentskills.io) format, so they work with Claude Code, Codex, Cursor
and other agents that support it.

## Skills

| Skill | What it does |
|---|---|
| [`shape-idea`](skills/shape-idea/SKILL.md) | Turn an idea into a one-page brief: the goal, who it is for, what is out of scope and what has to be proven |
| [`research-plan`](skills/research-plan/SKILL.md) | Answer questions with evidence, or go on to a plan covering goals, metrics, architecture, dependencies and feasibility, audited until it is ready to build from |
| [`create-github-issue`](skills/create-github-issue/SKILL.md) | Turn the current conversation into a GitHub issue, from a quick bug to a phased epic |
| [`commit-standards`](skills/commit-standards/SKILL.md) | Conventional commit format. Agents load it when they need it |
| [`generate-pr-description`](skills/generate-pr-description/SKILL.md) | Draft or refresh a pull request description written for reviewers |
| [`scan-module`](skills/scan-module/SKILL.md) | Check one module for performance, security and quality issues |
| [`review-pr`](skills/review-pr/SKILL.md) | Review a pull request at a depth that fits it, with verified findings and separate decisions for people |
| [`review-collab-audit`](skills/review-collab-audit/SKILL.md) | Learn from merged pull requests how the review process works and what to improve |
| [`generate-release-notes`](skills/generate-release-notes/SKILL.md) | Summarize the changes between two branches as release notes |

## Use one, or several together

Every skill works on its own. Start wherever you are:

| You want to | Use | You need |
|---|---|---|
| Settle what an idea is for | `shape-idea` | The idea |
| Get questions answered, with evidence | `research-plan <topic> research` | The question and its goal |
| Get an architecture you can build from | `research-plan <topic>` | A brief, or the goal in your own words |
| Turn work into an issue | `create-github-issue` | A conversation or a plan |
| Review a change | `review-pr` | A pull request |

They also combine: `research-plan` starts from the brief that `shape-idea` writes. If there is no
brief, it takes the goal from your request, and asks only when that is unclear.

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
npx skills add emoralesb05/skills@research-plan      # one skill
```

Run the same command again to update.

## Working on the skills

Only `skills/` gets installed. Each folder there has to work alone, so a skill never links
outside its own folder. Evals and tests stay in this repository:

```bash
node evals/run.mjs review-pr --only with_skill                 # evals, on your Claude Code login
for t in tests/research-plan/{validate,plans/*-cases}.mjs; do node "$t"; done   # script tests, no model
```
