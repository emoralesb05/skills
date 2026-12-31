---
name: flow-status
description: Show where a piece of work stands, from idea to shipped, and what comes next. Reads the brief, plan, issues, pull requests and checks, so it works in a new conversation. `run` also does the next stages, until a person has to decide. Use when asked for the status of planned work, what's next, to continue or pick up work, or to take an idea all the way through.
argument-hint: "[plan folder, issue or idea] [run]"
---

# /flow-status

Work out where things stand and what comes next, from what is written down. Do the next stages only when
asked.

```
idea → brief → architecture → implementation plan → build → review and test → close
```

## Usage

```
/flow-status                                 # say where it stands and what is next
/flow-status docs/plans/order-export         # the same, for one plan
/flow-status docs/plans/order-export run     # do the next stages until a person has to decide
```

If several pieces of work are open and none was named, list what needs the person first, across all of them.
Then give one line for each, with plans of the same family together, and ask which to look at.

## Where it stands

Read the plan folder on the default branch and on open branches, the linked issues, and the open pull
requests with their reviews and checks. Trust those over a status somebody typed. Take the **first**
row that applies:

| What you find | Next | Skill |
|---|---|---|
| It isn't clear who it's for or what the goal is | Settle that | `flow-shape-idea` |
| A brief or a proposed plan change is waiting | **Ask the person to approve it** | |
| Something showed that the approved plan is wrong | Propose a change | `flow-feedback` |
| An open pull request has no review or test at its latest commit | Review and test it | `flow-review-pr`, then `flow-test` |
| An open pull request has problems the author can fix | Fix them | `flow-build` |
| An open pull request passed both | **Ask the person to merge it** | |
| The design has open questions or real risk, and no plan is ready | Research and design it, without splitting it into pull requests | `flow-research` |
| The plan is ready but not approved | **Ask the person to approve it** | |
| The plan is approved, and the work isn't split up | Split it | `flow-implementation-plan` |
| A piece is ready to build | Build it | `flow-build` |
| Every piece is merged | Test the whole plan, then close it | `flow-test`, then `flow-feedback` |

**Small work skips most of this.** A clear bug or a change with one obvious design starts at building,
with the issue or request as its plan. If there is already a brief, skipping the architecture plan is
the person's choice: say why you think it isn't needed, and ask.

If two sources disagree, such as a piece marked merged whose pull request is open, say so and go by
the pull request.

## Report it

Say in two or three lines where it stands, what is next and why, and name the skill that does it. If something
needs the person, put that first. For a family, show a small diagram or table of its plans, with the state of
each and which one holds up the others. Then stop. Change nothing.

## Run it

Only with `run`, or when the person asked in words to continue or to take it all the way. Asking
what's next is not that. If they asked to continue without saying how far, do one stage.

Use the skill in the table. If it isn't installed, do that stage yourself with the same result, and
mention the skill once. With `run`, look again after each stage and carry on, including creating issues, branches and pull
requests along the way. Stop when:

- **a person has to approve** a brief, a plan, a change to either, or a merge. Nothing else you find
  stands in for their yes, and neither does their being away
- a question only they can answer blocks everything that is left
- the same stage has failed twice for the same reason

Whoever reviews and tests must not be whoever built it. Use a separate agent for those two, given the
plan and the change but not the builder's reasoning. If you can't start one, say so in the result.

When you stop, say what is done, the one thing you need, and what happens after that.
