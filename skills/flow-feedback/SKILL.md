---
name: flow-feedback
description: Bring what was learned while building, reviewing or testing back to the approved brief, architecture plan or standard. Works out whether the code or the plan is wrong, changes the plan only when it is, and closes it once the work has shipped. Lists everything the change affects, proposes it with evidence, and waits for a person's approval before editing. Use when a test, a vendor or the code contradicts an approved decision, when someone asks to update the plan to match what was built, when a requirement changes, or when the work is finished. Not for fixing review comments on code.
argument-hint: "[plan folder] [what changed, or close]"
---

# /flow-feedback

Take what the work taught you back to the plan, without letting the plan drift. An approved plan is what the work is checked against, so
it changes only on purpose, with evidence, and with a person's yes.

```
is the plan really wrong? → what does it affect? → propose → approval → update → re-check
```

## Usage

```
/flow-feedback docs/plans/order-export the vendor rejects batches over 100
/flow-feedback docs/plans/order-export finance now needs refunds too
/flow-feedback docs/plans/order-export close
```

## Changing it

### 1. Check that the plan is what is wrong

| Case | What to do |
|---|---|
| **The code is wrong** | Leave the plan alone, say what to fix, and stop. Don't draft the plan change as an alternative |
| **The plan is silent** | If the choice is easy to undo and nobody will copy it, record it under *Choices the plan left open* in the implementation plan. Otherwise continue here |
| **The plan is wrong, or the goal changed** | Continue here |

Look at the evidence yourself: run the failing case or open the source. "The code already does it
differently" is not a reason to change a plan. Neither is that the other way is easier.

If the same decision is being changed for the second time, it was never settled. Say so, and
recommend researching it again instead of patching it.

### 2. List what it affects, before editing

Search for every ID and term involved, and list what you find:

- the standard or architecture doc, the brief, and the plan's goals, decisions, dependencies and evidence
- the other plans in its family, and any plan elsewhere that links to it. Change a shared decision where it is
  owned, never in a copy
- pieces and issues not started, and pull requests that are open
- merged work that no longer fits
- checks that no longer prove anything

### 3. Propose it

Show the person, in one message they can decide from without opening the plan. Say it in plain words, and put IDs
and file names after them. When the change moves parts around, show a small diagram before and after:

- what was found, with the evidence
- the change, as the words now and the words proposed
- what it affects, from step 2
- the options if there is more than one, what follows from each, and which you recommend

Then stop. The answer decides whether the plan changes. If they decline, the plan stands and the
work has to meet it.

### 4. Update from the top down

Once approved, edit in this order, so nothing is changed to fit something below it: standard, brief,
plan, implementation plan, issues.

- **Keep the history.** Mark the old decision as replaced, with the date and the reason. Don't delete it.
- **Never reuse an ID.** A criterion that now means something else is retired and gets a new ID.
- **Update every place on the list**, and say which you couldn't.
- Put it in its own change, separate from code, so that the approval is easy to see. The first
  change after it merges moves the plan's `Approved at:` to that commit, if it has one.

Then name what has to be checked again: only the criteria, issues and tests on the list. Merged work
that no longer fits gets a new issue.

## Closing it

When everything has shipped:

1. Look for a passing check for every criterion, at a commit that includes the last piece. List any
   that are missing or failed. The person decides whether to close with them open.
2. Fill in the plan's *Outcome*: the goals against what was measured, which decisions were reopened,
   and what nobody saw coming. Set the status to `🚢 Shipped`.
3. Find the decisions that will outlive this plan, such as a new pattern or boundary, and propose
   them for the project's architecture docs.
4. List what is left over, as issues to create or things to drop.

Show all of it as one change for the person to approve.

## What this skill does not do

- Edit an approved plan before the person says yes
- Change code
