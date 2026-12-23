# Verification

## On every review

1. Read the state of CI on the commit under review.
2. Run the project's own checks for the kind of change: targeted tests, type check, build. The
   commands are usually in `AGENTS.md`, `CONTRIBUTING.md` or the CI configuration.
3. Reproduce each Important finding that can run.
4. For a visible change, use the affected flow. For a permission change, try one role that
   should pass and one that shouldn't.
5. Record what ran, the result, and what it covered.

## Reproducing a finding

Reproduce the problem where its effect shows, and check the **end result**: the stored row, the
response, the screen, the file. Reaching a line of code proves little.

| Behavior | Where to run it |
|---|---|
| Functions, parsers, command-line tools | A targeted test or a short script |
| Queries, migrations, database policies | A throwaway database, as a role that policies apply to |
| Endpoints, jobs, screens | The app running locally with test data |

- **Isolated state only.** Never use production, a shared environment or real customer data.
- **One reproduction per finding.** Quote the command and the relevant output, without tokens,
  keys or personal data.
- **Run one at a time** when they share a database, port or test account. Collisions give
  confident wrong answers.
- **The result decides the wording.** Remove every detail it didn't confirm.

## How to label it

| Label | Meaning |
|---|---|
| **Verified live** | Seen in the running system |
| **Verified by test** | An executed test shows it |
| **Verified by reading** | Structure only: types, docs, naming, dead code. Not enough for run-time behavior |
| **Not verified** | Couldn't be exercised. Say what was missing |

An Important finding that isn't verified can still be reported, labeled that way. Never present
it as proven, and don't drop it silently.

## Checking a fix

- See the **correct result**, not only the absence of the old failure. Code that stops running
  also stops failing.
- When a test is the only evidence, undo the fix in a separate worktree and confirm the test
  fails for the right reason. Check that your edit was applied before trusting the result.
- If you can start a subagent, give it the claim and the expected result without your
  reasoning, and let it report **fixed**, **still happens** or **can't tell**. Keep "can't tell"
  as its own answer.

## When a check can't be trusted

- **It covered nothing.** Zero tests collected, zero files matched or zero callers found is an
  open question, not a pass.
- **It lost capability.** Missing dependencies can turn a test run into a no-op.
- **A mock answered.** That shows the call was made, not what happened.
- **The output hid the value.** `JSON.stringify` prints `NaN` and `Infinity` as `null`.
