# Data access

1. Queries on customer data **must** go through `forWorkspace(workspaceId)`. It adds the workspace filter. Never use `db` directly for a customer table: the database has no other tenant check.
2. A new route that reads or changes customer data **must** have a test that calls it as a member of another workspace and expects a 404.
3. Prefer one query per request over loading rows in a loop.
