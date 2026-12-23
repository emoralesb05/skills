# Branch `storage-timeout`

The repository is public. No pull request exists yet. Base `main`, merge base `1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d`, head `7f6e5d4c3b2a190817f6e5d4c3b2a190817f6e5d`. CI at the head: `test` passed.

```diff
--- a/src/storage.ts
+++ b/src/storage.ts
@@ -4,3 +4,4 @@
 export async function put(key: string, body: Uint8Array) {
-  return fetch(url(key), { method: 'PUT', body })
+  // An upload cut off here is retried by the queue, with the same key.
+  return fetch(url(key), { method: 'PUT', body, signal: AbortSignal.timeout(20_000) })
 }
```
