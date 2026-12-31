# Issue templates for planned work

Use these when the project has no issue template of its own. Delete any section the work doesn't need.

## Parent issue

Title: `[Type] Domain: <initiative>`

```markdown
## Overview

[What the initiative is and why, with a link to the plan]

## High-level architecture

[A diagram or short description of the system. Link to the plan for the rest]

## Milestones

### Phase 1: [Name]
> [One-line goal]

- [ ] **1.1: [Piece]** #<issue>
  [What works once it is merged] · covers AC1

- [ ] **1.2: [Piece]** #<issue>
  [What works once it is merged] · covers AC2

### Phase 2: [Name]
> [One-line goal]

- [ ] **2.1: [Piece]** #<issue>
  [What works once it is merged] · covers AC3

## Related

- #123: [related issue]
```

Group pieces into phases only when there are enough of them for a reader to need it. Add dates to a
phase only when the person asked for them.

## One piece

Title: `[Type] Domain: Phase 1.1, <what works once it is merged>`. Leave the phase out if there are none.

```markdown
Parent: #<parent>

**Depends on:** #<piece it needs> (or none)
**Blocks:** #<piece that needs it> (or none)

## Summary

[What this piece delivers and why]

## Covers

- AC1: [the criterion in words]

## Changes

[The approach, with file paths, and code where it helps]

## Tasks

- [ ] Task 1
- [ ] Task 2

## Out of scope

[What a later piece does]
```
