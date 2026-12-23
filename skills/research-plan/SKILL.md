---
name: research-plan
description: Author or advance a research-backed plan (a design doc that resolves its decisions with evidence) in the project's plans directory, following the embedded plan-authoring standard. Runs a write → audit → fix loop, where the audit is checked against ground truth (a script, a re-run probe, the code itself) rather than self-assessed, and repeats until the plan is ready to ticket or blocked on an input. `audit` stops after the audit; `ensemble` fans the audit out across parallel Claude and Codex workers.
compatibility: For coding agents with shell + file tools. `assets/gate.mjs` needs Node and git. Probes/evals run via the project's package manager (e.g. pnpm/tsx); real-data evals need the project's eval harness + credentials. An independent audit needs a subagent capability; without one, say so — self-audit is not an audit. `ensemble` shells out to the `claude` and/or `codex` CLIs using existing CLI login (no API keys) and needs `timeout` or `gtimeout` on PATH.
argument-hint: "[plan-name | feature] [audit] [ensemble[=all|claude|codex]]"
metadata:
  version: "2.0"
  category: "planning"
---

# /research-plan

Advance a plan to the **"Ready to ticket"** bar through a loop:

```
write  →  audit  →  fix  →  audit  →  …
```

The audit is the whole design. A plan graded by the agent that wrote it always passes —
so every audit is checked against **ground truth** (Step 2), and run **independently**
of the writing wherever the runtime allows it.

Two switches:

| | |
|---|---|
| default | Run the loop. Writes files. |
| **`audit`** | Run one audit, report, stop. Writes nothing to the authored plan documents. On a dirty tree it still publishes a snapshot record under `.research-runs/` — that is what makes the audit's own provenance checkable, and it must be disclosed. |
| **`ensemble`** | Fan the audit out across parallel Claude and Codex workers. |

```
/research-plan order-search-v2
/research-plan order-search-v2 audit
/research-plan order-search-v2 ensemble
/research-plan order-search-v2 ensemble audit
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
optional `ensemble` / `ensemble=all|claude|codex` (bare `ensemble` means `all`). Reject
anything else with a clear message rather than guessing.

| Reference | Read when |
|---|---|
| [`plan-authoring.md`](./references/plan-authoring.md) | **always** — the rubric the audit checks |
| [`finding-lifecycle.md`](./references/finding-lifecycle.md) | **always** — staleness is recomputed every audit |
| [`verification.md`](./references/verification.md) | **always** — § Auditing a plan defines the audit |
| [`anti-patterns.md`](./references/anti-patterns.md) | auditing, designing probes, writing coverage gaps |
| [`readme-standard.md`](./references/readme-standard.md) | the README box is failing |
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

**New plan** (target doesn't exist) → scaffold per the standard's "Two shapes" from
`assets/templates.md`, only the files the work needs. Open at `Placeholder` if
user/product questions remain, else `📋 Plan` / `🔬 Researched`. Never `✅ Ready to
ticket` — an unaudited plan has not earned it. Then enter the loop.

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

Close the **single highest-value** failing box. Don't opportunistically fix others; the
next audit will surface them with fresh eyes.

Use the probe, writing, and registration methods in
[`plan-authoring.md`](./references/plan-authoring.md). Apply
[`finding-lifecycle.md`](./references/finding-lifecycle.md) to stable IDs and statuses;
stamp new empirical findings with the audited snapshot. Read
[`readme-standard.md`](./references/readme-standard.md) only when the README box fails.
Registration must report every failed spine, reciprocal-link, or consistency update and
record the gap in the plan.

## Step 4: Loop

Back to Step 2. Record in `Last updated` what each pass closed and what it re-verified.

Stop, and report, on the **first** of:

- **Every measured box passes or is waived by a project format rule, and every graded box holds** → stamp `✅ Ready to ticket`.
- **The combined queue (mechanical + graded box ids) didn't shrink across two passes** →
  the loop is spinning. Stop and say why. Never judge this on the script's count alone.
- **The next box needs an input you don't have** — a product decision, a credential, a
  populated connection, the build itself. Stop and **ask for that specific input**. This
  is a success: the loop found the real blocker.
- **Roughly five passes** otherwise → report the remaining boxes and the pass history.

Never loop past a box needing a user decision by picking a plausible answer. Never close
a box by weakening it. A run ending at `📋 Plan` with one named blocker has done its job.

`ensemble` normally runs once, on the first audit, where breadth pays; later audits are
targeted. Re-run it before a Ready stamp on an expensive plan.

## What Ready means, and what it doesn't

The bar: **an engineer who didn't write the plan can ship the first PR without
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

**The only true ground truth arrives later.** When PR 1 ships, did the engineer reopen a
decision, re-run a measurement, or hit a blind spot the coverage gaps missed? Each maps
to a box that was wrongly green. Record it in the plan's `## Outcome` section per
`assets/templates.md` — that is what tells you which boxes predict and which are
ceremony.

## Notes
- Don't commit/stage unless explicitly asked.
- Honesty over polish: a plan that states its blind spots beats one that hides them.
- Match the exemplar's voice — concise, present-tense, evidence-first.
