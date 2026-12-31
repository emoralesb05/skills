---
name: flow-research
description: Research, probe, prototype and validate an idea or question until the answers hold up, and design the whole system around them. Starts from a brief when there is one. Produces a plan covering goals, metrics, architecture, dependencies and feasibility, with each decision settled by evidence, and audits it until it is ready to build from. Use to research whether and how something can work, before recommending an approach or answering whether a proposed one will do, or to write or advance an architecture plan, design doc or RFC. `findings` stops at the answers, without a design; `audit` only checks an existing plan; `ensemble` audits with parallel Claude and Codex workers. Not for splitting work into pull requests.
compatibility: For coding agents with shell + file tools. `assets/gate.mjs` needs Node and git. Probes/evals run via the project's package manager (e.g. pnpm/tsx); real-data evals need the project's eval harness + credentials. An independent audit needs a subagent capability; without one, say so — self-audit is not an audit. `ensemble` shells out to the `claude` and/or `codex` CLIs using existing CLI login (no API keys) and needs `timeout` or `gtimeout` on PATH.
argument-hint: "[plan-name | feature | question] [findings | audit] [ensemble[=all|claude|codex]]"
metadata:
  version: "3.0"
  category: "planning"
---

# /flow-research

Research, probe and prototype until the design holds up, and write its architecture plan, called the
plan below. It starts from the brief, and the implementation plan starts from it. Advance it to the
**"Ready"** bar through a loop:

```
write  →  audit  →  fix  →  audit  →  …
```

The audit is the whole design. A plan graded by the agent that wrote it always passes —
so every audit is checked against **ground truth** (Step 2), and run **independently**
of the writing wherever the runtime allows it.

**A plan says what is true and what we'll build, never how the work is divided.** It covers the
whole goal: goals and metrics, the architecture, what it depends on, and whether it can work. Pull
requests, order of work, sizes, estimates, dates and staffing belong to implementation planning,
which starts from the approved plan and can change without reopening it. If the person asks for
those too, finish the plan first, then do them separately. A project's own template can still
require such a section.

Three switches:

| | |
|---|---|
| default | Run the loop. Writes files. |
| **`findings`** | Answer the questions and stop at `🔬 Researched`. No design. |
| **`audit`** | Run one audit, report, stop. Writes nothing to the authored plan documents. On a dirty tree it still publishes a snapshot record under `.research-runs/` — that is what makes the audit's own provenance checkable, and it must be disclosed. |
| **`ensemble`** | Fan the audit out across parallel Claude and Codex workers. |

```
/flow-research order-search-v2
/flow-research order-search-v2 findings
/flow-research order-search-v2 audit
/flow-research order-search-v2 ensemble
/flow-research order-search-v2 ensemble audit
```

The standard — structure, header, rubric, probe method, registration — lives in
[`references/plan-authoring.md`](./references/plan-authoring.md). Read it; don't restate
it. If the project keeps its own plan-authoring / conventions doc in its plans
directory, follow that for the specifics (the plans dir, its spine docs, its eval
harness, its **reference exemplar** — read the exemplar before authoring a substantial
plan).

The project's format wins over this skill's. When it conflicts with a gate box, such as a
template that requires code in the README, follow the project, count that box as **waived**,
and name the box and the rule in the plan and the report. Only a written project rule can
waive a box, and only for format: probe backing, stamps, currency and blind checks are never
waived.

## Step 0: Parse and load

An optional target (infer from the request; ask if ambiguous), optional `audit`,
optional `findings` (not with `audit`), optional `ensemble` / `ensemble=all|claude|codex` (bare `ensemble` means `all`). Reject
anything else with a clear message rather than guessing.

| Reference | Read when |
|---|---|
| [`plan-authoring.md`](./references/plan-authoring.md) | **always** — the rubric the audit checks |
| [`finding-lifecycle.md`](./references/finding-lifecycle.md) | **always** — staleness is recomputed every audit |
| [`verification.md`](./references/verification.md) | **always** — § Auditing a plan defines the audit |
| [`anti-patterns.md`](./references/anti-patterns.md) | auditing, designing probes, writing coverage gaps |
| [`readme-standard.md`](./references/readme-standard.md) | you write or change a README or family page, or its box fails |
| [`ensemble.md`](./references/ensemble.md) | `ensemble` is set |
| [`assets/gate.mjs`](./assets/gate.mjs) | **every audit** — settles the seven mechanical boxes |
| [`assets/snapshot.mjs`](./assets/snapshot.mjs) | **every audit on a dirty tree** — computes and publishes the snapshot record the gate verifies against |
| [`assets/ensemble.mjs`](./assets/ensemble.mjs) | `ensemble` is set — runs the fan-out; you correlate its published outputs |
| [`assets/worker-report.schema.json`](./assets/worker-report.schema.json) | `ensemble` is set — worker output contract |
| [`assets/run-manifest.schema.json`](./assets/run-manifest.schema.json) | `ensemble` is set — the run's execution record |
| [`assets/templates.md`](./assets/templates.md) | scaffolding new artifacts only |

## Step 1: Ground yourself

Find where plans live and what shape they take. The project's standards come first: if they
send design docs to `docs/rfcs/` with their own template, write there and in that template.
Otherwise use the existing `.docs/plans/`, `docs/plans/` or `plans/`, and default to
`docs/plans/`. Read the project's specialization doc if present, its reference
exemplar, **and the project's principles** — the architecture and convention docs of the
repository and its organization are the *constitution* every plan must respect, alongside
what the repo actually does in practice. Start at `AGENTS.md`, `CLAUDE.md` and
`CONTRIBUTING.md`, and follow what they point to, including organization docs kept elsewhere. If they point
nowhere, look in `docs/`, `architecture/` and `adr/`.
The rule closest to the code wins, unless an organization rule is marked mandatory.

**Know the goal before you research.** Look for a brief: a link you were given, a `BRIEF.md` in
the plan's folder, or an issue. It fixes the goal, who it is for and what is out of scope. Link
to it from the README and don't repeat it. A draft brief isn't approved, so ask for that first.

Without a brief, take those three from the request. If the goal or who it is for is missing, or
could be read two ways that lead to different designs, ask in one message and stop until it is
answered. A technology the person named is a preference unless they said it is required.

**Keep it small enough to approve.** A plan is one set of decisions that a person can read and say yes
to from one page. If the README won't fit its caps, or new rounds mostly repair earlier ones, stop and tell
the person. Propose a family of plans, or approving the settled part and leaving the rest as open questions.

**One idea can need several plans.** Keep them as a family: one brief, one page for people that shows how the
plans fit together, and a plan for each question that can be settled on its own. When the target is in a
family, read its page first, and don't settle there what another plan owns. See *Families of plans* in
[`plan-authoring.md`](./references/plan-authoring.md).

**Write for two readers.** People get the README: a diagram, the calls only they can make, and the few
decisions that shape the result. Agents get the rest. The person approves the first, so nothing they'd want
to decide may sit only in the second.

**Name who approves it.** Take it from the brief. If nobody is named, ask before calling the plan ready.
Approval is the merge to the default branch, so a plan kept on a long-lived branch is still a draft.

If the evidence later says the goal is wrong or can't be met, stop and take that to the person.
Never quietly plan for a smaller goal.

Record the **plan snapshot identity**. `<skill>` is the folder this file is in, wherever it was
installed:

```bash
node <skill>/assets/snapshot.mjs <plan-dir>            # print it
node <skill>/assets/snapshot.mjs <plan-dir> --publish  # print it and publish the record
```

A clean tree is just the head SHA. A dirty one is `<sha>+<diffHash12>`, and **it must be
published** — the gate refuses a dirty stamp nothing vouches for, so a solo audit that
skips this fails its own gate with no route to pass.

**Publish before stamping.** Writing the id into `RESEARCH.md` changes the tree, so a
hash taken afterwards describes a state that never produced a measurement. `.research-runs/`
is excluded from the hash for the same reason — the trail is not the plan. For a flat `<name>.md` plan the
record lands in `<plans>/.research-runs/`, beside the file rather than inside it. Everything measured this run is
stamped with that, not with a bare SHA: mid-loop the plan is usually uncommitted, and a
bare SHA names a tree that was never measured.

**New plan** (target doesn't exist, or holds only a brief) → scaffold per the standard's "Three shapes" from
`assets/templates.md`, only the files the work needs. Open at `Placeholder` if
user/product questions remain, else `📋 Plan` / `🔬 Researched`. Never `✅ Ready`:
an unaudited plan has not earned it. Then enter the loop.

## Step 2: Audit

The check. Never self-assessment — see
[`verification.md`](./references/verification.md) § Auditing a plan for the full
contract. Three tiers of ground truth, strongest first. **Use the strongest tier
available for each claim; record which tier answered it.**

**Tier 1 — mechanical.** `node <skill>/assets/gate.mjs <plan-dir>`. Line counts,
probe-backing, SHA resolvability and currency, dead links (anchors included), missing
successor pointers, and whether load-bearing findings were blind-checked **and held** —
a `refuted` or `inconclusive` verdict does not clear that box. Seven boxes, settled by
arithmetic. It prints each box's stable id.

**Tier 2 — executable.** Re-run the probes behind load-bearing claims. The plan says the
largest upload is 6 MB; run it and see. A `measured` claim nobody re-ran this pass is
a claim about a commit, not about today.

**Tier 3 — referential.** Open the thing being cited. Does the function do what the plan
says? Does the architecture doc contain the line quoted from it? Does the sibling module
actually use that pattern? A citation that doesn't survive being looked up is not
evidence.

What no tier reaches is **graded** — the model's judgment (forks genuinely resolved,
gate genuinely measurable, gaps genuinely honest). Report graded boxes as graded. Never
present one as measured.

**Independence.** Hand the audit to an agent that gets the plan **without the reasoning
that produced it** — same principle as a blind check, applied to the whole document.
With `ensemble` set, the fan-out in [`ensemble.md`](./references/ensemble.md) *is* this
step, at its strongest. Without any subagent capability, say so plainly and run the
tiers directly; a self-audit is a proofread, and it should be labeled one.

The audit's output is the failing-box list plus its count. That list is the work queue.

**`audit`** → report it and stop. Write nothing to the authored plan documents or the
spine docs. On a dirty tree it still publishes the snapshot record (above) — without it
the audit cannot verify its own stamps. If the
audit wants to fix what it found, it says so and stops. (With `ensemble`, the run still
publishes its own trail under `.research-runs/` — the one write an audit performs, and it
must be disclosed.)

**The work queue is both halves.** `gate.mjs` reports the failing *mechanical* boxes by
id; the audit adds the *graded* boxes it judges failing, also by id. **Progress is
measured on the union.** Counting only the script's number makes a pass that resolves a
design fork look like no progress at all, and the loop will declare itself stuck while
doing the most valuable work available.

## Step 3: Fix — research, write, register

**Test before you recommend.** List the claims the design falls without, and start with the ones
that are both likely to be wrong and cheap to test. Don't recommend an option, to the person or in
the plan, while a claim it depends on could be tested here and hasn't been. When a claim can't be
tested here, say so in the same sentence as the recommendation.

**Judge options against the whole goal**, not against what is easiest to build. Design for all of
it. Where to start is an implementation question. If the goal can't be met in full, say which part
can't and what blocks it.

**Settle feasibility and dependencies as findings.** For each thing the design relies on, such as a
service, a permission, a data source, another team or a part of this same design, find out whether
it exists, does what is needed and is allowed here. One that nobody has checked is a coverage gap,
not an assumption to bury in the text.

**Give each round of probes an end.** Before it starts, write down the questions it must answer and
which decision each one can change. When they are answered, stop, record the results and go back
to the audit. A question that comes up on the way waits for the next round. A probe tests a claim;
once it starts growing into the feature, it has gone too far.

Close the **single highest-value** failing box. Don't opportunistically fix others; the
next audit will surface them with fresh eyes.

Use the probe, writing, and registration methods in
[`plan-authoring.md`](./references/plan-authoring.md). Apply
[`finding-lifecycle.md`](./references/finding-lifecycle.md) to stable IDs and statuses;
stamp new empirical findings with the audited snapshot. Read
[`readme-standard.md`](./references/readme-standard.md) when you change the README or its box fails.
Registration must report every failed spine, reciprocal-link, or consistency update and
record the gap in the plan.

## Step 4: Loop

Back to Step 2. Record in `Last updated` what each pass closed and what it re-verified.

Stop, and report, on the **first** of:

- **Every measured box passes or is waived by a project format rule, and every graded box holds** → stamp `✅ Ready`.
- **The combined queue (mechanical + graded box ids) didn't shrink across two passes** →
  the loop is spinning. Stop and say why. Never judge this on the script's count alone.
- **Every box left needs an input you don't have** — a product decision, a credential, a
  populated connection, a blocked host, the build itself. When one box is blocked, record what
  would unblock it in the coverage gaps and carry on with the others. When only blocked ones are
  left, stop and **ask for those inputs**. This is a success: the loop found the real blocker.
- **`findings` is set and every question is answered or blocked** → set `🔬 Researched`. Report each
  answer with its evidence, what is still unknown, and what the answers rule in or out. Audit the
  findings first: the design boxes don't apply.
- **Roughly five passes** otherwise → report the remaining boxes and the pass history.

Never loop past a box needing a user decision by picking a plausible answer. Never close
a box by weakening it. A run ending at `📋 Plan` with one named blocker has done its job.

`ensemble` normally runs once, on the first audit, where breadth pays; later audits are
targeted. Re-run it before a Ready stamp on an expensive plan.

## What Ready means, and what it doesn't

The bar: **an engineer who didn't write the plan can plan and build the work without
re-deciding or re-researching.** The rubric in
[`plan-authoring.md`](./references/plan-authoring.md) is that sentence decomposed.

It is a proxy, and it certifies something narrower than "done":

> **A Ready plan can be wrong. It cannot be vague.**

The gate checks that the plan did its epistemic work — claims tagged honestly, evidence
current, forks closed, blind spots named. Not that the design will succeed; that is what
the plan's own acceptance gate measures, after the code ships.

So Ready is stamped **at a plan snapshot**, not permanently. Status is recomputed, not defended: a
plan that was Ready regresses when a finding goes stale or gets reversed. Say so plainly
rather than protecting the badge.

**The only true ground truth arrives later.** When the first part ships, did the engineer reopen a
decision, re-run a measurement, or hit a blind spot the coverage gaps missed? Each maps
to a box that was wrongly green. Record it in the plan's `## Outcome` section per
`assets/templates.md` — that is what tells you which boxes predict and which are
ceremony.

## After Ready

The person approves the plan, usually by merging its pull request. Stop there and ask for it. Show them
the diagram, what needs their decision and what you'd recommend, and link the README. Don't ask them to
read the agent layer. From
then on the plan is what the work is checked against.

Splitting the work comes next, as its own step: which pull requests, in what order. It takes the
order from the plan's dependencies, and each piece names the criteria (`AC1`) it covers. Keep it in
`IMPLEMENTATION.md` or in issues, not in the plan. The `flow-implementation-plan` skill does this if it
is installed.

While the work is built:

- The first change that builds it sets the status to `🏗️ Building` and adds
  `Approved at: <sha>`, the commit on the base branch where the approved plan landed. The gate then
  checks evidence as of that commit, because building is expected to change the code that was measured.
- Building or reviewing can show that a decision was wrong. Change the plan first and get that
  approved like the original, with the `flow-feedback` skill if it is installed. Never edit it to match code that is already written. A new approval
  moves `Approved at:` forward.
- When everything has shipped, set `🚢 Shipped` and fill in `## Outcome`.

## Notes
- Don't commit/stage unless explicitly asked.
- Honesty over polish: a plan that states its blind spots beats one that hides them.
- Match the exemplar's voice — concise, present-tense, evidence-first.
