---
name: flow-test-build
description: Test whether working software does what was asked, by running each acceptance criterion against it and recording what happened. Works on a pull request, a branch or a finished feature, with criteria from a plan, an issue or the request. Use when asked to test, verify or accept a change, or to check a build against its plan. Not for reading the code for bugs, which is a code review.
compatibility: Needs to be able to run the project, or reach a test environment.
argument-hint: "[pull request, branch, plan folder or feature]"
---

# /flow-test-build

Find out whether it works by using it. A review reads the code. This runs it.

```
list the criteria → plan each check → run → judge → report
```

## Usage

```
/flow-test-build 123                      # a pull request, against its issue and plan
/flow-test-build docs/plans/order-export  # everything built so far, against the whole plan
/flow-test-build the new export button    # against what you asked for
```

## Ground rules

- **Only something you saw counts as a pass.** Reading code, a test's name or the author's word doesn't.
- **Don't test your own work.** If you wrote the change, hand this to an agent that didn't, with the
  criteria and the commit but not your reasoning. If you can't, say that the check wasn't independent.
- **Never fix what you find.** Report it.
- **Stay away from production.** Use a separate worktree, test data and a test environment. Read an
  outside contributor's changes before running them, and run them without access to secrets.

## Workflow

### 1. List what must be true

Take the criteria from the plan on the default branch, not from the change being tested, which could
have edited them. Without a plan, use the issue, then the request. Keep the IDs (`AC1`), and number
them yourself if there are none.

For one pull request, test the criteria it says it covers, and list the others as not covered here.
If nobody wrote down what done means, write it yourself, and mark it as your reading in the report.

### 2. Plan each check before running any

For each criterion, write what you will do, what you must see for a pass, and what would be a fail.

- Go in the way a person or caller does: the screen, the API, the command, the scheduled job.
- Look at where the result ends up, such as the stored row, the file or the email, not only the reply.
- Match the stated number. "Under 300 ms" needs a measurement at realistic size.
- Add what the criterion implies: the same action twice, no permission, empty input, a failure
  halfway. Check that what worked before next to it still works.

### 3. Run them

Record the commit, the environment, what you ran and what came back. Where you can, confirm that the
check can fail: run it on the version before the change, or with the input that should be refused.

If you can't run something, note why and what would make it possible, then go on with the rest.

### 4. Judge

| Result | When |
|---|---|
| **Pass** | You saw what the criterion requires, at this commit |
| **Fail** | You saw something else |
| **Not checked** | It couldn't be run, or only part of it could |

For each fail, say which it is: **the code is wrong**, **the plan is silent**, or **the plan is
wrong**, meaning that the software does what the plan says and the result still misses the goal. The
last one goes to the person.

### 5. Report

```markdown
# Checked: <what> at `<short sha>`

**<n> of <m> criteria pass.** <What matters most, in one sentence.>

| Criterion | Result | What happened |
|---|---|---|
| AC1: <what must be true> | Pass | <what was done and seen> |

## Problems
**<What goes wrong, for whom>** · <criterion> · <code wrong | plan silent | plan wrong>
<Steps to see it, what was expected, what happened.>

## Not checked
<What, why, and what would make it possible.>
```

If the plan has an `IMPLEMENTATION.md` with a *Checks* table, add the results there with the
commit, and say that you did. An older result for the same criterion is replaced. Post to the pull
request only when asked.

A result belongs to one commit. After a fix, run the failed checks again, and any whose path the
fix touched.

## What this skill does not do

- Review code quality or architecture
- Fix, approve or merge
