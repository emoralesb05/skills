# Anti-patterns

Named failure modes, each with a worked example. The examples are illustrative and their
numbers are made up; the failure modes are the point. They are here because an
abstract rubric ("be adversarial", "state your gaps") does not catch any of them — a
plan can satisfy every rubric line and still fail in one of these ways.

Cite them by name in a plan's coverage gaps when one applies.

---

## 1. Sizing against a constraint that does not bind

**Example.** A file-upload plan is framed around objects too large for one request, with
a 100 MB trigger and a resumable multi-part protocol. A sweep of existing uploads then
measures the largest at **6 MB** and **zero** above 100 MB.

**Why it was invisible.** The design was coherent, the mechanism was correct, and every
review of it asked whether the solution worked — never whether the problem existed at
the stated size. The real drivers turned out to be different ones entirely.

**Rule.** Before designing for a constraint, **measure it**. The first probe on any
scaling plan is the one that measures the current distribution. A plan that names its
trigger without measuring the distance to it is asserting, not planning.

---

## 2. Gating on a predicted number

**Example.** A cap on result size is enforced with a query planner's row estimate. On a
filter over a computed value, the planner estimates 20 rows and the query returns 20,000:
**1,000× low**. The cap both admits queries it should reject and rejects cheap ones.

**Why it was invisible.** The estimate is exact on ordinary shapes, which is what every
manual test used. Its failure mode needs an adversarial predicate to surface.

**Rule.** A budget enforced against a **prediction** gates on a number the system is
free to be wrong about. Count what actually arrived. When a predicted bound is the only
option, probe it adversarially — the ordinary case tells you nothing.

---

## 3. Approximation validated at the wrong scale

**Example.** An approximate distinct-count is assumed adequate. Measured, it is **20% wrong
at 1,000 distinct values**, precisely the range where the product's numbers live, while
the exact count takes a few milliseconds.

**Why it was invisible.** The function's published accuracy is excellent at large
cardinality, which is where every benchmark reports it.

**Rule.** Measure an approximation's error **at your data's scale**, not at the
benchmark's. And measure the exact alternative's cost before assuming you need the
approximation.

---

## 4. The suite that scores its own blindness

**Example.** An eval suite scores **0.98** on a search feature that never returns anything
past the first page. The one scorer that would catch this skips the source the failure
occurs on.

**Why it was invisible.** A high score reads as a passing result. Nothing in the output
distinguished "the behavior is correct" from "no scorer looked at the behavior."

**Rule.** Score the scorers. For any eval backing a finding, state **what the suite
cannot see** — which cases no scorer covers, which sources it skips. A pass rate
without a coverage statement is a number without a denominator. See also
[verification.md](./verification.md) § Synthetic optimism.

---

## 5. Silent capability loss

**Example.** Parallel review workers run in a fresh worktree with no installed
dependencies. They silently fall back to static reading, with no execution and no error,
and the run publishes as `complete`, disclosing the degradation only in prose nobody reads.

**Why it was invisible.** Every layer succeeded at what it checked. The run had outputs,
the outputs were well-formed, the status was `complete`. The missing capability was not
represented anywhere in the contract.

**Rule.** **Assert the capability before the run, and record it in the output.** A probe
that can silently degrade to a weaker check must state which mode it ran in. "Ran in
static mode" as a recorded field is a finding; the same fact in a prose footnote is not.

---

## 6. The reversal that stayed prose

**Example.** A plan generates its API client at build time. Later probes show that schemas
change between builds, so the plan switches to discovering them at runtime. The reversal
is recorded in an index header paragraph, not as a status transition on the finding that
had backed the original approach.

**Why it was invisible.** The research file still read as a flat list of confident
present-tense claims, one of which the plan's own later work had disproved. A reader
starting from `RESEARCH.md` would take the reversed finding at face value.

**Rule.** A reversal is a **state transition on a finding**, not a narrative update.
Record it per [finding-lifecycle.md](./finding-lifecycle.md) § `REVERSED`, including why
the original conclusion looked right. Prose in a header is where reversals go to die.

---

## 7. Provenance-free measurement

**Example.** Findings cite production sweeps by date ("measured 2026-03-10") against a
codebase merging daily, with no commit recorded. Months later there is no way to tell
which measurements still describe the system.

**Why it was invisible.** Every finding looks equally current. The plan's `Last updated`
line describes the document, not the evidence.

**Rule.** A measurement is evidence **about a commit** — record the SHA. A production
number that no commit governs gets a **re-measure trigger** instead
(`sweep 2026-03-10 — re-measure by 2026-06-10`). See
[finding-lifecycle.md](./finding-lifecycle.md) § Provenance and staleness.

---

## 8. The README as archive

**Example.** A plan README grows to hundreds of lines of DDL, function signatures and an
inline decisions log, and opens with a status blockquote longer than most READMEs.

**Why it was invisible.** Every addition was individually justified — each was true,
relevant, and hard-won. The cost is paid by a reader who never arrives.

**Rule.** Two layers, and the subject test decides. See
[readme-standard.md](./readme-standard.md).

---

## 9. Inventing what was already solved — and its mirror

**Example.** Two failures that look opposite and share a cause: nobody looked.

A mechanism gets designed from first principles when a standard, a spec, or a mature
library already solves it — and the plan then rediscovers that library's known failure
modes one probe at a time, at full price. The mirror: a standard gets adopted because it
is the standard, without checking it against the measured constraint — the plan inherits
a design sized for someone else's problem. § 1 and § 3 are both special cases of this
one.

**Why it was invisible.** Both read as diligence. First-principles design looks rigorous;
adopting a standard looks prudent. Neither shows whether a search happened, because a
search that didn't happen leaves no trace in the document.

**Rule.** For any non-trivial mechanism, **record the search as a finding** — what you
looked at in the repo, what you looked at outside it, what you found, and why you are or
aren't adopting it, with sources. A plan whose research file contains no external
citation for a solved-looking problem has almost certainly not looked. And when you do
adopt something, check it against your own measured numbers first; inheriting a design
is inheriting its assumptions.

---

## 10. The checker that reported success because it saw nothing

**Example.** A checker is written against one finding format and tested on fixtures written
to that same format. Run against real plans that put the tag on the heading or use a
different ID prefix, it parses **zero** findings, reports `0/0 stamped`, and **passes**.

**Why it was invisible.** The box was green, and green reads as clean. Only a plan whose
true state is known independently exposes it: one with dozens of measured findings and no
SHA stamps should fail loudly, and the checker reports it as fine.

**Rule.** **A checker that cannot see must fail, not pass.** Any check whose scope can
collapse to zero — no findings parsed, no files matched, no tests collected — states that
explicitly and fails. `0/0` is never a pass. This is § 5 wearing a different hat: the
degraded run that still reports success. Tools built against their own fixtures inherit
the fixtures' assumptions, so the first run against real input is a test of the *tool*,
not of the input.
