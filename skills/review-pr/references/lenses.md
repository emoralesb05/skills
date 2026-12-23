# Baseline and lenses

The baseline applies to every review. A lens is a closer look at one kind of failure. The plan
in [review-depth.md](review-depth.md) says how many to use. A project's own review checklist or
review skill for an area replaces the lens it covers. A lens never hides anything: report
other problems you meet on the way.

## Baseline

- **Behavior.** What changes for a user or caller, not only which lines moved.
- **Description.** Matches the diff. Nothing promised is missing, and nothing visible is left out.
- **Permissions.** Every new or changed way in checks who is asking.
- **Boundary tests.** For each new permission check or data filter, name the test that fails if
  it is removed. A mock that ignores its filters tests nothing.
- **Compatibility.** Existing clients, stored data and running jobs keep working during and
  after the deploy.
- **Fit.** Follows the project's and organization's standards, and existing patterns. Go through
  the rules that apply to the touched paths one by one.
- **Simplicity.** Options nobody asked for, layers with one caller, code out of proportion to
  what it does.

## Lenses

| Lens | Pick it when the diff has | Look for |
|---|---|---|
| **Access and contracts** | Sign-in, roles, policies, credentials, public endpoints, input that reaches a query, a process or a redirect | A way in that skips the check. A failed lookup treated as "allowed". Browser and server disagreeing on who may act. Empty, oversized and unknown input. Changed responses for existing clients |
| **State and failure** | Background jobs, queues, webhooks, caches, streams, retries, shared state | What happens when it runs twice, at the same time, halfway or late. A dependency's failure that looks like an empty result. Missing cleanup and time limits |
| **Data** | Migrations, backfills, changed stored shapes, large reads | Locks on busy tables. Safe re-runs. Old rows under new code, and new rows under old code. Time zones and cutoffs. Memory and cost at real size. A way back |
| **Product flow** | Screens, copy, emails, flags, prompts, anything users meet | The whole path from where users start to where it ends. Loading, empty and error states. Accessibility. Who sees it with the flag off. Whether anyone would notice it failing |
| **Instructions** | Docs, prompts, skills or runbooks that people or agents follow | Two places that contradict each other. A command, flag, path or default that doesn't match the code. A step that can't be done as written. An exception stated once and ignored elsewhere |

If several match and only one is planned, take the highest in the table.

## Changes to prompts, agents and models

Tests rarely cover these. Name the evaluation that measures the behavior, say whether it
reaches what the change adds, and whether there is a recorded result on the model that ships.
A statement that it ran, without the result, isn't one. Report that
under *Checks*. Don't start a paid run without asking.
