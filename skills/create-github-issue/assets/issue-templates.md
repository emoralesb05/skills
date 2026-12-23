# Issue Templates

Select the template based on issue type.

## Features (`[Feat]`)

```markdown
## Summary

[1-2 paragraphs max: What is being proposed and why]

## Motivation / Problem

[Why is this needed? What pain point does it solve?]

## Proposed Solution

[High-level approach]

### Implementation

[Detailed technical approach with code examples]

```typescript
// Example code snippets with real function names
```

## Files to Modify

- `path/to/file.ts` - Description of changes
- `path/to/another.ts` - Description of changes

## Edge Cases

| Scenario | Handling |
|----------|----------|
| Edge case 1 | How to handle |
| Edge case 2 | How to handle |

## Related

- #123 - Related issue
```

## Features with multiple approaches

```markdown
## Summary

[What is being proposed]

## Problem / Motivation

[Why is this needed?]

## Proposed Approaches

### Option A: [Approach Name] (Recommended)

[Description]

**Pros:**
- Benefit 1
- Benefit 2

**Cons:**
- Limitation 1

### Option B: [Alternative]

[Description]

| Pros | Cons |
|------|------|
| Benefit 1 | Limitation 1 |
| Benefit 2 | Limitation 2 |

## Recommendation

[Which option and why — be specific]

## Files to Modify

- Files list

## Related

- Related issues
```

## Refactors / Improvements (`[Refactor]`, `[Improvement]`)

```markdown
## Summary

[What is being improved and why]

## Current State / Problem

[What's the issue with current implementation?]

**Current pattern:**
```typescript
// Show actual existing code
```

**Problems:**
- Issue 1
- Issue 2

## Proposed Solution

[New approach]

```typescript
// Show proposed code
```

**Benefits:**
- Benefit 1
- Benefit 2

## Implementation Tasks

- [ ] Task 1
- [ ] Task 2

## Files to Modify

- `path/file.ts` - Changes needed

## Related

- #123 - Related issue
```

## Performance (`[Perf]`)

```markdown
## Problem

[What's slow/expensive and why]

## Solution

[How to optimize]

## Expected Impact

[Quantify: "~15% fewer tokens", "50-70% faster", etc.]

## Implementation Tasks

- [ ] Task 1
- [ ] Task 2

## Files to Modify

- File list

## Design Decisions

[Key tradeoffs and why — optional but recommended for non-obvious choices]

## Reference

[Link to analysis doc if exists]
```

## Bug Reports (`[Bug]`)

```markdown
## Summary

[Brief description of the bug]

## Problem

[What's broken and impact — include error messages, screenshots, or logs]

## Steps to Reproduce

1. Step 1
2. Step 2
3. Observe: [what happens]

## Expected Behavior

[What should happen instead]

## Solution

[How to fix with code example — optional if diagnosis is unclear]

## Files to Modify

- File list

## Test Plan

- [ ] Verification step 1
- [ ] Verification step 2
```

### Lightweight Bug (quick reports)

For obvious bugs with clear reproduction, a lightweight format is fine:

```markdown
[1-2 paragraphs describing what's broken, with error message or screenshot]
```

### Lightweight Chore (small maintenance tasks)

For quick chores with an obvious fix — e.g., a dependency bump with a known error:

```markdown
[1-2 paragraphs describing what needs to change, with error log or reference link]
```

## Chores (`[Chore]`) — Standard

```markdown
## Summary

[What maintenance task and why now]

## Why

[What breaks, degrades, or blocks if this isn't done]

## Changes

[Description of what needs to happen — breaking changes, migration steps, compatibility notes]

## Implementation Tasks

- [ ] Task 1
- [ ] Task 2

## Risk Assessment

| Area | Risk | Notes |
|------|------|-------|
| Area 1 | Low/Medium/High | Details |
```

## Migrations (`[Migration]`)

```markdown
## Summary

[What is being migrated and why]

## Problem

[Why the current state is insufficient]

## Solution

[Migration approach]

## Implementation

- [ ] Migration step 1
- [ ] Migration step 2

## Rollback

[How to reverse if something goes wrong]

## Test Plan

- [ ] Verification step 1
- [ ] Verification step 2
```

## Explorations / RFCs (`[Exploration]`)

```markdown
## Objective

[What decision needs to be made]

## Research Findings

[What was discovered — pros, cons, risks]

## Decisions

- Decision 1
- Decision 2

## Dependencies

[What this blocks or is blocked by — advisory/non-blocking is fine]

## Implementation Tasks

- [ ] Produce go/no-go matrix
- [ ] Define requirements
- [ ] Compare against alternatives

## Acceptance Criteria

- [ ] Decision-ready RFC approved or rejected with evidence
```

## Epic / Phased Issues

For multi-issue initiatives, use this structure for the **parent epic**:

```markdown
## Overview

[What the initiative is and why]

## High-Level Architecture

[Diagrams, flow charts, or description of the system]

## Milestone Plan

### Phase 1: [Name] (Weeks N–M)
> [One-line goal]

- [ ] **1.1 — [Task name]**
  [Description]

- [ ] **1.2 — [Task name]**
  [Description]

### Phase 2: [Name] (Weeks N–M)
> [One-line goal]

- [ ] **2.1 — [Task name]**
  [Description]

## Related

- #123 - Related issue
```

For **individual phase issues** within an epic:

```markdown
Parent: #[epic-number]

# [Phase name]

**Part of:** [Epic title]
**Dependencies:** Depends on #[previous-phase]
**Blocks:** #[next-phase] (or None)

## Summary

[What this phase delivers]

## Changes

[Detailed implementation with code examples]

## Implementation Tasks

- [ ] Task 1
- [ ] Task 2
```
