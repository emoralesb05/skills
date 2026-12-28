# The README standard — the human layer

A plan directory has **two layers**, and they have different readers.

| Layer | File(s) | Reader | Job |
|---|---|---|---|
| **Human** | `README.md` | a person deciding whether this is the right thing to build, and whether it can work | orient in one sitting |
| **Agent** | `ARCHITECTURE.md`, `RESEARCH.md`, `DECISIONS.md`, `probes/` | an agent or an engineer already committed to the work | resolve any detail without re-deriving it |

The README is the front door, not the archive. Everything it holds back is one link
away — the standard moves detail *down*, it never deletes it.

## The subject test

The single rule that decides every sentence:

> **If a sentence's grammatical subject is a finding ID, a function, a table, a
> column, or a file path, it belongs below the README.**

"F12 measured the planner estimate 1,000× low on a computed filter" is an
agent-layer sentence — its subject is a finding. "We can't predict result size
before running a query, so the budget counts rows as they arrive" is the same fact
as a README sentence. Write the second; link the first.

## Shape

```md
# <Plan name> — <one clause a non-author understands>

> **Status:** <ladder marker> — <one sentence, ≤40 words>
> **Owner:** <name or TBD>
> **Drafted:** <date> · **Last updated:** <date> (<what changed, one clause>)
> **Scope:** <one line — what this owns, and what it explicitly doesn't>
> **Start here:** <2–4 files, names only — a plan that can't say where to begin isn't ready>
> **Detail:** [ARCHITECTURE](./ARCHITECTURE.md) · [RESEARCH](./RESEARCH.md) · [DECISIONS](./DECISIONS.md) · [probes](./probes/README.md)
> **Related:** <sibling plans>
> **Changing this:** once approved, a person approves every change first. Don't edit it to match the code.
> **Approved at:** `<sha>` (only once building starts)

## What this is and why
## Goals and how we measure them
## How it fits together
## What we decided
## What it depends on
## What we don't know yet
## Where the detail lives
```

Sections in that order. Drop any the work doesn't need; never add a section that
exists to hold detail the subject test just moved out.

The `Changing this:` line is for agents that build from the plan without this skill. Keep it.

### Section rules

**What this is and why** — plain language, ≤300 words. The problem a person
outside the plan would recognize. Name at most three drivers. One number each,
where a number is the whole argument ("4 in 10 searches
return nothing") — the measurement's provenance goes in `RESEARCH.md`.

**Goals and how we measure them** — the acceptance criteria as a table: ID (`AC1`), what must be
true, how it is measured, and where it stands today.

**How it fits together** — the whole architecture in plain language: the main parts, what each is
responsible for, and how work or data moves between them. A diagram image helps. Interfaces, schema
and paths are `ARCHITECTURE.md`'s.

**What we decided** — one line per fork: the decision, a ✅, and a link to the
finding that settled it. Not the evidence, not the counter-argument, not the probe
output. A reader who wants the reasoning follows the link.

**What it depends on** — a table: what the design needs, which part needs it, whether it is
confirmed, and what happens if it isn't true. Include parts of this design that need each other.
This is where feasibility shows. It isn't a work order: no pull requests, sizes or dates.

**What we don't know yet** — the coverage gaps, in prose a person can act on: what's
unvalidated, what input we lack, what's build-gated. This section is load-bearing —
honesty about blind spots is the reason anyone trusts the rest.

**Where the detail lives** — the link map. Two lines.

## Caps

| Thing | Cap | Why |
|---|---|---|
| Total | ~150 lines | past this, nobody reads it end to end |
| Status blockquote | ≤120 words | it is a header, not an abstract |
| `Status:` sentence | ≤40 words | it appears verbatim in the index table |
| Fenced code blocks | **0** | code is mechanism; mechanism is `ARCHITECTURE.md` |
| Tables | ≤4 | goals, decisions, dependencies, and at most one evidence summary |

**`assets/gate.mjs` enforces these**, so treat them as limits rather than suggestions:
150 lines, zero fenced blocks, a 120-word status header. The judgment they stand in for
is real — a 130-line README that reads like a spec sheet has failed the intent while
passing the count — but the numbers themselves are checked, and a plan over them does not
reach Ready, unless a written project format requires it (`SKILL.md` explains waived boxes). Move content down rather than arguing with the cap.

A flat `<name>.md` plan has no lower layer, so its code blocks aren't counted. The line and
header caps still apply: a flat plan that outgrows them should become a directory.

## Banned from the README

- Function signatures, DDL, SQL, JSON payloads, config snippets.
- Finding IDs as sentence subjects (`F39 measured…`). As a trailing citation
  (`… — measured, F39`) they are fine and encouraged.
- File-path sweeps and call-site counts ("12 server + 9 frontend sites").
- Per-decision evidence dumps — the counter-argument, the refuted alternative, the
  probe that settled it.
- The decisions log. It goes in `DECISIONS.md`, which exists so the README doesn't
  grow one.
- An `Engineer profile` paragraph. Compress to `Start here:` plus file names; the
  skills-and-context detail is `ARCHITECTURE.md`'s opening.

## Observed failure modes

Common ways a README outgrows the human layer (sizes are illustrative):

| Symptom | Seen as | Fix |
|---|---|---|
| Header as abstract | a status blockquote of several hundred words before the first heading | ≤120 words; the rest is `DECISIONS.md` and the `Last updated` clause |
| README as architecture doc | hundreds of lines carrying DDL, function signatures, and an implementation-technique section | move to `ARCHITECTURE.md` |
| README as decisions log | a long inline log and dozens of tables | move to `DECISIONS.md` |
| Evidence inlined per decision | every fork restating its probe result | one line + link per fork |
| `Engineer profile` as essay | a ~200-word line with parenthetical measurements | `Start here:` + file names |

The target shape is a README well under 100 lines that carries a TL;DR,
the decisions, the open decisions, the acceptance gate, and the coverage gaps.

## Migrating an existing README

Do it as a **move, never a rewrite** — the content is expensive and mostly correct.

1. Create the agent-layer files the content needs (`ARCHITECTURE.md`,
   `DECISIONS.md`); `RESEARCH.md` and `probes/` usually already exist.
2. Cut every block failing the subject test into the file that owns it. Cut, don't
   summarize — a moved paragraph keeps its evidence intact.
3. Leave a one-line replacement plus a link at each cut site.
4. Compress the status header to the cap; the displaced narrative becomes
   `DECISIONS.md` entries with dates.
5. Verify the plan still reads as complete from the README alone at the altitude of
   "should we do this, and can it work" — if a decision now looks unmotivated,
   its one-line replacement is too thin, not the split.

Rewriting loses findings. A migration that drops a measured result to hit a line cap
has made the plan worse, not shorter.
