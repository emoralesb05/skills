# 0007 Digest emails

Status: Accepted

## Problem
People get an email per event.

## Proposal
One email a day.

## API
```ts
schedule(digest: Digest): Promise<void>
```

## Alternatives
Per-user batching windows.

## Rollout
Behind a flag.
