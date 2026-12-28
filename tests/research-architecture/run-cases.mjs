// Invalid run manifests are small mutations of representative valid manifests. Keeping
// the mutations here makes each invariant visible without duplicating ~110 lines of JSON.

const complete = (doc) => {
  doc.status = 'complete'
  const worker = doc.workers[0]
  worker.status = 'ok'
  worker.executionMode = 'executing'
  worker.attempts.at(-1).status = 'ok'
  worker.attempts.at(-1).reason = null
  doc.failures = doc.failures.filter((f) => f.workerId !== worker.workerId)
  doc.lensCoverage.find((l) => l.lens === worker.lens).coverage = 'primary'
}

export const RUN_CASES = [
  {
    name: 'run-complete-null-worker-outputs', base: 'run-degraded-no-executing-worker.json',
    mutate(doc) { complete(doc); doc.workerOutputs = null },
    expect: 'with workerOutputs: null',
  },
  {
    name: 'run-complete-without-ok-worker', base: 'run-degraded-no-executing-worker.json',
    mutate(doc) { doc.status = 'complete' },
    expect: 'with no ok worker',
  },
  {
    name: 'run-degraded-claims-primary-lens', base: 'run-degraded-no-executing-worker.json',
    mutate(doc) { doc.lensCoverage[0].coverage = 'primary' },
    expect: 'worker outcomes require "static-only"',
  },
  {
    name: 'run-dirty-audited-as-clean', base: 'run-materialized-dirty-snapshot.json',
    mutate(doc) { doc.snapshotMode = 'clean' },
    expect: 'clean" with a non-null workspaceDiffHash',
  },
  {
    name: 'run-failure-not-listed', base: 'run-degraded-no-executing-worker.json',
    mutate(doc) { doc.failures.pop() },
    expect: 'absent from failures[]',
  },
  {
    name: 'run-failure-status-mismatch', base: 'run-degraded-no-executing-worker.json',
    mutate(doc) { doc.failures[0].status = 'timeout' },
    expect: 'failures[] says "timeout"',
  },
  {
    name: 'run-lens-repeated-before-rotation', base: 'run-materialized-dirty-snapshot.json',
    mutate(doc) {
      const repeated = doc.workers[0].lens
      const removed = doc.workers[1].lens
      doc.workers[1].lens = repeated
      doc.lensCoverage.find((l) => l.lens === removed).coverage = 'baseline-only'
    },
    expect: 'rotate before repeating',
  },
  {
    name: 'run-ok-worker-not-executing', base: 'run-degraded-no-executing-worker.json',
    mutate(doc) { complete(doc); doc.workers[0].executionMode = 'static' },
    expect: 'ok means it executed',
  },
  {
    name: 'run-selected-cli-no-model', base: 'run-materialized-dirty-snapshot.json',
    mutate(doc) { doc.ensemble.claudeModel = null },
    expect: 'includes claude but claudeModel is null',
  },
  {
    name: 'run-short-diff-hash', base: 'run-materialized-dirty-snapshot.json',
    mutate(doc) { doc.workspaceDiffHash = '3f9a17c04be2d5a81c66' },
    expect: 'is not a git hash',
  },
  {
    name: 'run-topology-overstated', base: 'run-degraded-no-executing-worker.json',
    mutate(doc) { doc.ensemble.claudePersonas.push('adversarial') },
    expect: 'worker(s), but 1 recorded',
  },
  {
    name: 'run-unselected-cli-has-replicas', base: 'run-materialized-dirty-snapshot.json',
    mutate(doc) { doc.ensemble.codexReplicas = 1 },
    expect: 'excludes codex but codexReplicas is 1',
  },
  {
    name: 'run-worker-status-mismatch', base: 'run-degraded-no-executing-worker.json',
    mutate(doc) { doc.workers[0].attempts.at(-1).status = 'ok' },
    expect: 'but final attempt is "ok"',
  },
  {
    name: 'run-worker-output-count-mismatch', base: 'run-degraded-no-executing-worker.json',
    mutate(doc) { doc.workerOutputs.count++ },
    expect: '2 usable worker output(s) were recorded',
  },
  {
    name: 'run-workspace-sha-mismatch', base: 'run-degraded-no-executing-worker.json',
    mutate(doc) { doc.workspaceHeadSha = '0'.repeat(40) },
    expect: 'headSha !== workspaceHeadSha',
  },
]
