# Ensemble research

Replaces the single-agent research pass with **parallel CLI workers** that investigate
the plan independently, then correlates their findings. Opt-in — most passes don't need
it.

The point is not more findings. It is **independence**: one agent researching a plan
inherits the plan's framing, and the framing is what hides
[anti-pattern § 1](./anti-patterns.md) (designing for a constraint nobody measured) and
[§ 4](./anti-patterns.md) (a suite that scores its own blindness). Workers that never
see each other's reasoning fail differently, and where they disagree the plan is weak.

## When it's worth it

- A **first full sweep** of a substantial plan — the broadest discovery, cheapest to
  parallelize.
- Before stamping `✅ Ready` on anything expensive.
- After a **reversal** — a plan that has been wrong once about a load-bearing claim.
- When the plan's decisions rest mostly on `decided` and `asserted` tags rather than
  measurements.

Not worth it for a targeted delta (one stale re-run, one fork), which is most passes.

## Running it

```bash
node <skill>/assets/ensemble.mjs <plan-dir> \
  [--selection all|claude|codex] [--claude-personas a,b] [--codex-personas a,b] \
  [--claude-replicas N] [--codex-replicas N] [--claude-model ID] [--codex-model ID] \
  [--timeout SECONDS] [--dry-run]
```

`assets/ensemble.mjs` owns the deterministic mechanics: preflight, snapshot and locked
worktree, dirty-state materialization, dependency recording, balanced assignment,
parallel launch, validation and retry, cleanup, and atomic publication.

`--dry-run` checks setup, materialization, and cleanup without launching workers or
publishing a run. It is preflight, never audit evidence.

**What the runner does not do is correlate.** Clustering, canonical tags, agreement, and
what reaches the plan are judgment, and a script guessing at them would be worse than an
agent reading the rules below. The runner publishes worker outputs and the manifest; you
correlate from them.

Everything from here down is the judgment the runner cannot encode.

## The shared baseline

**Every worker covers this, regardless of persona or lens.** A worker that reports only
inside its primary lens has not completed its brief.

- **The decisions and what holds them up.** Every resolved fork in the plan, and the
  evidence each actually rests on — not the evidence it cites.
- **Tag honesty.** For each claim, does its tag match its evidence? A `measured` tag
  with no runnable probe behind it is the single most common plan defect.
- **Staleness.** Which measurements predate the code they describe, and which production
  numbers are past their re-measure trigger.
- **The constitution.** The project's architecture/convention docs for the areas the
  plan touches. Open the doc and quote the line you say is contradicted; where no doc
  covers the pattern, say so and argue from how the rest of the repo does it, with call
  sites. Both are legitimate — a citation that doesn't survive being looked up is not.
- **Repo standards.** How this repository already solves the shape of problem the plan
  is solving — the sibling module, the existing helper, the lint rule, the naming and
  file layout. A plan that invents a second way to do something the repo already does
  once is adding a pattern, and that needs justifying, not assuming.
- **Prior art.** Whether the problem is already solved outside this repo — a standard, a
  spec, a well-worn library, a documented pattern with known failure modes. Cite the
  source. Novelty is a cost, not a feature.
- **The acceptance gate.** Is it *measurable*, and is the thing it measures the thing
  that matters?
- **Stated coverage gaps.** Is the plan's own "what this does NOT validate" complete, or
  are there blind spots it hasn't noticed?
- **[`anti-patterns.md`](./anti-patterns.md)** as an active checklist, not background
  reading.

## Topology

**Personas are posture, not identity.** Lenses set coverage. The two are independent,
and neither is ever derived from who wrote the plan.

### Persona: `empiricist`

- **Charge:** re-derive every load-bearing claim from a probe, or downgrade its tag.
- **Tag bar:** `measured` requires a probe that ran and produced a result you can quote.
  Reasoning, however sound, is `decided` — not evidence.
- **Speculation:** none. When you can't run something, name the specific input you'd
  need and file it as an open question.
- **Evidence:** the command, its output, the number.
- **Voice:** neutral, quantitative.

### Persona: `adversarial`

- **Charge:** hunt the case that breaks each claim — the scale the benchmark never hit,
  the source the scorer skipped, the fixture that never expressed the failing input.
- **Bar:** a *specific* input, state, scale, or ordering that fails. **Adversarial does
  not mean fabrication.** A concern whose only support is "this could theoretically
  break," with no path to break it, is dropped. A vague worry is not a finding.
- **Tag bar:** a refutation with no run behind it is `asserted`, not `measured`. Write
  the finding so that a probe *could* settle it.
- **Evidence:** name the input, the path that reaches it, and the observable result.
- **Voice:** direct. Attack the mechanism, not the author.

### Persona: `advocate`

- **Charge:** only plan-invalidating findings — something that makes the plan wrong to
  execute, or a decision it can't defend. Also: what is the plan **under-claiming**?
  What evidence does it already hold that it isn't using?
- **Bar:** report only what would change a decision, a tag, or whether a goal can be met. Omit nits;
  the other workers cover those.
- **Empty output is a signal, not a failure.** With no plan-invalidating finding on your
  surface, return an empty `findings` array and a `summary` confirming you covered the
  baseline and your lens.
- **Voice:** high-signal, short, grounded in the plan and the code.

**No worker inflates a tag to influence correlation.** Agreement is not correctness, and
the correlator assigns tags from evidence regardless — inflating only corrupts the
record.

### Lenses

| Lens | Primary question | Required passes |
|---|---|---|
| `constraint` | Is the problem real at the stated size? | Measure the current distribution before accepting any threshold, trigger, or ceiling the plan names. Compare what the plan assumes against what production shows. |
| `evidence` | Do claims map to probes, and are the tags honest? | Every `measured` claim traced to a runnable probe; every probe's pass criterion checked for being a positive observation; staleness recomputed; what no scorer or fixture can see. |
| `mechanism` | Does the design work, and does it fit the constitution? | The write and read paths end to end; the invariants that must hold; every architecture doc covering a touched area; where the design contradicts one. |
| `delivery` | Can this be built and run here, and what does it depend on? | Every outside service, permission, data source and decision the design needs, and whether each is confirmed; which parts need each other; whether existing data and users can move to it safely, including migrations, backfills and running old and new side by side; whether each goal is measurable and reachable within the constraints. |
| `prior-art` | Is this already solved, here or in the industry? | How the repo solves the same shape today (sibling modules, helpers, conventions); relevant standards, specs, and mature libraries, with their documented failure modes; what adopting one would cost against building. Cite sources — an unsourced "everyone does X" is `asserted`. |

**The lens is a coverage obligation, not a filter.** Workers report every candidate
finding they encounter, tagged with what it affects. The assigned lens only guarantees
which surface got a dedicated pass — a `delivery` worker that notices an unmeasured
constraint still reports it.

### Assignment

Defaults: `empiricist` on Claude and `adversarial` on Codex, one replica each → **2
workers**, one lens apiece. Bounds, enforced before launch and **failing rather than clamping**:
replicas `1..5` per persona per CLI, total workers ≤ 12.

Worker count is **per CLI: `personas.length x replicas`**, summed across selected CLIs.
The default is two workers against five lenses: `constraint` and `evidence` get a dedicated
pass, and the other three get baseline coverage only. The manifest records that, and so
should the report. Five dedicated passes need five workers, for example
`--claude-personas empiricist,adversarial,advocate --codex-personas empiricist,adversarial`
(3+2). Say what a larger run costs before launching it. **Lens assignment must be balanced**: no lens gets a second worker while another has had
none. The order carries no meaning — only the balance does — and the manifest records the
assignment. Persona and CLI don't constrain lens
assignment.

**Identity never routes or weights.** Workers get lenses and briefs by round-robin on
the topology alone. Personas describe posture, never a person; a lens is never an
imitation of a particular engineer's style. The correlator weights on evidence and
coverage, never on which CLI or persona produced a finding.

## Pinning, briefing, and launch

The runner materializes the plan's dirty state in the pinned worktree; a bare `HEAD`
checkout would audit the wrong document. It records dependency provisioning because a
worker that cannot execute is `degraded`, never `ok`. Existing findings are framed as
claims to reverify. Workers are read-only, their returned identity must match their
assignment, and invalid output gets one fresh retry.

A run can take half an hour: 15 minutes for each attempt (`--timeout`), and one retry. Start it
in the background, or give the shell a longer limit than that. Stopping the runner stops its
workers and removes the worktree.

Preflight fails rather than degrades. Each selected CLI must be on `PATH`, logged in
(`claude auth status` reporting `loggedIn: true`; `codex login status` exiting `0`), and
advertise every flag the launch depends on. Workers run on that existing login — no API
keys — and a logged-out CLI is refused before a worktree exists, not discovered as a run
of crashed workers.

Each brief carries [the shared baseline](#the-shared-baseline) and
[the topology](#topology) verbatim, plus in full any reference doc those sections link
to. A worker runs in the plan's worktree, where a link into this skill resolves to
nothing, and it cannot attest `baselineCovered` for a list it was never shown.

`baselineCovered: true` is the worker's own word that it examined every baseline item. It is
not proof, and it says nothing about whether the plan is right. An empty `findings` array
means a clean surface only when `baselineCovered` and `lensCovered` are both true.

Workers are isolated from the machine that launches them: no saved session
(`--no-session-persistence`; `--ephemeral`) and none of the user's config or rules
(`--safe-mode`; `--ignore-user-config --ignore-rules`). An audit that inherits one
engineer's local instructions is not independent of that engineer.

One gap: Codex reads a personal `AGENTS.md` from its home folder, usually
`~/.codex/AGENTS.md`, and those flags aren't documented to stop it. If the user has one,
say so before launching, and suggest moving it aside for the run or using `ensemble=claude`.

`complete` needs at least one executing `ok` worker. `degraded` preserves usable static
output but does not reverify the plan's probes. `aborted` means no usable output;
`stale` means the head moved.


## Correlation

Workers only discover candidates. The correlator owns clustering, canonical IDs, tags,
and what reaches the plan.

**1. Cluster by `claimKey`, then semantically.** First pass: group findings whose
`claimKey` slugs match exactly. Second pass: merge findings asserting the same thing
about the same subject for the same reason. Same file or same section is not enough.
Preserve materially different claims as separate candidates — averaging distinct claims
hides the specific one. Record every contributing `workerId` in `sources`.

**2. Assign canonical IDs.** Findings matching an existing plan finding keep that ID and
update it per [`finding-lifecycle.md`](./finding-lifecycle.md). Genuinely new ones take
the next number in the plan's sequence. Never renumber. Worker `localId` values (`W1`,
…) are internal traceability only and never surface in the plan.

**3. Assign the canonical tag from evidence, not vote count.** This is the rule
everything else depends on. Three workers agreeing on an unmeasured claim makes it
`asserted` — a widely-held assumption, which is precisely what the tag vocabulary exists
to mark. Only a probe with a result makes it `measured`. **Agreement never promotes a
tag.** Per-worker tags stay readable in the preserved outputs; the plan records canonical
values only.

**4. Verify the supporting evidence, not only the claim.** A worker's `evidence` string
is inherited into the plan's `RESEARCH.md` and becomes the plan's own justification —
and nothing else checks it. Before any evidence text is carried into a finding, confirm
it independently: run the command, open the file, check the symbol does what the bullet
says, open the doc a citation names. Strike what doesn't hold and say the finding stands
on the remainder. **A correct finding carrying one false supporting claim is how a plan
loses trust in all of it.**

**5. Agreement is discovery overlap only.** It says how many independent workers noticed
a thing, never how true it is, and it never modifies the canonical tag. Compute it
across **successful workers only** — rejected, failed, and degraded workers do not vote.
Apply in order; first match wins:

| Label | Definition |
|---|---|
| `unanimous` | All successful workers reported it. |
| `majority` | More than half, but not all. |
| `minority` | More than one, but not a majority. |
| `single` | Exactly one — including a run with only one successful worker. |
| `null` | No worker contributed it (orchestrator-derived only). |

| Successful workers | Reporters | `agreement` |
|---|---|---|
| 4 | 4 | `unanimous` |
| 4 | 3 | `majority` |
| 4 | 2 | `minority` |
| 4 | 1 | `single` |
| 3 | 2 | `majority` |
| 2 | 2 | `unanimous` |
| 2 | 1 | `single` |
| 1 | 1 | `single` |

Strictly count-based. A 2-of-4 finding is `minority`, **never** `single`. Implement the
comparison, not a heuristic.

**6. Record `lensCoverage`** per finding — which primary lenses surfaced it — and for the
run: which of the five lenses had at least one successful primary worker, and which got
baseline coverage only. Incomplete lens coverage is disclosed, not a veto.

**7. Empty output is coverage, not validation.** A worker returning no findings means
"nothing on this surface," and only when its `summary` confirms it covered the baseline
and its lens. It is never evidence the plan is sound there. An empty return from a
`degraded` worker is worth nothing at all.

**8. Treat disagreement as its own finding.** Where workers reach incompatible
conclusions from the same plan, the plan is ambiguous or its evidence is too thin to
constrain a reader. Record it as an open question rather than taking a majority. This is
the ensemble's most valuable output, and where it differs most from a review ensemble —
there, agreement is the goal.

**9. Adversarial-only claims stay open** until a probe verifies them. A refutation with
no run behind it is a hypothesis, not a finding.

## Publish

Each execution gets a collision-resistant, immutable directory under
`.research-runs/<headSha>/<runId>/`; staging directories are ignored and publication is
an atomic rename. The runner cleans up first, validates `run.json`, and publishes the
raw usable reports as `worker-outputs.json`. Aborted and stale runs have
`workerOutputs: null`. Validation failures remain staged for inspection. See the
[`run-manifest` schema](../assets/run-manifest.schema.json).

Correlation happens after publication. Verify and merge candidates directly into the
plan documents, then cite the immutable run directory; there is no second correlated
ledger inside the run to mutate or reconcile.

**Commit the published records with the plan.** A `<sha>+<diffHash12>` stamp is only valid
while its record exists, so in a clone without `.research-runs/` the gate fails and the
findings have to be measured again. Ignore only the working folders, `.research-runs/**/.tmp-*`
and `.research-runs/**/.wt-*`. If the team keeps the whole folder out of git, say that the
stamps verify in this checkout only. An ensemble record holds the workers' raw logs, so check
them for anything that shouldn't be in the repository before committing.

**`ensemble` with `audit`.** The authored plan stays untouched, but a real run publishes
its raw audit trail and that write must be disclosed. Use solo audit if even that is
unwanted. `--dry-run` publishes nothing.

## Feeding the plan

The correlated findings are **candidates**, not plan content. The orchestrator merges
them: new findings get IDs and tags, existing ones update per the lifecycle rules,
disagreements become open questions, and the coverage gaps gain whatever no lens
reached. Then re-run the gate.

Cite the run directory in the plan's `Last updated` clause so the evidence is findable.
