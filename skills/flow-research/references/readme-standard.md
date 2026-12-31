# The README standard — the human layer

A plan directory has **two layers**, and they have different readers.

| Layer | File(s) | Reader | Job |
|---|---|---|---|
| **Human** | `BRIEF.md`, `README.md` | a person deciding whether this is the right thing to build, and whether it can work | see it in a diagram, make the calls only they can make, in about five minutes |
| **Agent** | `ARCHITECTURE.md`, `RESEARCH.md`, `DECISIONS.md`, `IMPLEMENTATION.md`, `probes/` | an agent or an engineer already committed to the work | resolve any detail without re-deriving it |

**The person approves the human layer, not every line below it.** What makes that safe is that the
agent layer was audited, and that anything in it a person should decide was brought up to the
README. An agent-layer choice that changes what users get, what it costs, who can see what, or what is
hard to undo has to appear there. Leaving it below is hiding it.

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
## What needs your decision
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

**What needs your decision** — a table: the call in plain words, what you recommend, and what
changes if they choose otherwise. Only calls a person has to make: the goal, cost, what users see,
access to data, and anything hard to undo. At most five open at once. When there are none, write "Nothing.
The rest was settled by evidence." When evidence settled the design but using it costs someone money,
the design is decided and the cost is still a call: say who pays and roughly how much. A made call moves to *What we decided* with who made it.

**How it fits together** — starts with a diagram, in Mermaid so that it renders on GitHub and can be
edited, or an image. Then the architecture in plain language: the main parts, what each is
responsible for, and how work or data moves between them. Interfaces, schema and paths are
`ARCHITECTURE.md`'s. See *Diagrams* below.

**What we decided** — the decisions that shape the product, its cost or its risk, about seven at
most. The rest go under `## Current decisions` in `DECISIONS.md`, and the gate checks their evidence
too. One line each: the decision, a ✅, and who made it or a link to the
finding that settled it. Not the evidence, not the counter-argument, not the probe
output. A reader who wants the reasoning follows the link.

**What it depends on** — a table: what the design needs, which part needs it, whether it is
confirmed, and what happens if it isn't true. Include parts of this design that need each other.
This is where feasibility shows. It isn't a work order: no pull requests, sizes or dates.

**What we don't know yet** — the coverage gaps, in prose a person can act on: what's
unvalidated, what input we lack, what's build-gated. This section is load-bearing —
honesty about blind spots is the reason anyone trusts the rest.

**Where the detail lives** — the link map. Two lines.

## Diagrams

A person should get the idea from the diagrams and headings alone. Pick by the question it answers:

| Question | Diagram |
|---|---|
| What are the parts, and what talks to what? | Boxes and arrows (`flowchart`) |
| What happens, in what order, between whom? | `sequenceDiagram` |
| What states can it be in? | `stateDiagram-v2` |
| What changes from today? | Two small flowcharts, today and after |
| How do several plans relate? | A box per plan, with what one gives another on the arrow |

- One question per diagram, and about ten boxes at most. Split it, or leave detail to `ARCHITECTURE.md`.
- Label boxes with what they do in the reader's words, not with file, table or function names.
- Label an arrow when what moves along it isn't obvious.
- Write one sentence under it that says what to notice.
- One or two in a README. A third usually means the page is doing two jobs.

## Caps

| Thing | Cap | Why |
|---|---|---|
| Total | 1,000 words and ~150 lines, diagrams aside | about five minutes. Lines alone don't work: long table rows fit thousands of words into 150 of them |
| A table row | 60 words | a row is a line to scan, not a paragraph |
| Diagrams | at least one | the quickest way in |
| Status blockquote | ≤120 words | it is a header, not an abstract |
| `Status:` sentence | ≤40 words | it appears verbatim in the index table |
| Fenced code blocks, except Mermaid | **0** | code is mechanism; mechanism is `ARCHITECTURE.md` |
| Tables | ≤5 | your decisions, goals, decisions made, dependencies, and at most one evidence summary |

**`assets/gate.mjs` enforces these**, so treat them as limits rather than suggestions:
1,000 words, 150 lines, 60 words a table row, one diagram, no code blocks, a 120-word status header. The judgment they stand in for
is real — a 130-line README that reads like a spec sheet has failed the intent while
passing the count — but the numbers themselves are checked, and a plan over them does not
reach Ready, unless a written project format requires it (`SKILL.md` explains waived boxes). Move content down rather than arguing with the cap.

A flat `<name>.md` plan has no lower layer, so its code blocks aren't counted. The line and
header caps still apply, the others don't: a flat plan that outgrows them should become a directory.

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
| Decision table as archive | dozens of settled decisions, each a paragraph in one cell | keep about seven; the rest go to `DECISIONS.md` |
| A call buried | a choice only the owner can make, found in row 23 | *What needs your decision* |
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
