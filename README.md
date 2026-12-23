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

## Install

```bash
npx skills add emoralesb05/skills                    # every skill, in this project
npx skills add emoralesb05/skills -g                 # every skill, in all projects
npx skills add emoralesb05/skills@research-plan      # one skill
```

Run the same command again to update.

## Evals

`research-plan` has eval cases. Run them with `node skills/run-evals.mjs research-plan`, which
uses your Claude Code login and counts against your usage.
