# Finding lifecycle

A plan is not written once. It is advanced across weeks or months, and its findings
accumulate, get refined, go out of date, and sometimes get **reversed** by a later
probe. This reference keeps that history legible without turning `RESEARCH.md` into a
tracking system.

The failure it prevents: a plan whose research reads as a flat list of confident
present-tense claims, some of which were disproved by its own later work, with the
reversal surviving only as a sentence in a status header.

## The finding record

Every finding in `RESEARCH.md` carries:

- **ID** — `F1`, `F2`, … in one sequence per plan. (`H`/`G`/`D` prefixes are fine if
  the plan already uses them; the rule is one stable namespace, not a specific letter.)
- **Claim** — one line, falsifiable.
- **Tag** — `measured` · `decided` · `asserted` · `build-gated`. The reader's weight.
- **Probe** — the numbered probe or eval that produced it, or `—` for `decided`.
- **Provenance** — the snapshot identity and date the evidence was gathered at: the
  commit SHA when the tree was clean, `<sha>+<diffHash12>` when it was not.
- **Status** — `LIVE` · `STALE` · `SUPERSEDED` · `REVERSED` · `RETIRED`.

The header line format:

```md
### F39 — the new search index returns the same results as the current query
> `probe 14` · **measured** · `a1b2c3d` · 2026-03-10 · **LIVE**
```

Tag describes *how much weight the evidence carries*. Status describes *whether it
still applies*. They move independently: a `measured` finding can be `STALE`, and a
`decided` one can be `REVERSED`.

## Keep a finding short

A finding is the claim, the number, what would have refuted it and how to rerun it: about 300 words at
most. Agents load `RESEARCH.md` whole, and one that no longer fits stops being used.

- Raw output and long run histories go in `evidence/`, linked from the finding.
- A second claim is a second finding.
- When one is replaced, cut it to its claim, why it looked right, and what replaced it. Git has the rest.

## Stable IDs

- **Preserve an ID** when the claim's wording, probe, tag, or status changes.
- **Never renumber** to make a sequence contiguous. Gaps are free; renumbering breaks
  every citation in the README, the sibling plans, and the index.
- New findings take the next number, always — including a finding that replaces one.
- Do not introduce a second ID taxonomy mid-plan.

Acceptance criteria follow the same rules with their own prefix, `AC1`, `AC2`, …, and live in one
table in the README. They are not findings, so don't write them as headings.

The README and `DECISIONS.md` cite these IDs. Renumbering is the one edit that
silently corrupts the whole directory.

## Status transitions

**`LIVE`** — current, and the evidence still applies at the current head.

**`STALE`** — the evidence was real but the code it measured has moved. See
*Provenance and staleness* below. A `STALE` finding is not wrong; it is **unverified
at the current head**, and it cannot back a `✅ Ready` gate until re-run.

**`SUPERSEDED`** — a later finding covers the same question more precisely, or two
findings merged. Keep the earlier ID, point it at the successor, and keep the successor
pointing back. Nothing is deleted.

```md
### F12 — most orders have fewer than 10 line items
> `probe 03` · **measured** · `9f8e7d6` · 2026-07-02 · **SUPERSEDED** by [F25](#f25)
```

**`REVERSED`** — a later probe showed the earlier conclusion **wrong**. This is the
transition that matters most and the one most often lost.

A reversal must record four things, in the finding itself:

1. what was concluded,
2. what reversed it, with its probe and provenance,
3. **why the first conclusion looked right** — the reasoning that made it plausible,
4. what else was built or decided on top of it before the reversal landed.

```md
### F21 — retrying failed webhooks immediately is enough
> `probe 08` · **measured** · `9f8e7d6` · 2026-07-02 · **REVERSED** by [F22](#f22)
>
> Held on a synthetic suite where every failure was a dropped connection and the second
> attempt succeeded. Replayed production failures (F22) showed most came from receivers
> that stay down for minutes. The synthetic failures never expressed a long outage, so
> the suite could not see it. The backoff queue exists because of this reversal.
```

Point 3 is not ceremony. A reversal whose original reasoning is deleted invites the
same wrong turn on the next plan; a reversal that keeps it is the most valuable
paragraph in the document.

**`RETIRED`** — the question stopped mattering (scope moved, the feature was cut). The
finding was never wrong; it is out of scope. Say which scope change retired it.

## Provenance and staleness

**A measurement is evidence about a plan snapshot, not about a codebase.** Record the
identity it was gathered at, and re-verify when the code the probe touches moves.

Usually that identity is a commit SHA. When the measurement was taken against an
**uncommitted** workspace — the common case mid-loop — a bare SHA overstates it: the
tree measured was not the tree that SHA names. Stamp those with a snapshot id,
`<sha>+<diffHash12>`, computed and published by
[`assets/snapshot.mjs`](../assets/snapshot.mjs). Committing the plan afterwards doesn't
stale them, as long as the measured files are unchanged and the record is committed too.

Concretely, when advancing a plan:

1. For each `measured` finding, diff the paths its probe touches between the recorded
   SHA and the current head.
2. If those paths changed materially, the finding is **`STALE`** — mark it, don't
   silently keep presenting it as `measured`. Commits that touch nothing the probe reads
   do **not** stale it; churn is not evidence of drift, and treating it that way trains
   people to ignore the marker.
3. Re-run the probe to restore `LIVE`, or state the staleness in the coverage gaps.

Production measurements (row counts, query timings, account counts) go stale on their
own clock, with no commit involved. Give them a **dated re-measure trigger** instead of a
SHA, in a form a checker can read:

```
> **measured** · production sweep 2026-03-10 — re-measure by 2026-06-10 · **LIVE**
```

`assets/gate.mjs` parses `re-measure by <YYYY-MM-DD>`, accepts the finding as legitimately
un-SHA'd, and fails it once the date passes. A trigger with no date is prose, and nothing
can enforce it.

The same goes for facts about the outside world: prices, limits, preview or beta status, a
vendor's roadmap. Link the primary source, tag it `decided`, and give it a re-measure date, sooner
for anything in preview:

```
> [pricing page](https://example.com/pricing) · **decided** · read 2026-03-10 — re-measure by 2026-06-10 · **LIVE**
```

The gate consequence: **no `✅ Ready` while a `STALE` finding backs a
load-bearing decision.** Either re-run it or move the decision to the coverage gaps.

## An unchanged section is not a validated one

The mirror of the staleness rule, and easier to get wrong.

When a plan is advanced, the sections nobody touched read exactly like the sections
that were just re-verified. There is no visual difference between "checked this pass
and still true" and "not looked at since March."

- Absence of a contradicting probe is **not** confirmation. Nothing ran.
- A section surviving several iterations untouched is weak evidence of correctness and
  strong evidence of **inattention** — it is where the plan's stale assumptions live.
- `Last updated` describes the plan, not the finding. Only the finding's own
  provenance line says when *it* was last true.

When advancing a plan, name in the changelog clause which findings you actually
re-verified this pass. "Re-ran F39, F45; F12 and F25 unverified since 2026-07" is an
honest header. "Last updated: today" over a wholly unexamined research file is not.

## Advancing a plan — the checklist

1. Load `RESEARCH.md`, `DECISIONS.md`, and the recorded provenance of every finding.
2. Recompute staleness against the current head; mark `STALE` before doing anything else.
3. Do the delta — deepen, resolve a fork, harden, audit.
4. For each finding the delta touches: update in place under its existing ID, or add a
   new one and set the old to `SUPERSEDED` / `REVERSED` with the required record.
5. Re-check the decisions that cited any changed finding. **A reversed finding does not
   automatically reverse the decision it backed** — the decision may survive on other
   evidence, but it has to be re-argued, not assumed.
6. Update the README's decision lines only where a decision actually changed. The README
   cites findings; it does not mirror them.
7. Bump `Last updated` with what changed and what was re-verified.
8. Re-apply the gate. A plan that was `✅ Ready` can regress — say so plainly
   rather than protecting the badge.

Step 8 is the one people skip. A plan whose status is defended rather than recomputed
is worth less than one that never claimed to be ready.
