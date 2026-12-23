# Branch `ord-88-cancel-reason`

No pull request exists yet. Base `main`, merge base `5d1e0f2a7c3b4e6f8091a2b3c4d5e6f708192a3b`, head `a90c4e7d1b2f3a4c5d6e7f8091a2b3c4d5e6f708`. The ticket is ORD-88.

CI at the head: `unit tests` passed. Nobody has tested it on staging.

```diff
diff --git a/migrations/0042_cancel_reason.sql b/migrations/0042_cancel_reason.sql
new file mode 100644
--- /dev/null
+++ b/migrations/0042_cancel_reason.sql
@@ -0,0 +1 @@
+alter table orders add column cancel_reason text;
diff --git a/src/orders/cancel.ts b/src/orders/cancel.ts
--- a/src/orders/cancel.ts
+++ b/src/orders/cancel.ts
@@ -1,3 +1,3 @@
-export async function cancelOrder(id: string) {
-  await orders.update(id, { status: 'cancelled' })
+export async function cancelOrder(id: string, reason: CancelReason) {
+  await orders.update(id, { status: 'cancelled', cancel_reason: reason })
 }
```
