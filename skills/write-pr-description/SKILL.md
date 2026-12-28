---
name: write-pr-description
description: Draft or refresh a reviewer-centered pull request title and description from the complete current branch diff. Use when creating a PR, preparing it for review, or reconciling an existing PR description with the branch's final implementation, risks, decisions, rollout, and verified checks.
---

# /write-pr-description

Treat the PR description as a maintained orientation map for human reviewers. Describe the final branch, not the sequence of commits or review activity that produced it.

Read [references/pr-standards.md](references/pr-standards.md) before drafting. It defines the evidence hierarchy, narrative standard, flexible section palette, risk coverage, freshness rules, and examples.

## Workflow

1. Establish the source branch and discover its PR.
   - Require a named current branch; stop if `HEAD` is detached.
   - Use `gh pr view` for the current branch when GitHub CLI access is available.
   - If a PR exists, automatically enter **refresh mode**, report its state, and use its actual base branch.
   - Otherwise enter **draft mode** and use the user-supplied target, or the repository's default branch when none is given.
   - If PR discovery fails for an operational reason such as authentication or network access, report that discovery is unavailable. Do not mistake that failure for proof that no PR exists.

2. Resolve the comparison range.
   - Prefer an up-to-date remote-tracking ref for the base. Fetch the specific base ref when permitted; otherwise disclose that the comparison uses locally available base state.
   - Record full hashes with `git rev-parse HEAD` and `git merge-base <base-ref> HEAD`.
   - Compare `<merge-base>..HEAD`, so every current branch change is included.

3. Find the project's format and rules.
   - Look for a pull request template (`.github/`, `docs/` or the root, then the organization's `.github` repository) and for title or description rules in `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md` or the organization docs they point to.
   - If a rule comes from a document that fewer people can read than the pull request, don't name, link or quote it there. Tell the user which one it was instead.
   - A template's headings, required fields and checklists come first. Apply this skill's evidence and writing rules inside them, and tick a box only when it is true.

4. Gather evidence.
   - Read the full diff, including renames, tests, migrations, configuration, dependency, generated, and documentation changes.
   - Inspect relevant surrounding code when the diff alone does not establish behavior or constraints.
   - In refresh mode, read the existing title and body before writing.
   - If the change builds a plan, name the criteria it covers (`AC1`) and any choices the plan left open. Say if it departs from the plan.
   - Use commit subjects and bodies only as historical clues. Resolve conflicts in favor of the current code and complete diff.
   - Gather check results only when their status and commit SHA can be established.

5. Reconcile or draft.
   - In draft mode, build the smallest description that orients a reviewer.
   - In refresh mode, preserve still-valid human-authored rationale, assumptions, consequential decisions, issue links, and operational knowledge. Rewrite or remove stale claims about capability, implementation, scope, migrations, risk, rollout, compatibility, and verification.
   - Replace review-diary chronology with the final problem, desired outcome, and operating model.
   - Include assumptions and alternatives only when supported by code, documentation, issues, commits, or the existing description. Never invent them.

6. Compress for reviewer attention.
   - Treat 2,500–4,000 visible characters and at most four main sections as the normal range, not a quota or hard cap. A template's required sections don't count against it.
   - Analyze every risk dimension, but publish only material findings. Keep the few review points and verification results that change a reviewer's decisions.
   - Remove repetition, implementation detail already obvious from the diff, and context better left behind a link. Preserve extra length only when compression would hide consequential migration, security, compatibility, or rollout information.
   - Keep breaking changes and migrations explicitly labeled when present. Do not bury them in general risk prose to satisfy the length or section target.

7. Assess freshness in refresh mode.
   - Parse the hidden marker described in the reference.
   - Compare its `head` and `merge-base` values with the full current hashes.
   - Report branch staleness, base staleness, both, or current. A legacy or malformed marker means **freshness unknown**.
   - End every proposed body with a marker containing the current full hashes.

8. Propose the result.
   - Write the title in the project's own format when step 3 or its recent merged pull requests show one, such as `[ABC-123] Title`. Otherwise use `type(scope): description`, with the `write-commit` skill when available.
   - Present the mode, base, full-diff range, freshness result, proposed title, and complete proposed body.
   - Separate completed verification from checks still required. Never claim a check ran without evidence tied to the described revision.

9. Wait for confirmation.
   - Drafting and refreshing produce proposals first.
   - Never create a PR or edit its title/body until the user explicitly confirms the exact proposal, unless they already told you to open or update it without asking.
   - After requested revisions, show the updated proposal and ask for confirmation again.
   - Do not push branches, assign reviewers, or merge PRs as part of this skill.

## Useful commands

Adapt these to the repository and available remotes:

```bash
git branch --show-current
gh pr view --json number,state,title,body,baseRefName,headRefName,headRefOid,url
gh repo view --json defaultBranchRef --jq .defaultBranchRef.name
git rev-parse HEAD
git merge-base <base-ref> HEAD
git diff --find-renames --name-status <merge-base>..HEAD
git diff --find-renames <merge-base>..HEAD
git log --no-merges --format='%H%n%s%n%b' <merge-base>..HEAD
gh pr checks <number>
```
