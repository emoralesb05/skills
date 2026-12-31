# Templates

Scaffold from these skeletons — fill every `<placeholder>`, delete sections the work
doesn't need (never ship empty ones). `README.md` is the **human layer**; everything
else is the agent layer. The rules behind these shapes live in
[`readme-standard.md`](../references/readme-standard.md) and
[`finding-lifecycle.md`](../references/finding-lifecycle.md).

---

## `README.md` — the human layer

At most 1,000 words and ~150 lines. At least one diagram. No code. Status blockquote ≤120 words.

````md
# <Plan name> — <one clause a non-author understands>

> **Status:** 📋 Plan — <one sentence, ≤40 words>
> **Owner:** TBD
> **Drafted:** <date> · **Last updated:** <date> (<what changed, one clause>)
> **Scope:** <what this owns, and what it explicitly doesn't>
> **Start here:** <2–4 file names>
> **Detail:** [ARCHITECTURE](./ARCHITECTURE.md) · [RESEARCH](./RESEARCH.md) · [DECISIONS](./DECISIONS.md) · [probes](./probes/README.md)
> **Related:** <sibling plans>
> **Changing this:** once approved, a person approves every change first. Don't edit it to match the code.
> **Approved at:** `<sha>` <add when building starts; delete until then>

## What this is and why

<Link to the brief if there is one, instead of repeating it.>

<≤300 words, plain language. The problem someone outside the plan would recognize.
At most three drivers, one number each where the number is the argument.>

## Goals and how we measure them

| ID | What must be true | How it is measured | Today |
|---|---|---|---|
| AC1 | <an observable result, with its number> | <the test, query or dashboard it's read from> | <baseline, or "not measured"> |

<Never renumber or reuse an ID. Each one is met by some part of the architecture below.>

## What needs your decision

| The call | We recommend | If you choose otherwise |
|---|---|---|
| <in plain words> | <the option, and why in a clause> | <what changes> |

<Or: "Nothing. The rest was settled by evidence.">

## How it fits together

```mermaid
flowchart LR
  A[<who or what starts it>] -->|<what moves>| B[<a part, by what it does>]
  B --> C[<the result people see>]
```

<One sentence on what to notice.>

<The whole architecture in plain language: the main parts, what each is responsible for, and how
work or data moves between them. Link to ARCHITECTURE.md for the mechanism.>

## What we decided

| # | Decision | Settled by |
|---|---|---|
| 1 | ✅ <the decision, one line> | [F<n>](./RESEARCH.md#f<n>) |
| 2 | ✅ <…> | [F<n>](./RESEARCH.md#f<n>) |

<No evidence here — the link carries it. About seven at most; the rest go under `## Current decisions` in DECISIONS.md.>

## What it depends on

| Needs | Which part needs it | Confirmed? | If it isn't true |
|---|---|---|---|
| <a service, access, data, a decision, or another part of this design> | <part> | <yes, [F<n>](./RESEARCH.md#f<n>) / no, <what would settle it>> | <what falls, or the alternative> |

## Outcome

<Added when the first part ships — the only real test of whether this plan was ready. Ready
happens *before* shipping, so this section is legitimately absent from a Ready
plan and nothing gates on it. Delete it while unshipped rather than leaving it empty.>

| Question | Answer |
|---|---|
| Did anyone reopen a resolved decision? | <which, and why the evidence didn't hold> |
| Did anyone re-run a measurement? | <which, and what it showed this time> |
| Did a blind spot appear that the coverage gaps missed? | <what, and which lens should have caught it> |

<Each "yes" is a gate box that was green and shouldn't have been. Name the box.>

## What we don't know yet

- <unvalidated claim — what input we lack>
- <build-gated: needs the implementation to answer>
- <what the eval suite cannot see>

## Where the detail lives

- **Mechanism** → [`ARCHITECTURE.md`](./ARCHITECTURE.md)
- **Evidence** → [`RESEARCH.md`](./RESEARCH.md) · [`probes/`](./probes/README.md)
- **Decision history and reversals** → [`DECISIONS.md`](./DECISIONS.md)
````

---

## Family `README.md` — one page for several plans

````md
# <Family name> — <one clause a non-author understands>

> **Status:** <n> of <m> plans ready — <one sentence>
> **Owner:** <who approves it>
> **Last updated:** <date> · **Scope:** <what the family covers, and what it doesn't>
> **Start here:** this page, then the README of the plan you're working on
> **Brief:** [BRIEF](./BRIEF.md)
> **Changing this:** a person approves every change to the shared decisions first.

## What we're building and why

## How the plans fit together

```mermaid
flowchart LR
  A[<plan A: what it settles>] -->|<what it gives B>| B[<plan B: what it settles>]
```

<One sentence on what to notice.>

## What needs your decision

| The call | Plan | We recommend | If you choose otherwise |
|---|---|---|---|

## The plans

| Plan | The question it answers | What it owns | Needs | Status |
|---|---|---|---|---|

## Decisions they share

| # | Decision | Who or what settled it |
|---|---|---|

## How we'll know it worked

<Each result in plain words, linked to the plan criterion that measures it.>

## What we don't know yet
````

---

## `ARCHITECTURE.md` — mechanism

Add only when the design outgrows the README. This is where signatures, DDL, SQL,
payloads, paths, and call-site counts belong.

```md
# Architecture — <plan name>

> Mechanism for [`README.md`](./README.md). Signatures, schema, and paths live here so
> the README stays readable.

## Engineer context
<Level and specific skills. Read-first files with why each matters.>

## Data model
<Schema / DDL / types.>

## Write path
## Read path

## Touchpoints
| File | Change | Call sites |
|---|---|---|

## Invariants
<What must stay true, and what breaks if it doesn't.>
```

---

## `RESEARCH.md` — empirical backing

```md
# Research — <plan name>

> Backs the decisions in [`README.md`](./README.md). Every finding carries a tag
> (measured / decided / asserted / build-gated), the probe that produced it, the
> **snapshot identity** it was measured at (`<sha>`, or `<sha>+<diffHash12>` when the
> workspace was dirty), and a lifecycle status.
>
> Each heading carries an explicit `<a id="f1">` anchor: GitHub slugifies the whole
> heading, so `#f1` reaches nothing without one.

## Findings

### F1 — <one-line falsifiable claim> <a id="f1"></a>
> `probe 01` · **measured** · `<snapshot-id>` · <date> · **LIVE** · blind-checked `holds`

<The result and the number. What would have refuted it.>

### F2 — <claim> <a id="f2"></a>
> `probe 03` · **measured** · `<snapshot-id>` · <date> · **REVERSED** by [F7](#f7)
>
> Held because <why it looked right>. Reversed by <what F7 showed>. Built on it before
> the reversal: <what was decided or shipped in the meantime>.

## Probe → finding map

| Probe | Question | Finding | Needs infra |
|---|---|---|---|
| `01-…` | <question> | F1 | <yes/no> |

## Verification log

| Finding | Verdict | Note |
|---|---|---|
| F1 | `holds` | <observed end state> |
| F4 | `inconclusive` | <what it needed> — retagged `asserted` |

## Coverage gaps — what this does NOT validate

- **Unvalidated:** <claim> — needs <the input you lack>.
- **Build-gated:** <claim> — answerable only once <thing> exists.
- **Stale:** <finding> measured at `<sha>`; <paths> have changed since.
- **Suite blind spots:** <what no scorer covers>.
```

---

## `DECISIONS.md` — current decisions, then the dated log

Add when there are more decisions than the README should show. This is where the narrative
the status header keeps trying to grow actually belongs.

```md
# Decisions — <plan name>

> Current decisions first, then the log. Each entry: what was decided, on what evidence, and what it replaced.
> Reversals stay visible: the finding that backed the replaced decision keeps its ID and
> records why it looked right.

## Current decisions

| # | Decision | Settled by |
|---|---|---|
| 8 | <one that people don't need to see; numbering continues from the README> | [F<n>](./RESEARCH.md#f<n>) |

## <date> — <decision, one clause>
**Decided:** <the decision.>
**Evidence:** [F<n>](./RESEARCH.md#f<n>) — <one line>.
**Replaces:** <prior decision, or —>.
**Consequence:** <what changed in the architecture, dependencies or goals.>
```

---

## `probes/NN-<name>.ts` — a probe header

```ts
/**
 * Probe NN — <one question> (needs <infra, or "pure compute">).
 * Touches: <comma-separated paths this probe reads — how staleness is computed.
 *          Without this line, currency cannot be determined and the gate fails.>
 * Hypothesis F#: <claim>.
 * PASS = <the positive observation that must be seen — not "no error">.
 * FAIL = <criterion>.
 * Capability: <what must exist to run for real; how the probe detects its absence
 *              and records which mode it ran in>.
 * Shared state: <none | names the DB/port/account — run sequentially>.
 * Self-contained: creates + drops its own scratch state.
 * Run: <command>
 */
```

---

## `probes/README.md` — the probe map

```md
# Probes — <plan name>

Sandbox installs in isolation: `<install command>`. Each probe creates and drops its
own scratch state.

| Probe | Question | Finding | Mode | Needs infra |
|---|---|---|---|---|
| `01-…` | <question> | F1 | live / synthetic | <yes/no> |
```
