---
name: flow-shape-idea
description: Turn an idea into a one-page brief that settles the goal, who it is for, how you will know it worked and what is out of scope, before anyone researches or builds it. Use when someone brings a new feature, product or system idea, asks to explore or research one, or wants a brief. Not for a clear bug or chore, or for choosing between designs once the goal is settled.
argument-hint: "[idea, or a link to where it is described]"
---

# /flow-shape-idea

Agree on what is worth doing before working out how. The result is a brief: one page that
every later step is checked against.

```
read → find the gaps → ask → look around → write → approve
```

The order matters. Research done before the goal is settled answers the wrong question well,
and then has to be done again.

## Ground rules

- **The person owns the goal.** Ask for it or read it from what they said. Never choose it for them.
- **Their goal is the target, at its full size.** Don't shrink it to what is easy. A smaller first
  step is fine when it is labeled as a step toward the goal.
- **Say what is known and what is assumed.** A guess written as a fact is the brief's worst failure.
- **A named technology is a preference** until the person says it is required. Record it, and leave
  the design open.
- **No design, no recommendation.** A brief that picks the solution has skipped the proof.

## Workflow

### 1. Read what you were given

A detailed request is already half a brief. Take from it, in the person's own words where you can:

| Part | The question it answers |
|---|---|
| Problem | What is wrong or missing today? |
| Who it is for | Who uses the result, and who else is affected? |
| Goal | What can they do afterwards that they can't do now? |
| Success | What would you measure or see that shows it worked? |
| Out of scope | What are we choosing not to do? |
| Constraints | What must be true: rules, deadlines, budget, required technology? |

Then read what the project already says. Start at `AGENTS.md`, `CLAUDE.md` and
`CONTRIBUTING.md`, follow what they point to, including organization docs kept elsewhere, and
look for an existing brief, plan, issue or open pull request on the same idea or the same part of the
product. Continue it if it is the same, and name the conflict if it isn't.

**Is a brief worth it?** A clear bug, a chore or a change with one obvious design doesn't need
one. Say so, and suggest an issue instead.

### 2. Ask before you research

**Only two gaps stop the brief: who it is for, and what the goal is.** Ask when either is missing,
or could be read two ways that lead to different work. A request to "research" or "explore"
doesn't settle them. If both are clear, ask nothing and go to step 3.

Every other gap, such as size, speed, budget or which tools they use today, goes into the brief as
an assumption. The person corrects it when they read the draft, which is quicker than answering
questions first.

- Ask everything in one message, with at most three questions, the most consequential first.
- For each, offer the likely answers, say what each one would change, and mark the one you'd assume.
- Don't ask what the request, the project's docs or a quick look at the code already answers.

**Then stop until the person answers.** Research, comparisons and drafts wait too. If nobody can
answer, write the brief as `Draft: waiting on answers` with the questions at the top, and stop there.

If an answer changes the goal, check whether the other parts still hold before moving on.

### 3. Look around, briefly

Now check that the idea makes sense. This is a scan, not the research:

- Does the project, or something the person already pays for, do this today?
- What is the simplest thing that could work, including doing nothing?
- What have others built for it, and what is the vendor of the tools involved about to ship?

Use primary sources, and give each outside fact its link and the date you read it. If the scan
shows that the goal is already met or can't be met, say that before writing anything else.

### 4. Write the brief

Put it where the project keeps plans, briefs or RFCs, in the project's own format. If the project
doesn't say, use `docs/plans/<name>/BRIEF.md`, or the plans folder it already has. If there is no
repository yet, use whatever document the person can open and edit, and move it into the
repository once there is one.

Keep it to one page that a person can read in two minutes. Add a small diagram when the idea is a flow or
has several parts, such as today beside after:

```md
# <Idea>: brief

> **Status:** Draft | Draft: waiting on answers | Approved <date>
> **Approved by:** <the person who can say yes, or "not named yet">

## Problem
## Who it is for
## Goal
<What they can do afterwards. If the first version serves someone else or does less, say so
here, and say how it leads to the goal.>

## How we'll know it worked
<Two to five results someone could observe or measure.>

## Out of scope
## Constraints
<Required, with who requires it. Then preferred, marked as preferences.>

## Assumptions
| We assume | It would change the work if |
|---|---|

## Likely plans
<Only when the idea holds several questions that could be settled, built or dropped separately. One line
each, and what one needs from another. A guess at this point; the research settles it.>

## What has to be proven
<The claims the idea depends on, riskiest first: the one that would end it comes first. No
answers here, only what to test.>

## What we found
<At most five facts from the scan, each with its source and date.>
```

An assumption with nothing in the second column doesn't matter. Leave it out.

### 5. Get approval

Show the goal, what is out of scope and the riskiest claim, link to the brief, and ask the person
to approve it. Stop there. Approval is their yes, or their merge of the brief's pull request.
Silence isn't approval, and neither is an answer to one of your questions. Once they approve, set
the status and the date.

Then name the next step:

- **Open design questions or real risk:** an architecture plan that proves the claims, with the `flow-research`
  skill if it is installed.
- **One obvious design, several parts:** splitting it up, with `flow-implementation-plan` if installed.
- **A small change:** an issue, or the change itself.

## When the goal changes later

The brief changes first. Before editing, list what the change touches: the parts of the brief, the
plan, and any issues or pull requests that rely on it. Show that list with the new wording, and
get the change approved like the first version. Don't rewrite the plan to match on your own.

## What this skill does not do

- Compare designs in depth, run experiments, or plan pull requests, sizes or dates.
- Create issues, write code, or commit anything unless asked.
