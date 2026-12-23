---
name: scan-module
description: Scan a module for performance, security, and code quality issues using detected stack and available skills. Use when reviewing a module for optimization opportunities or best-practice violations.
compatibility: Requires shell/file access to the target repo and any referenced skills directories.
argument-hint: "<module-path>"
---

# /scan-module

Scan a module for performance, security, and code quality issues.

## Usage

```
/scan-module src/auth
/scan-module lib/billing
/scan-module packages/api
```

## Workflow

### 1. Validate the module path

Confirm the path exists. If it doesn't, suggest the closest match from the project's source directories.

### 2. Discover standards, skills and checklists

First read the standards that apply to this module: `AGENTS.md` and `CLAUDE.md` in the module's folder and every folder above it, `CONTRIBUTING.md`, and the repository and organization docs they point to. If they point nowhere, look in `docs/`, `architecture/` and `adr/`. These outrank every checklist below. The rule closest to the code wins, unless an organization rule is marked mandatory: a repository can't relax that one. Name the ones you used in the report. Then:

1. Scan for available skills:
   - `.agents/skills/` (project-level)
   - `~/.agents/skills/` (global)
   - your agent's own skills directories, such as `.claude/skills/` and `~/.claude/skills/`

2. Analyze the code in the module to detect the stack — languages, frameworks, libraries (e.g., React, Next.js, Django, PostgreSQL, Go).

3. Match the detected stack against available skills. **Always read the matching skill files fresh — don't assume you know the rules.** Extract specific patterns and checks from the skill content.

4. Always load `./references/general.md` — baseline security and code quality checks that apply regardless of stack.

5. If no installed skills match the detected stack, fall back to general industry best practices for the detected languages.

### 3. Read all module files

Read every file in the module directory and subdirectories.

### 4. Review against checklists

For each file, check optimization opportunities using the loaded checklists and any rules extracted from skills. Categorize findings as:

- 🚀 **PERFORMANCE** — Speed, efficiency, bundle size, query optimization
- 🔒 **SECURITY** — Security hardening, access control, auth, data protection
- ✨ **QUALITY** — Code quality, maintainability, testing
- 💡 **SUGGESTION** — Nice-to-have improvements

### 5. Generate report

```markdown
# Scan Report: `<module-path>`

**Scanned**: <date>
**Files**: <count>
**Stack detected**: <frameworks/libraries found>
**Standards applied**: <project and organization documents used>
**Skills applied**: <list of skills used>

## Summary

| Category | Count |
|----------|-------|
| 🚀 Performance | X |
| 🔒 Security | X |
| ✨ Quality | X |
| 💡 Suggestions | X |

**Assessment**: [1-2 sentence summary]

## Findings

### 🚀 Performance

#### [P1] <Issue title>
- **File**: `path/to/file.ts:L42-L58`
- **Rule**: <standard, skill or checklist rule that flagged this>
- **Issue**: <specific problem with code example>
- **Impact**: <quantify if possible: "3x slower", "500ms → 50ms", etc.>
- **Estimated gain**: <if quantifiable>
- **Fix**:
  ```typescript
  // Current
  <actual code>

  // Proposed
  <optimized code>
  ```

### 🔒 Security

#### [S1] <Issue title>
- **File**: `path/to/file.ts:L100`
- **Rule**: <rule source>
- **Issue**: <security concern>
- **Risk**: <what could happen>
- **Fix**:
  ```typescript
  <secure implementation>
  ```

### ✨ Quality

#### [Q1] <Issue title>
- **Files**: `file1.ts`, `file2.ts`
- **Rule**: <rule source>
- **Issue**: <concern>
- **Improvement**: <how to improve>

### 💡 Suggestions

#### [SG1] <Issue title>
- **File**: `path/to/file.ts`
- **Suggestion**: <improvement>
- **Benefit**: <why this helps>

## Good Practices Found

- ✅ <thing the module does well>
- ✅ <another good practice>

## Recommendations

1. **Immediate** (Performance/Security): <prioritized list>
2. **Short-term** (Quality): <next steps>
3. **Long-term** (Suggestions): <nice-to-haves>

## Statistics

<!-- Categories depend on what was detected in the module. Examples: -->
| Category | Count |
|----------|-------|
| <detected category 1> | X |
| <detected category 2> | X |
| ... | ... |
```

### 6. Next steps

After generating the report, ask:

1. Save report to `docs/reviews/<module-name>-scan.md`, or wherever the project keeps reviews?
2. Address findings iteratively (one by one with confirmation)?
3. Create GitHub issues for high-impact findings? (Leave out the name, link and wording of any standard that the issue's readers can't open.)
4. Generate an optimization plan with estimated impact?

### 7. Iterative fix workflow (if user chooses option 2)

For each finding, prioritized by impact:

1. **Present**: Show the finding, file, current code
2. **Propose**: Show the fix with explanation (include trade-offs and how to verify)
3. **Confirm**: Ask — apply, modify, skip, benchmark, or pause
4. **If applied**: Run linter/typecheck to verify no errors introduced
5. **Track progress**: Show running count after each action:
   ```
   Progress: 4/12 addressed (33%) — 2 applied, 1 skipped, 1 modified
   ```

If paused, offer to save progress beside the report, as `<module-name>-scan-progress.md`.
