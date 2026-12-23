---
name: commit-standards
description: Conventional commit message standards — types, scopes, format, and examples. Use when writing commit messages, generating PR titles, or reviewing commit history.
user-invocable: false
---

# Commit Standards

Conventional commit format for all commits in a project. Based on the [Conventional Commits specification](https://www.conventionalcommits.org/).

**The project's own convention wins.** Before using these defaults, check for a commitlint or release-tool configuration, a rule in the contributing guide or organization standards ([references/project-standards.md](references/project-standards.md)), and the style of `git log --oneline -20`. Use this skill for what they leave open.

## Format

```
type(scope): description

[optional body]

[optional footer]
```

## Types

| Type | Description | Example |
|------|-------------|---------|
| `feat` | New feature | `feat(dashboard): add custom chart colors` |
| `fix` | Bug fix | `fix(auth): resolve token refresh race condition` |
| `chore` | Maintenance, tooling, dependencies | `chore(deps): upgrade next.js to 14.2` |
| `docs` | Documentation only | `docs(api): update authentication guide` |
| `refactor` | Code restructuring without behavior change | `refactor(reports): extract query builder logic` |
| `perf` | Performance improvement | `perf(queries): add database index for dashboard loads` |
| `test` | Adding/updating tests | `test(dashboard): add generation validation tests` |
| `style` | Formatting, whitespace (not UI styling) | `style(api): fix indentation in route handlers` |
| `ci` | CI/CD configuration | `ci(github): add automated deployment workflow` |

## Scope

**Include a scope**, unless the project doesn't use them. It indicates the area of the codebase affected. Infer scopes from the current project — check `git log --oneline -20` for recent conventions, or derive from the directory/domain the change touches.

Common scope categories:
- **Feature areas**: the product domain (e.g., `dashboard`, `reports`, `auth`)
- **Technical areas**: `api`, `db`, `ui`, `dev`, `deps`
- **Infrastructure**: `ci`, `docker`, `deploy`

## Description rules

- **Imperative mood** — "add" not "added" or "adds"
- **Lowercase** — `add feature` not `Add feature`
- **No period** — `add feature` not `add feature.`
- **Under 72 characters**
- **Be specific** — say what changed, not just where

## Good examples

```
feat(dashboard): add drill-down capability to chart widgets
fix(auth): prevent duplicate session creation on refresh
chore(deps): upgrade anthropic SDK to 0.28.0
refactor(reports): extract data fetching to server layer
perf(queries): implement query result caching
```

## Bad examples

```
fixed bug                          (not specific, wrong tense)
Added new feature to dashboard     (not imperative, capitalized)
Update files.                      (has period, not specific)
feat: stuff                        (no scope, not descriptive)
WIP                                (not meaningful)
```

## Body (optional)

Explain **what** changed (if not obvious), **why** it changed, and **how** it works (if complex). Wrap at 72 characters.

## Footer (optional)

- **Breaking changes**: `BREAKING CHANGE: description`
- **Issue references**: `Fixes #123`, `Closes #456`, `Refs #789`
- **Co-authors**: `Co-authored-by: Name <email>`

## Branch name alignment

| Branch pattern | Commit type |
|----------------|-------------|
| `feature/*` or `feat/*` | `feat` |
| `fix/*` or `bugfix/*` | `fix` |
| `chore/*` | `chore` |
| `refactor/*` | `refactor` |
| `docs/*` | `docs` |

## Multiple commits

- Each commit should be atomic — one logical change
- Each commit should build — don't break the build mid-branch
- Squash "fix typo" or "WIP" commits before merging

## What this skill does NOT do

- Enforce commit message format via hooks or linting
- Auto-generate commit messages — it provides the standard for you or the agent to follow
