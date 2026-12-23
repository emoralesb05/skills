# What to report

The bar for a finding: what blocks a merge, what is worth a sentence, and what to leave out.

These are defaults. Where the project's or organization's standards set their own severities,
blocking rules or exclusions, use those. No standard turns off verification, or the reporting of
exposed data, leaked secrets or data loss.

## How to judge

1. **By the harm, not the label.** Ask who is hurt, how often, how badly, and whether a revert
   undoes it. A "rare race" that charges a customer twice is data harm. "Duplication" of a
   permission rule is an access problem.
2. **Strict on what is hard to change later.** Public contracts, stored data, migrations and
   the permission model get full attention now. Names and file layout can wait.
3. **The first of a kind is a pattern.** The first endpoint or background job of its type will
   be copied. Judge it as if it already had been.
4. **A stated rule isn't enforcement.** When a doc, comment or test name says something can't
   happen, find the code that fails when it does.
5. **Whatever you report gets built.** Each point adds code and another round of review.
6. **The fix must cost less than the problem.** Don't ask for a retry, flag, cache or new layer
   to cover a rare, harmless case. Removing code is a valid outcome.

## Important: blocks the merge

The merged change would do one of these on a path someone can reach:

- **Access**: show or change data that belongs to someone else, or skip an authentication or
  permission check. This includes a failed lookup that is read as "no restriction".
- **Secrets**: put a credential in a log, an error, a URL or an unprotected store.
- **Data**: lose, corrupt, duplicate or half-write data, or ship a migration that can't be
  safely run or re-run.
- **False success**: report a failure or missing data as success, empty or zero.
- **Contracts**: break existing clients, or publish a shape that can't be corrected later
  without breaking them.
- **The main flow**: what the pull request is for doesn't work on the normal path.
- **Load**: work or cost that grows with users or data and has no limit.
- **Project and organization rules**: break something their standards state as an absolute
  (*must*, *never*) on lines this change adds. Cite the document and section.
- **Untested boundary**: a new permission check or data filter with no test that fails when the
  check is removed.
- **Broken checks**: a test or CI job the change breaks, makes flaky, or stops from running.
- **Docs that agents and people build from**: made wrong in a way the next change would copy.

| Severity | Use when |
|---|---|
| **Critical** | Exposure, data loss or an outage, likely or easy to trigger |
| **High** | Serious harm on a real path, or a broken main flow |
| **Medium** | Real but limited harm, or serious harm that takes unusual conditions |

Say how likely it is: **common**, **occasional** or **an edge case**, and whether you tested
that, counted it or read it from the code. Rate anything an attacker can trigger on purpose by
who can reach it, not by how often it would happen by accident.

## Nits: never block

Other things worth one sentence. At most **five**, chosen for what matters most, and the author
is free to ignore them. No Nits in a re-review.

## Leave out

Unless one of the rules above finds real harm behind them:

- anything a linter, formatter or type checker already reports in CI
- generated files and lockfiles
- tests that would be nice to have, beyond the boundaries above
- edge cases that expose nothing, lose nothing and write nothing wrong
- moving or restructuring code that works
- naming, wording and style that no project rule covers
- features or callers that don't exist yet
- problems that were there before and that this change doesn't touch. If one is serious,
  mention it in a line and offer to file an issue
