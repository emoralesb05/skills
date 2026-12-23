---
name: create-github-issue
description: Create a GitHub issue from conversation context — extracts the problem, selects a template, formats the title and labels, and creates it via gh CLI. Use when a bug, feature, or improvement is discussed and needs to be tracked.
compatibility: Requires authenticated gh CLI access to the target GitHub repo.
---

# /create-github-issue

Create a GitHub issue based on the current conversation context.

## Workflow

### 1. Analyze conversation context

Extract from the current conversation:
- **Problem/need discussed** — what issue or feature was talked about
- **Domain/area** — which part of the codebase
- **Technical details** — implementation notes, file paths, code examples
- **Related context** — connected issues, dependencies, references

### 2. Determine issue type

**The project's own format wins.** Look for issue templates in `.github/ISSUE_TEMPLATE/` or the organization's `.github` repository, and for issue rules in `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md` or the organization docs they point to. If there are any, use their types, titles, fields and labels in the steps below. Otherwise use these defaults.

If a rule comes from a document that fewer people can read than the issue, don't name, link or quote it there. Tell the user which one it was instead.

| Type | Use when |
|------|----------|
| `[Feat]` | New feature or capability |
| `[Bug]` | Bug report or fix |
| `[Refactor]` | Code restructuring without behavior change |
| `[Improvement]` | Enhancement to existing feature |
| `[Perf]` | Performance optimization |
| `[Chore]` | Maintenance, dependency upgrades, cleanup |
| `[Migration]` | Database migrations, data backfills |
| `[Exploration]` | RFC, architecture investigation, go/no-go decisions |
| `[Tooling]` | Development tooling and workflow |
| `[CICD]` | CI/CD pipeline and deployment |

### 3. Determine issue weight

Not every issue needs deep structure. Match the weight to the complexity:

| Weight | When to use | Structure |
|--------|-------------|-----------|
| **Lightweight** | Quick bug reports, small chores, obvious fixes, dependency bumps with known errors | 1-2 paragraphs, optional screenshot/error log, no formal sections |
| **Standard** | Most features, refactors, improvements | Full template from `./assets/issue-templates.md` |
| **Epic / Phased** | Multi-issue initiatives with dependencies | Phase breakdown with parent references (see below) |

### 4. Generate issue content

Read `./assets/issue-templates.md` and select the template based on issue type and weight.

For **Epic / Phased** weight, ask the user what they need:
- **"I want to plan a multi-phase initiative"** → Use the **Epic parent** template. This creates a single overview issue with a milestone plan. Individual phase issues can be created afterward.
- **"This is part of an existing initiative"** → Use the **Phase child** template. Ask for the parent issue number, then create the phase issue with `Parent:`, `Dependencies:`, and `Blocks:` references.
- **"I want to create the full set"** → Create the epic parent first, then create each phase issue in sequence, cross-referencing the parent and prior phases.

### 5. Format title

Format: `[Type] Domain: Brief description`

Examples:
- `[Feat] Editor: Add undo for bulk edits`
- `[Bug] Checkout: Payment form fails to load in production`
- `[Refactor] Actions: Extract shared auth + validation wrapper`
- `[Improvement] Logging: Add request IDs to every entry`
- `[Chore] Deps: Upgrade to the current Node.js LTS`
- `[Migration] Orders: Backfill currency on existing rows`
- `[Exploration] Search: RFC — dedicated index vs database full-text search`
- `[Perf] Reports: Stream large exports instead of buffering`

For phased issues, include the phase number:
- `[Feat] Notifications: Phase 1 — Event model and delivery API`
- `[Feat] Notifications: Phase 2 — User preferences`

### 6. Determine labels

Check which labels the repository has with `gh label list`, and only use those. Common mappings:

| Label | Use when |
|-------|----------|
| `enhancement` | New features, improvements, refactors |
| `performance` | Performance optimizations |
| `tech debt` | Technical debt items, migrations, cleanup |
| `bug` | Bug reports and fixes |

Multiple labels are valid (e.g., `enhancement,performance`). No label is also valid — many issues don't need them.

### 7. Handle parent issues and dependencies

If the issue is part of a larger initiative:
- **Reference the parent issue** at the top of the body: `Parent: #123`
- **State dependencies explicitly:** `Dependencies: Depends on #456` and `Blocks: #789`
- **For phased work**, create issues in order and cross-reference:
  - Each phase issue links to the parent epic
  - Later phases note which earlier phases they depend on

### 8. Present draft to user

Show the title, labels, and full issue body. **Wait for confirmation or adjustments before creating.** The user may want to tweak wording, add context, or change the type.

### 9. Create via gh CLI

```bash
cat > /tmp/gh-issue-body.md << 'EOF'
[Generated issue body]
EOF

gh issue create \
  --title "[Type] Domain: Brief description" \
  --body-file /tmp/gh-issue-body.md \
  --label "enhancement"  # or --label "bug", --label "performance", etc.

rm /tmp/gh-issue-body.md
```

### 10. Confirm with user

After creating, provide the issue URL, number, and brief confirmation.

## Writing guidelines

- **Summary is ultra-concise** — 1-2 paragraphs max
- **Always explain the "why"** — Problem/Motivation is required for standard and epic weight; for lightweight, the "why" should be clear from the description itself
- **Use tables** for pros/cons, edge cases, comparisons
- **Show code** — examples in the project's language with real function signatures
- **Specific file paths** — full paths with descriptions of changes needed
- **Quantify impact** when applicable — "~15% fewer tokens", "50-70% reduction"
- **Show before/after** for refactors — current vs proposed code
- **Link related issues** — use `#123` syntax
- **Checkboxes for tasks** — actionable implementation steps

## What this skill does NOT do

- Assign the issue to anyone
- Add the issue to a project board
- Create branches or PRs from the issue
- Auto-label without user confirmation
