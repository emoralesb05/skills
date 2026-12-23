---
name: generate-release-notes
description: Generate release notes by comparing a source branch against a target branch — groups commits into themes, produces a conventional commit message and markdown release notes. Use when preparing a release, merging to main, or creating a changelog.
compatibility: Requires git and network access if fetching origin.
argument-hint: "[target-branch] [source-branch]"
---

# /generate-release-notes

Generate release notes by comparing a source branch against a target branch.

## Invocation

```
/generate-release-notes                    # default branch ← current branch
/generate-release-notes main develop       # explicit target and source
/generate-release-notes main feat/launch   # main ← feat/launch
```

- **Target branch**: the branch you are releasing into (defaults to the repository's default branch)
- **Source branch**: the branch containing the new changes (defaults to the current branch; ask if that is also the target)

## Workflow

### 1. Get branch context

```bash
git fetch origin
git log origin/<target>..<source-ref> --pretty=format:"%h %s" --no-merges
git diff origin/<target>...<source-ref> --stat
```

- Compare against `origin/<target>`. The fetch doesn't move a local branch, and a stale one makes changes that already shipped look new.
- `<source-ref>` is `origin/<source>`. Use the local branch when it has commits that aren't pushed or was never pushed, and say so.
- If releases are squash-merged or rebased into the target, the shipped commits never appear there and the log lists them again. Check `git merge-base origin/<target> <source-ref>`: when it is much older than the last release, use the last released source commit as the start of the log, or work from `git diff origin/<target> <source-ref>`, which compares content.
- State the two refs and commits you compared. If the fetch fails, say the comparison may be out of date.

For large releases, rely on the commit log and file stats rather than reading the full diff.

Then look for the project's own format: `CHANGELOG.md`, earlier GitHub releases, `.github/release.yml`, and release rules in its standards ([references/project-standards.md](references/project-standards.md)). If there is one, use its headings, order and voice in the steps below. Otherwise use these defaults.

### 2. Analyze and group changes

Group commits into high-level themes:

- **Features & Enhancements** — new capabilities added
- **Architecture & Refactoring** — technical debt, dependency upgrades, structural changes
- **Bug Fixes** — critical issues resolved

Don't list every commit — aggregate related commits into cohesive bullet points.

### 3. Generate two outputs

#### A. Conventional commit message

Use `chore(release):` convention. Append `!` if there are breaking changes.

```
chore(release): [3-5 words summarizing main theme]

- feat(scope): notable feature 1
- feat(scope): notable feature 2
- fix(scope): notable fix

[Optional] BREAKING CHANGE: description
```

Use the `commit-standards` skill for format guidance when it is available.

#### B. Markdown release notes

```markdown
# Release: [High-level Theme / Title]

## Summary
[1-2 paragraphs: overall impact and focus. Highlight the most important capabilities.]

## What Changed

### Features & Enhancements
- **[Feature Name]**: [Brief description — what it does and why it matters]

### Architecture & Refactoring
- **[Change Name]**: [Description of technical changes]

### Bug Fixes
- **[Fix Name]**: [What was fixed and impact]

## How It Works (optional)
[For major architectural shifts — briefly explain the new approach]

## Breaking Changes (if applicable)
- Migration steps, env var changes, or manual actions required
```

### Key principles

- **Focus on the big picture** — don't list every small commit
- **Be user/business focused in the Summary** — explain the value this release delivers
- **Highlight breaking changes** — migrations, env var changes, manual steps must be prominent
- **Omit empty sections** — skip How It Works if no architectural shifts

## What this skill does NOT do

- Create the release PR or merge branches
- Tag releases or publish to package registries
- Deploy to production
