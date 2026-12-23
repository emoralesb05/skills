# skills

General skills for software development and architecture work. They follow the
[Agent Skills](https://agentskills.io) format, so they work with Claude Code, Codex, Cursor
and other agents that support it.

## Skills

| Skill | What it does |
|---|---|
| [`research-plan`](skills/research-plan/SKILL.md) | Write a design plan whose decisions are backed by evidence, then audit and fix it until it is ready to ticket |
| [`create-github-issue`](skills/create-github-issue/SKILL.md) | Turn the current conversation into a GitHub issue, from a quick bug to a phased epic |
| [`commit-standards`](skills/commit-standards/SKILL.md) | Conventional commit format. Agents load it when they need it |
| [`generate-pr-description`](skills/generate-pr-description/SKILL.md) | Draft or refresh a pull request description written for reviewers |
| [`scan-module`](skills/scan-module/SKILL.md) | Check one module for performance, security and quality issues |
| [`review-pr`](skills/review-pr/SKILL.md) | Review a pull request at a depth that fits it, with verified findings and separate decisions for people |
| [`review-collab-audit`](skills/review-collab-audit/SKILL.md) | Learn from merged pull requests how the review process works and what to improve |
| [`generate-release-notes`](skills/generate-release-notes/SKILL.md) | Summarize the changes between two branches as release notes |

## Your standards, not ours

The skills bring the method, and your documents bring the rules. Each skill looks for the
standards of the repository it runs in, follows pointers to organization-wide ones, and falls
back to its own defaults when there are none. There is nothing to configure.

They read what you already have: `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `REVIEW.md`,
architecture docs and decision records, issue and pull request templates, linter and CI
configuration. To point them somewhere specific, add a section like this to `AGENTS.md`:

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
through `gh`, a connector or the web. A skill tells you when it couldn't.
[`shared/project-standards.md`](shared/project-standards.md) has the full rules.

## Install

```bash
npx skills add emoralesb05/skills                    # every skill, in this project
npx skills add emoralesb05/skills -g                 # every skill, in all projects
npx skills add emoralesb05/skills@research-plan      # one skill
```

Run the same command again to update.

## Evals

Every skill has eval cases in `skills/<skill>/evals/`, most of them small sample repositories
with their own rules, to check that the skill follows the project instead of itself.

```bash
node skills/run-evals.mjs review-pr --only with_skill   # the skill as it is now
node skills/run-evals.mjs review-pr --old <git-ref>     # compared with an earlier version
```

Runs use your Claude Code login and count against your usage. The scripts in `research-plan`
have their own tests, which need no model: see
[`assets/fixtures`](skills/research-plan/assets/fixtures/README.md).

## Contributing

`shared/project-standards.md` is copied into each skill, because skills are installed one at a
time. Edit the shared file, then run `node scripts/sync-standards.mjs`. With `--check` it only
reports copies that are out of date.
