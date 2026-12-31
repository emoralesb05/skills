# Verifying a finding

A researcher who checks their own probe confirms it. The probe was written to answer a
question the author already had a hypothesis about, run by the author, and read by the
author — three chances to see what was expected. This reference is the mechanism that
makes "adversarial" more than an adjective in the rubric.

## What gets verified

Not every finding. Verification costs a probe run and an agent, so spend it where being
wrong is expensive:

- Every `measured` finding that **backs a resolved fork** in the README.
- Every finding whose number appears in the acceptance gate.
- Any finding that **reverses** an earlier one — a reversal is a claim about two
  results, and it is the highest-consequence claim a plan makes.
- Any `measured` finding whose probe is the only evidence for a decision.

Skip: `decided` findings (no empirical content to check), `asserted` ones (already
labeled as unverified), `build-gated` ones (nothing to run yet), and measurements whose
decision would survive either way.

## The blind check

Hand the claim to an agent that gets the claim **without the reasoning** and has to run
something to answer.

**Give it:** the finding ID, the claim as one falsifiable sentence, the probe to run
(or the command), the **snapshot identity** the check runs at (`<sha>`, or
`<sha>+<diffHash12>` when the workspace is dirty — a bare SHA points at a tree the
verifier will not actually see), and the expected observable if the claim holds.

**Do not give it:** why you believe the claim, what the probe was designed to show, the
decision that depends on it, or any wording that presumes an outcome. Name the role
neutrally — an agent told it is a "refuter" refutes, and an agent told it is
"confirming a measurement" confirms.

## Three verdicts, never two

| Verdict | Meaning |
|---|---|
| `holds` | The probe ran and the **expected observable was seen**. |
| `refuted` | The probe ran and produced something incompatible with the claim. |
| `inconclusive` | The probe could not decide it — wouldn't run, needs an input we lack, produced ambiguous output. |

Collapsing `inconclusive` into `refuted` throws away real findings. Collapsing it into
`holds` is worse — it launders "we couldn't check" into evidence. Keep all three, and
report the counts separately.

An `inconclusive` on a load-bearing finding means the finding is **`asserted`**, not
`measured`, until it can be checked. Retag it and say so in the coverage gaps.

## `holds` requires seeing the right answer

**The absence of the old behavior is not evidence of the new one.**

A probe that no longer shows the failure may have stopped exercising the path, returned
early, thrown into a swallowed catch, or measured a different thing. Every one of those
looks identical to "fixed" in a pass/fail probe.

So `holds` requires observing the **expected end state** — the value returned, the rows
written, the file on disk, the number in the output — not merely the absence of the
thing that used to go wrong. Write the pass criterion as a positive observation in the
probe header, and the check has nothing to be sloppy about.

## Synthetic optimism, and the correction

Synthetic probes establish soundness. They routinely overstate it, because the fixtures
were written by the person who knew what the code should do.

- If a claim can be checked against **real data**, it must be — through the project's
  eval harness where it has one.
- When real data corrects a synthetic number, **record both and the delta**. A
  precision that drops from 0.95 synthetic to 0.60 real is one of the most useful
  findings a plan can carry; overwriting the first number destroys it.
- A synthetic result that has never met real data is `measured` in the narrow sense and
  belongs in the coverage gaps regardless.

The reversal pattern to watch: a synthetic suite scores near-perfect because the
fixtures never expressed the case that breaks it. The suite isn't wrong — it is blind,
and it reports blindness as success.

## When the probe lies

Recurring ways a probe produces a confident wrong number:

- **Serialization eats the defect.** `JSON.stringify` turns `Infinity` and `NaN` into
  `null`, which can hide the exact value being probed. Log through `String()` when
  non-finite values are possible.
- **A mock asserts the call, not the effect.** When the claim is about what was stored
  or returned, read it back from where it landed.
- **The edit never applied.** A string replacement that silently matched nothing reads
  as a passing run. Confirm the file changed before trusting the result.
- **Sampling isn't the population.** A stride-sampling profiler over one part reports
  that part's distribution, not the dataset's. Check that the probe's aggregate is the
  aggregate you're claiming.
- **The wrong function.** Proving a property of `sha256(x)` says nothing about a
  codebase that ships `md5(x)`. Probe the function the repo actually calls.

## Shared state

Worktree isolation protects **files**, not runtime state. Probes touching the same
local database, migrations, seeded rows, storage objects, fixed ports, or external test
accounts **run sequentially** unless each has its own namespace and port. Colliding
probes produce confident wrong results, which is worse than no probe.

Pure-compute probes — in-memory engines, parsers, transforms — run concurrently, and
should.

## Recording the outcome

In `RESEARCH.md`, on the finding:

```md
> `probe 14` · **measured** · `a1b2c3d` · 2026-03-10 · **LIVE** · blind-checked `holds`
```

In the coverage gaps: the `inconclusive` count and what each one needed. A plan that
reports "3 findings blind-checked, 1 inconclusive pending a populated connection" is
more trustworthy than one that reports nothing.

## Whether this step is worth keeping

This is a hypothesis about research quality, not a law. Track it: how many blind checks
changed a finding's tag, status, or the decision it backed.

If several consecutive plans run blind checks that change nothing a careful re-read
would have caught, **drop the step rather than tuning it** — and record that you did.
An expensive ritual that never fires is how a standard loses the room.

---

# Auditing a plan

The section above verifies **one finding**. This one audits **the whole document** — the
loop's check step. Same epistemics, larger scope, and one addition: an audit is only
worth running if it can tell you something you don't already believe.

## The audit is not a re-read

An agent that wrote a plan and then grades it will pass it. It knows what every sentence
meant to say, so it reads intent rather than text — the same reason a reviewer checking
their own reasoning confirms it.

So an audit is defined by two properties:

1. **It is checked against ground truth**, not against the auditor's judgment.
2. **It is run independently** of the writing wherever the runtime allows.

An audit missing both is a proofread. Proofreads are useful; call it one.

## Three tiers of ground truth

Use the strongest tier available for each claim, and **record which tier answered it**.
A plan whose audit reports which tier settled each box is one you can reason about; one
that reports only pass/fail is not.

| Tier | Ground truth | Settles |
|---|---|---|
| **1 — mechanical** | `assets/gate.mjs` | Line counts, probe-backing, SHA resolvability and currency, dead links, successor pointers, and whether blind checks returned `holds`. Arithmetic; not arguable. |
| **2 — executable** | re-run the probe | Whether a `measured` claim still measures that. The plan says 6 MB; run it. |
| **3 — referential** | open the cited thing | Whether the function does what the plan says, the doc contains the quoted line, the sibling module uses that pattern. |
| **graded** | *(none)* | Forks genuinely resolved, gate genuinely measurable, gaps genuinely honest. The model's judgment. |

**Never report a graded box as measured.** The point of naming the tier is that a Ready
stamp shows how much of it was counted and how much was believed.

## Tier 2 is the one that gets skipped

Re-running a probe is the only thing that distinguishes "this was true at some commit"
from "this is true." It is also the slowest tier, so it is the first to be quietly
dropped — and a plan whose `measured` claims have not been re-run in months is carrying
the tag without the property.

Re-run at minimum: every `measured` finding cited in the README's decision table, and
every finding named in the acceptance gate. `decided`, `asserted`, and `build-gated`
findings are out of scope here — there is nothing to re-run — but a **reversed** finding
always qualifies, because it is a claim about two results. If a probe can't run, that finding is
**`STALE`**, not `measured` — the same outcome as if it had never run, because for
today's purposes it hasn't.

## What an audit returns

- The failing boxes, each with the tier that settled it and the number behind it.
- **The failing count.** This is the loop's progress signal; it has to be a recorded
  number, not a recollection, or "no progress in two passes" is unfalsifiable.
- What no tier reached, listed as graded.
- What the audit itself could not check, and why — an audit that ran without being able
  to execute probes says so, loudly. Silence there reproduces
  [anti-pattern § 5](./anti-patterns.md) exactly.

## Auditing the audit

The rubric is a bet that these boxes predict whether a plan is usable. Nothing in the
loop tests that bet — the loop can only tell you the plan satisfies the rubric.

The real signal arrives at ship time. Record it in the plan's `## Outcome` section: when
the first part landed, did the engineer reopen a decision, re-run a measurement, or hit a blind
spot the coverage gaps missed? Each of those is a box that was green and shouldn't have
been.

After a few plans, that record tells you which boxes predict and which are ceremony.
**Delete a box that has never once been the thing that mattered** rather than tuning it
— an expensive ritual that never fires is how a standard loses the room.
