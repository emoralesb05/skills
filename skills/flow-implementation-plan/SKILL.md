---
name: flow-implementation-plan
description: Split approved work into pieces that can each be built, reviewed and merged on their own, ordered by what depends on what, with every acceptance criterion covered. Writes an implementation plan, and the GitHub issues when asked, including an epic with its phases. Use when asked to plan an implementation, even a small one, or when an architecture, brief or feature is settled and the question is how to build it, in what order, or as which pull requests. Not for deciding what to build or choosing the design.
compatibility: Creating issues needs an authenticated gh CLI.
argument-hint: "[plan folder, issue or feature] [issues | epic | phase of #n]"
---

# /flow-implementation-plan

Turn a settled design into an order of work. The architecture says what the system is. This says
how it gets there, and it can change at any time without reopening the design.

```
read → split → order → check coverage → write → (issues)
```

## Usage

```
/flow-implementation-plan docs/plans/order-export
/flow-implementation-plan docs/plans/order-export issues   # also create the issues
/flow-implementation-plan                                  # the feature we just discussed
/flow-implementation-plan epic                             # only the parent issue, from this conversation
/flow-implementation-plan phase of #123                    # add one piece to an existing parent issue
```

`epic` and `phase` go straight to step 6, using what was discussed. They don't need a plan document.

## Ground rules

- **The design is an input.** Don't change it here. If the split shows that it can't work, stop and
  report what is wrong and what it affects. The `flow-feedback` skill handles that if it is installed.
- **Every piece leaves the product working.** Someone could merge it and stop there.
- **No dates, sizes or owners** unless the person asks. Then add them here, as S, M or L for size.

## Workflow

### 1. Read what is settled

Look for a plan in the folder the project uses, commonly `docs/plans/<name>/`. Read its goals,
criteria (`AC1`, `AC2`), architecture and dependencies on the default branch, where the approved
version is. A plan that is only on a branch isn't approved, however finished it looks. Say so, name who
has to approve it, and ask whether to go on with a draft.

Without a plan, use the brief, issue or conversation. Write down what must be true when the work is
done and number it. If the design itself is still open, say which question has to be settled first.

Look for open pull requests and other plans that change the same parts. If one disagrees with this plan,
that is a decision for a person before the split, not a merge conflict to fix later.

Then read the code the work touches and the project's rules: `AGENTS.md`, `CLAUDE.md`,
`CONTRIBUTING.md` and what they point to, including how it ships and how it handles migrations.

**Small enough for one pull request?** Say so and skip the rest.

### 2. Split it

A piece is one pull request that a reviewer can understand on its own.

- Cut by outcome, not by layer: "refunds appear in the export", not "all the database work".
  Shared groundwork can be its own piece when several others need it.
- When several pieces share a shape, such as five importers, build one first, take the shared part from
  it, then do the rest. Starting them all at once means building them twice.
- Keep a refactor apart from the behavior it prepares for.
- For changed data or contracts, use separate pieces to add the new form, move everything to it,
  and remove the old one. Old and new have to work together in between.
- Give each piece the tests that prove its criteria. Testing isn't a later piece.

### 3. Order it

Take the order from what needs what, in the plan and in the code. Among pieces that could go next,
put the one most likely to prove the design wrong first. Mark the ones that can go in parallel, and
anything waiting on a person or an outside service.

Say how it reaches users: what stays hidden until when, what has to run in between, and how to
undo it. Check it against the project's own way of shipping:

- **What each merge changes.** Say which pieces change nothing for users yet and which do, and how
  many people or systems a mistake in each could reach.
- **Migrations and backfills.** The order they run in around each deploy, and what happens to data
  written in between.

### 4. Check both directions

- Every criterion is covered by at least one piece. One that needs several names them all.
- Every piece covers a criterion, or is needed by one that does. Otherwise drop it.

If the work moves data, changes a contract or can't easily be undone, have a separate agent look for a
point in the order where something breaks. Give it the plan and the split, not your reasoning.

### 5. Write it

Put it beside the plan as `IMPLEMENTATION.md`, or where the project keeps this. For work with no
plan folder, show it in the conversation and ask where it should live. Don't add any of it to the
architecture plan.

```md
# <Name>: implementation

> Builds [the plan](./README.md). This file can change without a new approval of the plan.

## Pieces
<With more than three pieces, a Mermaid flowchart of what needs what comes first.>

| # | Delivers | Criteria | Needs | Read first | Issue | State |
|---|---|---|---|---|---|---|
| 1 | <what works once it is merged> | AC1 | none | <the plan sections, decisions and standards this piece needs> | <#n> | To do |

## Reaching users
<What is hidden, what runs in between, and how to undo it.>

## Choices the plan left open
| Choice | Why | Piece |
|---|---|---|

## Checks
| Criterion | Result | Commit | Evidence |
|---|---|---|---|
```

*Read first* is what lets an agent build one piece without loading the whole plan, so name sections, not files.

In a family, each plan has its own `IMPLEMENTATION.md`. When a piece needs one from another plan, name both,
such as `collection #3`, and check that the other plan lists it.

The last two tables start empty. Building fills in the first and checking fills in the second.
States are To do, Blocked, In progress, In review and Merged. When a piece has an issue or a pull request,
that decides its state, and the table only mirrors it.

### 6. Create the issues, when asked

Show the list first, and create it once the person agrees, unless they already told you to. Use the
project's issue template, or [assets/issue-templates.md](assets/issue-templates.md) if it has none.
One issue per piece:

- what it delivers and why, with a link to the plan
- the criteria it covers, by ID and in words
- which issues it needs first
- what is out of scope

- **More than three pieces:** create a parent issue first, then each piece in order, with links both ways.
- **`epic`:** create only the parent issue, with the pieces listed as unlinked tasks. They can become
  issues later.
- **`phase of #n`:** read that parent and its pieces, create the new one with what it depends on and
  blocks, and add it to the parent's list.

Put the issue numbers in the table if there is one. If fewer people can read the plan than the
issues, don't link or quote it there, and tell the person.

### 7. Hand over

Report where the split is saved, or where you would save it, then the pieces in order, what can go
in parallel, and what is waiting on someone. The next step is building the first piece, with the `flow-build` skill if it is installed.

## What this skill does not do

- Choose or change the architecture
- Write code
