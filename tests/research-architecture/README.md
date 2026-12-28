# Ensemble fixtures

Representative valid documents, plus deliberately invalid ones that must be rejected.
Filenames pick the schema: `worker-*` →
[`worker-report.schema.json`](../../skills/research-architecture/assets/worker-report.schema.json), `run-*` →
[`run-manifest.schema.json`](../../skills/research-architecture/assets/run-manifest.schema.json).

```bash
node tests/research-architecture/validate.mjs
node tests/research-architecture/plans/snapshot-cases.mjs
node tests/research-architecture/plans/gate-cases.mjs
node tests/research-architecture/plans/ensemble-cases.mjs
```

Zero dependencies — `validate.mjs` implements the draft-07 subset the schema uses
(type, enum, required, properties, additionalProperties, items, nullable type arrays)
and adds the **cross-field invariants JSON Schema can't express**:

- a `measured` tag requires a non-null `probe`;
- a `measured` finding's probe must describe something that **ran** — reading a file is never measuring (a `static` worker *can* still report `measured` findings from commands it ran; what it cannot do is measure by reading);
- `disposition: "new"` requires `existingFindingId: null`, and every other disposition requires one;
- `localId` must not be a plan-style id (`F12`) — workers never invent canonical ids;
- empty `findings` is only a clean result when `summary` confirms baseline **and** lens coverage.

It accepts everything under `positive/`, requires rejection for every worker/snapshot
document under `negative/`, and applies the table-driven run mutations in
`run-cases.mjs`. It exits non-zero on any surprise.

**Add a fixture whenever a bad worker report gets past the schema.** That's how the
contract stays honest.

The three behavioral suites exercise the snapshot writer, gate reader, and deterministic
ensemble-runner mechanics against temporary repositories/files rather than merely
matching their source text.

## Cases

### positive/
- `worker-empiricist-findings.json` — two findings, one new and one confirming an
  existing plan finding, with an open question and a named coverage gap.
- `worker-advocate-empty.json` — advocate with nothing to report, coverage confirmed.
  Empty findings is a signal here, not a failure.

### positive/ — run manifests
- `run-degraded-no-executing-worker.json` — a run against
  `order-search-v2` where both workers returned valid output but neither could execute the
  plan's probes. Status is `degraded`, not `complete`; both appear in `failures[]`; every
  lens they held is `static-only`; `prior-art` got no pass at all.
- `run-aborted-cleanup-failed.json` — every worker failed on auth, `workerOutputs: null`, and
  the locked worktree could not be removed (`cleanupSucceeded: false`).
- `run-materialized-dirty-snapshot.json` — a dirty plan audited from its materialized
  snapshot rather than an incorrect bare `HEAD` checkout.

### negative/

`run-cases.mjs` mutates the valid manifests one invariant at a time: status/output,
worker/failure projection, lens coverage and rotation, topology/model provenance, and
snapshot identity. Full JSON remains only for representative documents.

- `worker-measured-without-probe.json` — `measured` backed by reasoning instead of a
  probe. The most common defect this contract exists to catch.
- `worker-empty-without-coverage.json` — a degraded worker returning nothing with
  coverage unconfirmed. Silence from a worker that couldn't run is not a clean surface.
- `worker-invented-plan-id.json` — worker emitting `F99` as its `localId`, claiming an
  id only the correlator assigns.
- `worker-bad-enum-and-extra-key.json` — unknown `cli` value and an undeclared
  `confidence` property.
- `worker-live-measured-by-reading.json` — a worker report tagging a finding
  `measured` off a probe that reads a file. Reading is never measuring; the correlator
  re-tags these. Its corrected twin is `positive/worker-live-static-empiricist.json`.
