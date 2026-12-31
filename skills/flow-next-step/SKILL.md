---
name: flow-next-step
description: Find where a piece of work stands, from idea to shipped, and run the next stage of it. Reads the brief, plan, issues, pull requests and checks, so it works in a new conversation. Use when asked what's next, to continue or pick up work, or to take an idea all the way through.
argument-hint: "[plan folder, issue or idea] [status | run]"
---

# /flow-next-step

Work out where things stand from what is written down, then do the next thing.

```
idea → brief → architecture → implementation plan → build → review and test → close
```

## Usage

```
/flow-next-step                                 # say where it stands, then run the next stage
/flow-next-step docs/plans/order-export status  # only say where it stands
/flow-next-step docs/plans/order-export run     # keep going until a person has to decide
```

If several pieces of work are open and none was named, list them and ask which.

## Where it stands

Read the plan folder on the default branch and on open branches, the linked issues, and the open pull
requests with their reviews and checks. Trust those over a status somebody typed. Take the **first**
row that applies:

| What you find | Next | Skill |
|---|---|---|
| It isn't clear who it's for or what the goal is | Settle that | `flow-shape-idea` |
| A brief or a proposed plan change is waiting | **Ask the person to approve it** | |
| Something showed that the approved plan is wrong | Propose a change | `flow-update-plan` |
| An open pull request has no review or test at its latest commit | Review and test it | `flow-review-pr`, then `flow-test-build` |
| An open pull request has problems the author can fix | Fix them | `flow-build-task` |
| An open pull request passed both | **Ask the person to merge it** | |
| The design has open questions or real risk, and no plan is ready | Research and design it, without splitting it into pull requests | `flow-research-design` |
| The plan is ready but not approved | **Ask the person to approve it** | |
| The plan is approved, and the work isn't split up | Split it | `flow-split-work` |
| A piece is ready to build | Build it | `flow-build-task` |
| Every piece is merged | Test the whole plan, then close it | `flow-test-build`, then `flow-update-plan` |

**Small work skips most of this.** A clear bug or a change with one obvious design starts at building,
with the issue or request as its plan. If there is already a brief, skipping the architecture plan is
the person's choice: say why you think it isn't needed, and ask.

If two sources disagree, such as a piece marked merged whose pull request is open, say so and go by
the pull request.

## Run it

Say in two or three lines where it stands, what is next and why. Then use the skill in the table. If
it isn't installed, do that stage yourself with the same result, and mention the skill once.

With `run`, look again after each stage and carry on, including creating issues, branches and pull
requests along the way. Stop when:

- **a person has to approve** a brief, a plan, a change to either, or a merge. Nothing else you find
  stands in for their yes, and neither does their being away
- a question only they can answer blocks everything that is left
- the same stage has failed twice for the same reason

Whoever reviews and tests must not be whoever built it. Use a separate agent for those two, given the
plan and the change but not the builder's reasoning. If you can't start one, say so in the result.

When you stop, say what is done, the one thing you need, and what happens after that.
