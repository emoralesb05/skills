# Reviewer-Centered PR Description Standard

A PR description is a maintained orientation map for human reviewers. It should let a reviewer understand the problem, intended outcome, final operating model, consequential constraints and decisions, deliberately unchanged behavior, review priorities, operational exposure, and actual verification without reconstructing the branch history.

## Contents

- [Source of truth](#source-of-truth)
- [Draft and refresh modes](#draft-and-refresh-modes)
- [Freshness marker](#freshness-marker)
- [Narrative standard](#narrative-standard)
- [Editorial compression](#editorial-compression)
- [Risk and reviewer focus](#risk-and-reviewer-focus)
- [Verification](#verification)
- [Titles and issue links](#titles-and-issue-links)
- [Output and confirmation](#output-and-confirmation)
- [Examples](#examples)

## Source of truth

Reconstruct the final design from the complete diff between the current `HEAD` and its merge base with the PR's actual base branch. Do not use only the latest commit, a file summary, or the PR's original comparison range.

Use evidence in this order:

1. Current code, complete diff, tests, migrations, configuration, and dependency changes
2. Relevant surrounding code and repository documentation
3. Still-applicable rationale and operational knowledge in the existing PR body or linked issues
4. Commit messages as historical clues

When sources conflict, describe the current branch. Preserve historical rationale only when it still explains a consequential part of the final implementation. Do not turn commit chronology, review replies, or an accumulated change diary into the description.

Inspect enough context to answer:

- What problem or limitation is being addressed, and what outcome should result?
- How does the final implementation behave end to end?
- Which trust boundaries, persisted data, APIs, jobs, flags, dependencies, or operator steps change?
- Which constraints, assumptions, and deliberate decisions shaped the implementation?
- What might a reviewer reasonably expect to change that deliberately does not?
- Where could failure occur, how far would it spread, and how would the change be disabled or reversed?
- Which checks demonstrably completed for the revision being described, and which remain outstanding?

## Draft and refresh modes

### Draft mode

Use draft mode when the current branch has no PR. Start from the complete branch diff and propose a title and body. Use the requested base branch, or the repository's default branch when none is supplied.

### Refresh mode

Automatically use refresh mode when the current branch already has a PR. Read its state, title, body, base, and remote head before drafting the replacement. Report a closed or merged state rather than silently treating the branch as a new draft.

Reconcile each meaningful existing claim:

- **Preserve** valid rationale, assumptions, deliberate decisions, constraints, issue links, operational instructions, and reviewer context.
- **Rewrite** claims whose capability, implementation, scope, migration behavior, risk, compatibility, rollout, configuration, or verification no longer matches the complete current diff.
- **Remove** superseded plans, abandoned alternatives, resolved TODOs, commit-by-commit diaries, volatile line references, and details that no longer help review the final design.
- **Qualify** knowledge that remains useful but cannot be reverified, for example: “Previously reported in this PR; not re-verified for the current head.”

Do not erase a human-authored “why” merely because the code cannot prove intent. Preserve it when it remains consistent with the implementation. Do not preserve a factual “what” when the branch disproves it.

If the local `HEAD` differs from the PR's remote head, report that fact. Draft against the requested current branch state, but do not imply unpushed changes are already present on GitHub.

## Freshness marker

End each generated body with exactly one hidden marker:

```markdown
<!-- pr-description: head=<full-head-sha> merge-base=<full-merge-base-sha> -->
```

Use full 40-character commit hashes. Place issue-closing references before the marker.

On refresh, parse the prior marker and compare both stored values with the current comparison:

| Comparison | Report |
|---|---|
| Both values match | Description marker is current |
| `head` differs | Branch changed since the description was generated |
| `merge-base` differs | Base relationship changed since the description was generated |
| Both differ | Branch and base relationship changed |
| Marker absent or malformed | Freshness unknown (legacy or invalid marker) |

The marker proves only which comparison range generated the body. It does not prove correctness, successful verification, or that the local branch was pushed.

## Narrative standard

Use flexible, reviewer-centered sections. Choose headings that fit the change; do not select a rigid template from the commit type. Most descriptions need no more than four main sections. Add another only when combining it would obscure consequential information.

Prefer this section palette:

- **Summary**, **Problem and outcome**, or **Why**: Explain the problem and desired result early.
- **What changes**: State capabilities and scope in reviewer language, not as a file inventory.
- **How it works** or **Operating model**: Explain the final data flow, ownership, lifecycle, boundaries, or failure handling.
- **Decisions and constraints**: Record supported assumptions, tradeoffs, rejected alternatives, or non-obvious design choices that matter to review or maintenance.
- **Unchanged behavior**: Call out meaningful non-goals and intentionally preserved behavior. Omit trivial “no change” statements.
- **Review focus and operational risk**: Direct attention to consequential code paths and concrete risks.
- **Breaking changes**: Explicitly identify removed or incompatible behavior, APIs, schemas, data, or operational contracts.
- **Migration and rollout**: State ordering, flags, configuration, backfills, compatibility windows, monitoring, rollback, and data-loss exposure when applicable.
- **Verification**: Separate completed checks from checks still required.

Keep the opening concise, but give complex changes enough explanation to be reviewed safely. Prefer stable concepts, symbols, and subsystem names over volatile file counts, line counts, or line-number references. Use a table only when it makes stable structured information easier to compare; never add a table by default.

Do not fabricate assumptions, decisions, alternatives, user impact, performance results, or operational behavior. If the evidence does not establish “why,” describe the observable design without inventing motivation.

## Editorial compression

Orient the reviewer; do not document the entire implementation.

Aim for roughly 2,500–4,000 visible characters for most descriptions. This is a target, not a minimum or hard cap: a small PR should be shorter, while a destructive migration or broad compatibility change may need more. Exceed the range only when removing more would hide information that changes how the PR should be reviewed, deployed, or reversed.

Breaking changes and migrations are never optional compression casualties. When either applies, label it explicitly with `## Breaking changes`, `## Migration`, or a combined `## Breaking changes and migration` section. Keep the label even when it requires another section or modestly exceeds the normal length target; do not hide the information inside a generic risk bullet.

Before presenting the body, run a compression pass:

1. State the problem and intended outcome once, near the top.
2. Collapse overlapping headings; prefer no more than four main sections, except when an explicit breaking-change or migration section is needed.
3. Keep only the two to four highest-value reviewer focus points.
4. Include verification results and remaining checks that materially affect confidence or action. Omit low-signal green checks and speculative nice-to-haves.
5. Link to architecture documents, issues, and runbooks that the pull request's readers can open instead of repeating their detail.
6. Remove file inventories, code-comment-level mechanics, repeated caveats, exhaustive risk-category recitals, and commit chronology.

On refresh, aim to reduce a diary-like or repetitive body by roughly 25–40% while preserving every unique, still-valid rationale, constraint, issue link, and operational warning. Do not shorten for its own sake when the existing body is already concise or when the reduction would erase consequential context.

## Risk and reviewer focus

Do not calculate a synthetic risk score. Do not include a file/line-count risk table. Evaluate each dimension below, but treat it as an analysis checklist rather than an output checklist. Publish only the concrete exposure that is material to this PR:

- **Blast radius**: Which users, tenants, workflows, services, jobs, or data paths can be affected?
- **Failure modes**: What can fail, become inconsistent, degrade, or remain partially applied?
- **Reversibility**: Can the change be reverted, disabled, or rolled back? What state survives a rollback?
- **Migrations and data loss**: Are schema/data changes additive, destructive, backfilled, order-dependent, or irreversible?
- **Security and trust boundaries**: Do authentication, authorization, secrets, untrusted input, tenancy, network boundaries, or privileged actions change?
- **Compatibility**: Do APIs, schemas, events, stored state, clients, integrations, or deployment versions need to coexist?
- **Rollout and configuration**: Are flags, environment variables, sequencing, monitoring, or operator actions required?
- **Reviewer focus**: Which invariants, edge cases, or implementation decisions deserve the closest attention?

Address material “none” cases when the absence itself helps reviewers—for example, “No schema migration; existing stored records remain readable.” Avoid boilerplate lists of every category. Never derive risk from raw change size alone.

## Verification

Use two explicit groups when both apply. List the strongest relevant evidence, not every green status check:

```markdown
## Verification

Completed:
- `pnpm test --filter auth` — passed locally at `<sha>`
- `typecheck` — passed in CI for `<sha>`

Still required:
- Exercise the rollback path in staging
- Confirm mixed-version API compatibility during deploy
```

A completed claim requires evidence such as:

- A command run in the current session with its result
- A CI/check result whose conclusion and tested commit SHA are known
- A durable test report or log tied to the described revision

Do not claim that tests passed merely because test files exist, a commit says “tested,” an unchecked checklist names a command, or an older PR description says it was verified. Tests added or changed are implementation evidence, not execution evidence. If a check passed on an older SHA, identify that SHA and treat current-head coverage as outstanding when subsequent changes could affect it.

Use “Not run” or “Still required” plainly. Never pre-check tasks that have not completed. Preserve useful previously reported manual verification only with clear attribution and revision limits when current evidence is unavailable. Keep outstanding checks that require reviewer or author action; omit generic suggestions that do not materially affect confidence.

## Titles and issue links

The project's title format comes first. Without one, use `type(scope): description` and follow the `commit-standards` skill when available. Keep an existing title when it remains accurate and fits that format; otherwise propose a replacement that describes the final scope.

Preserve valid issue references and their semantics, including `Closes`, `Fixes`, or non-closing links. Change or remove them only when current evidence shows they are stale or the user directs it. Put issue references near the end, immediately before the freshness marker.

## Output and confirmation

Before any GitHub mutation, show:

1. Mode: draft or refresh, including the PR number and state in refresh mode
2. Base branch and `<merge-base>..HEAD` full hashes
3. Freshness result in refresh mode, including local/remote head divergence when present
4. Proposed title
5. Complete proposed body, including the new marker
6. A concise note about materially preserved or rewritten human context in refresh mode

Ask for explicit confirmation of the exact title and body. Creating a PR, editing its title, or replacing its body requires confirmation. If the user asks for changes, revise the proposal and confirm again.

## Examples

These examples demonstrate shape, not mandatory headings.

### Substantial change

**Title:** `feat(exports): stream filtered dashboard data`

```markdown
## Problem and outcome

Large dashboard exports currently buffer the full result and can exhaust request memory. This change streams the filtered result so exports can complete without holding the entire CSV in memory.

## Operating model and boundaries

The client submits the same filter state used by the dashboard view. The export route authorizes access before opening the stream, fetches rows in bounded pages, serializes each page, and closes the response after the final cursor. A client disconnect cancels subsequent page fetches.

- Reuses the dashboard query builder so on-screen and exported filters cannot drift.
- Keeps CSV as the only export format; workbook formatting is outside this change.
- Keeps the existing authorization boundary at the route. Streaming begins only after access is established.

## Review focus and operational risk

- Blast radius is limited to dashboard export requests; interactive dashboard queries are unchanged.
- Review cursor termination, CSV escaping across chunk boundaries, and cancellation cleanup.
- No schema migration or new configuration is required.
- Reverting restores buffered export behavior; no persisted state needs rollback.

## Verification

Completed:
- `pnpm test --filter export` — passed locally at `0123456789abcdef0123456789abcdef01234567`

Still required:
- Exercise a production-sized export in staging and observe memory use.

Closes #123

<!-- pr-description: head=0123456789abcdef0123456789abcdef01234567 merge-base=89abcdef0123456789abcdef0123456789abcdef -->
```

### Small refresh with incomplete verification

Suppose the existing body described a new required environment variable, but the final diff now supplies a default; it also contained a useful explanation of why retries remain bounded. Preserve the retry rationale, rewrite the configuration claim, and do not carry forward an unsupported “all tests pass.”

**Title:** `fix(sync): bound retries after transient failures`

```markdown
## Summary

Stops failed sync jobs after the configured retry limit while preserving retry behavior for transient upstream errors.

## How it works

Retry count remains attached to the persisted job so worker restarts cannot reset the limit. Backoff stays bounded to avoid leaving tenant syncs stalled for an unbounded period.

## Review focus and operational risk

- Existing deployments need no new environment variable; the retry limit has a repository default and remains configurable.
- A rollback can resume the previous retry behavior. Persisted retry counts remain compatible.
- Review classification of retryable upstream errors and the terminal-failure transition.

## Verification

Completed:
- `sync-worker` CI check — passed for `fedcba9876543210fedcba9876543210fedcba98`

Still required:
- Current local head has not been pushed, so CI has not verified the final revision.

<!-- pr-description: head=00112233445566778899aabbccddeeff00112233 merge-base=ffeeddccbbaa99887766554433221100ffeeddcc -->
```
