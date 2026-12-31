# Plan authoring — the standard

The bar and shape for **research-backed plans** — design docs that resolve their own
decisions with evidence so an engineer who didn't write one can plan and build it
without re-deciding or re-researching. Project-agnostic; project specifics (where
plans live, the index/spine docs, the eval harness, the exemplar) come from the
project's own plan-authoring / conventions doc when it has one.

A plan earns **"Ready"** when it meets the rubric below.

This doc owns the **rubric, the shape, and the method**. Four companions own the
details, and are the source of truth for them — do not restate or fork their rules here:

| Companion | Owns |
|---|---|
| [`readme-standard.md`](./readme-standard.md) | the human layer: README shape, header, caps, the subject test |
| [`finding-lifecycle.md`](./finding-lifecycle.md) | finding IDs, status transitions, reversals, provenance and staleness |
| [`verification.md`](./verification.md) | blind checks, the three verdicts, synthetic→real correction |
| [`anti-patterns.md`](./anti-patterns.md) | named failure modes, each with a measurement |

## Where plans live

Where the project's standards say design docs, RFCs or plans go. If they don't say, the
existing plans directory, commonly `.docs/plans/`, `docs/plans/` or `plans/`. If there is
none, default to `docs/plans/`. The rest of this doc says
`<plans>/` for it.

## Three shapes

| Shape | When | Files |
|---|---|---|
| **Flat** `<name>.md` | small/clear work, little empirical risk | one file |
| **Directory** `<name>/` | design forks to resolve or empirical risk | `README.md` (+ `ARCHITECTURE.md`, `RESEARCH.md`, `DECISIONS.md`, `probes/`, `evals/` as needed) |
| **Family** `<name>/` | one idea that needs several plans | a family `README.md`, one `BRIEF.md`, and a plan folder for each |

```
<plans>/<name>/
├── BRIEF.md          # the goal, who it is for, what is out of scope (when there is one)
├── README.md         # the human layer — see readme-standard.md
├── ARCHITECTURE.md   # mechanism: schema/DDL, write + read paths, touchpoints
├── RESEARCH.md       # empirical backing: findings + probe→finding map + coverage gaps
├── DECISIONS.md      # the dated decision log, including reversals
├── IMPLEMENTATION.md # how the work is split; written later, and not part of the plan
├── probes/           # numbered runnable experiments + shared/ fixtures + self-contained sandbox + README map
└── evals/            # real-data evals (via the project's eval harness, if it has one)
```

Never pre-create empty files. Add `ARCHITECTURE.md` only when the design outgrows the
README; `RESEARCH.md`/`probes/` only when claims need evidence; `DECISIONS.md` when the
plan has enough resolved forks that the README's decision list stops being scannable;
`evals/` only when a claim needs **real-data** validation. Scaffold each from the
skill's `assets/templates.md`.

## Families of plans

One idea can need several plans. Keep them together, with one page a person can read to understand
all of them:

```
<plans>/<family>/
├── BRIEF.md     # one brief for the whole idea
├── README.md    # the family page, for people
├── <plan-a>/    # each a normal plan, with its own README.md and agent layer
└── <plan-b>/
```

**Start with one plan.** Split it when a part has its own questions and could be approved, built or
dropped without the others. Don't split by layer, by team or by pull request. Existing plans that
turn out to belong together can become a family without moving: put the family page where the project's
plans live, and link to them.

- **The family page** says what the whole thing is, shows a diagram of the plans and what each gives the
  others, lists what needs the person's decision anywhere in the family, and gives each plan one row: the
  question it answers, what it owns, and its status. Same caps as any README. Template:
  [`assets/templates.md`](../assets/templates.md).
- **Every decision has one owner.** A decision that several plans rely on goes on the family page. Any other
  belongs to one plan, and the rest link to it. Never restate it: two copies drift apart. An open call from
  one plan appears on the family page only while it needs the person, linked to its plan.
- **Criteria belong to the plans.** The family page says how the whole is judged and links to their IDs.
- **What one plan gives another is a dependency**, listed on both sides, and confirmed or not like any other.
- **Moving something between plans** is one change: move it, leave a pointer at the old place, and update
  the family page and every plan that relied on it.
- **Approval:** the person approves the brief and the family page. After that, each plan needs them only for its
  own *What needs your decision* and its merge.
- **The gate and audit** run on each plan, then once on the family folder for its page, links and shared
  decisions. An open call holds back the plans that depend on it, not the rest.
- **One level.** A family inside a family means the idea is really two.

An agent working on one plan reads the family page and that plan, not the whole family.

## Two layers

A plan directory has two readers, and conflating them is the most common way a good
plan becomes unread.

- **`README.md` is the human layer**, with the brief: a diagram, the calls only a person can make,
  and enough to judge whether this is the right thing to build and whether it can work.
- **Everything else is the agent layer** — an agent or an engineer already committed,
  who needs any detail resolvable without re-deriving it.

The rule that decides every sentence: **if its grammatical subject is a finding ID, a
function, a table, a column, or a file path, it belongs below the README.** Detail is
moved down, never deleted. Full spec, caps, header shape, and the migration procedure
for an over-grown README: [`readme-standard.md`](./readme-standard.md).

## The header

Every plan opens with the status header. [`readme-standard.md`](./readme-standard.md)
is the source of truth for its exact shape and word caps.

Two rules the rubric enforces regardless of shape: the header states a **status from
the ladder below**, and its `Start here:` line **names the files to read first** — a
plan that can't tell you where to begin isn't ready.

## Status ladder

`Placeholder` (problem + open questions, nothing to build from yet) → `🔬 Researched` (probes
run, structure decided) → `📋 Plan` (design written, decisions made) →
`✅ Ready` (rubric met) → `🏗️ Building` (approved, work started) → `🚢 Shipped` (outcome recorded).

`Building` and `Shipped` need `Approved at: <sha>` in the header. The gate checks that the plan was
Ready at that commit, and compares its evidence there instead of at the current head. A finding
measured after that commit is compared with the current code, like any other.

Status is **recomputed, not defended**. A plan that was Ready can regress when a
finding goes stale or gets reversed; say so plainly rather than protecting the badge.

## The rubric — what "Ready" means (the gate)

0. **Respects the project's principles (its *constitution*) and its existing
   practice.** The project's architecture/convention docs (e.g. a `CLAUDE.md`, an
   `architecture/` folder) constrain every plan — read them first. A plan that
   contradicts them isn't ready; a genuinely new project-wide pattern requires updating
   those docs *first*, not smuggling it into a plan. Beyond the written docs, follow
   what the repo actually does: the sibling module solving the same shape of problem,
   the existing helper, the naming and file layout, the lint and type settings. Adding a
   second way to do something the repo already does once is adding a pattern — justify
   it or adopt the existing one.
0b. **Checks prior art before inventing.** For any non-trivial mechanism, establish
   whether it is already solved — in this repo, in a standard or spec, or in a mature
   library — and record what you found and why you are or aren't adopting it. Cite
   sources; an unsourced "the standard approach is X" is `asserted`, not `decided`.
   Novelty is a cost the plan has to justify, and reinventing a solved problem is the
   most expensive way to discover its known failure modes. Equally: a standard adopted
   without checking it fits the measured constraint is cargo-culting — see
   [`anti-patterns.md`](./anti-patterns.md) § 9.
1. **Decisions resolved, not forked.** Every design fork carries a ✅ + a link to the
   finding that settled it. No open question survives in a Ready plan (those live in
   `Placeholder` plans).
2. **Claims backed by reproducible probes.** Each empirical assertion maps to a
   numbered probe; findings are labeled (`F1`, `F2`, …) with a probe→finding map, and
   each is tagged **measured / decided / asserted / build-gated** so a reader knows its
   weight. Record shape: [`finding-lifecycle.md`](./finding-lifecycle.md).
3. **Evidence is current.** Every `measured` finding carries the **snapshot identity** it
   was gathered at — the commit SHA, or `<sha>+<diffHash12>` when it was measured against
   an uncommitted tree — and its probe declares the paths it `Touches:`, so currency can
   actually be computed. A production number no commit governs carries a dated
   re-measure trigger instead.
   **No Ready stamp while a `STALE` finding backs a load-bearing decision** — re-run it
   or move the decision to the coverage gaps.
4. **Load-bearing findings survive a blind check.** Findings that back a resolved fork,
   appear in the acceptance gate, or reverse an earlier finding go through the check in
   [`verification.md`](./verification.md). An `inconclusive` verdict retags the finding
   `asserted` and surfaces it in the coverage gaps — it does not pass silently.
5. **Honest coverage gaps.** A "what this does NOT validate" section — the inputs you
   lack, what's build-gated, what the eval suite cannot see. Hiding blind spots is the
   fastest way to lose trust.
6. **Synthetic → real.** Synthetic probes establish soundness; **real-data evals correct
   the optimism** (a synthetic precision/recall routinely drops when checked against real
   data — record both numbers and the delta). If a claim can be checked against real
   data, it must be.
7. **History is legible.** Superseded and reversed findings keep their IDs and record
   what replaced them and why the original looked right. A reversal recorded only as
   header prose fails this gate — see [`anti-patterns.md`](./anti-patterns.md) § 6.
8. **Goals have metrics.** Each goal says how it is measured, where it stands today and what
   counts as met (not "it should be faster"). Each criterion has a stable ID (`AC1`, `AC2`, …)
   that is never renumbered or reused, so issues, tests and reviews can point at it, and some part
   of the architecture meets it. An unknown baseline is a coverage gap, not a guess.
8b. **Dependencies mapped, feasibility shown.** Everything the design needs is listed: outside
   services, access, data, decisions by other people, and the parts that need each other. Each
   says whether it is confirmed, with the finding, or still open and what falls if it isn't true.
   The hardest criterion has evidence that it can be met within the constraints.
   Where the design uses something metered or limited, it says who pays, what drives the meter, and
   how much a normal day and a catch-up after an outage use. That matters most when a customer pays.
8c. **The plan is about the system, not the schedule.** No pull requests, order of work, sizes,
   estimates, dates or staffing, unless the project's own template requires them. "Search needs the
   index" is a dependency and belongs here. "Build the index first, two days" doesn't.
   A deadline the person set is a constraint, and stays.
9. **Registered + cross-linked.** The registration step below completed, or its failure
   recorded in the plan.
10. **A person can approve it from the README.** The diagram and *What needs your decision* are there,
    and no choice about cost, access, what users see or what is hard to undo sits only in the agent layer.

## The probe / research method

- **Hypothesis-driven.** Each probe answers one labeled question; its header states the
  question, the pass criterion **as a positive observation**, and what fail means.
- **Measure the constraint before designing for it.** The first probe on any scaling or
  performance plan measures the current distribution. See
  [`anti-patterns.md`](./anti-patterns.md) § 1.
- **Start with the claim that could end the plan.** Order probes by how much falls if the claim
  is false and how cheap it is to check. An afternoon of comparison is wasted when a one-minute
  probe would have removed the option.
- **Include the simplest option.** Test the boring one, including what the project already runs,
  under the same conditions as the interesting one.
- **Search before you build.** Before designing a mechanism, look outward: the repo's
  own prior solutions first, then standards, specs, and established libraries. Read what
  their documented failure modes are — that is knowledge you would otherwise pay for in
  probes. Record the search itself as a finding (`decided`, with sources), so the next
  reader knows it happened and doesn't repeat it.
- **Assert capability, don't assume it.** A probe that can silently degrade to a weaker
  check (missing dependency, absent fixture, unreachable service) must detect that and
  record which mode it ran in. A degraded run that reports success is worse than a
  failed one — § 5.
- **Self-contained + reproducible.** A `probes/` sandbox installs in isolation (e.g.
  `pnpm install --ignore-workspace`); probes are numbered, create + drop their own
  scratch state, and gitignore dependencies. `probes/README.md` carries a
  probe → question → finding → needs-infra table.
- **Real-data evals** go through the project's eval harness when a claim needs real
  data; keep them out of the shipped test suite (a separate config/script). State what
  the suite **cannot** see alongside its score — § 4.
- **Parallelize, except on shared state.** Independent probes run concurrently. Probes
  touching the same database, migrations, ports, or external accounts run
  **sequentially** — colliding probes produce confident wrong numbers.
- **Adversarial + honest.** Try to refute each finding; let real data correct synthetic
  optimism; record the correction. Distinguish *can't-prove-here* (needs an input) from
  *build-gated* (needs the implementation) from *decided*.
- **Know when to stop.** When the remaining unknowns need an input you lack or the build
  itself, more synthetic probing has diminishing returns — say so and stop. Two
  consecutive probe rounds that change no decision is the signal.

## Registration is a publish step

Registering the plan in the project's spine docs (index / ownership / rollout) and
adding reciprocal `Related` links is the plan's **publish**, and it is where partial
failure hides: the plan looks finished, but nothing points at it.

Treat it as one terminal step that always runs, and always reports:

1. Add or update the plan's row in every spine doc the project keeps.
2. Add reciprocal `Related` links to every sibling it depends on, coordinates file
   edits with, or supersedes — both directions, or neither counts.
3. Verify relative links resolve, and that the README, `RESEARCH.md`, `DECISIONS.md`,
   and `probes/README.md` agree on the plan's status and decisions.
4. If any leg fails or can't be completed, **record the gap in the plan itself** and
   report it. A registration gap named in the coverage gaps is recoverable; a silent
   one means the next person re-plans work that already exists.

## Project specialization

A project may keep its own plan-authoring / conventions doc in `<plans>/` that pins the
specifics: the exact plans directory, its index/ownership/rollout spine docs, its eval
harness command, and its **reference exemplar** (the most complete existing plan — read
it before authoring a substantial one). Detect and follow it; this doc is the
methodology it specializes.
