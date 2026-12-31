# Review depth

A small change reviewed heavily buries its one real point. A small change to permissions
reviewed lightly misses it. Set the depth from the change, never from who wrote it.

If the project's standards name their own risky areas, treat those as Deep too.

## Set the level

Ask three questions. The highest answer wins.

| | Light | Standard | Deep |
|---|---|---|---|
| **What does it touch?** | Notes, comments, tests, or generated files with their source | Product code in one area, behind existing permissions | Sign-in, permissions, secrets, payments, migrations, public contracts, CI, or shared code many modules depend on |
| **Who does it reach?** | Nobody at run time | Some users, or everyone in a way a revert undoes | Everyone at once with no switch, or something a revert can't undo |
| **How big is it?** | A few lines | Up to about 15 files and 600 changed lines outside tests | More than that |

Go down one level when the change is off by default or reaches only staff, but never for
permissions, secrets, payments or migrations.

A user who names a depth overrides this. If they pick less than the table calls for, say once
what it will miss.

## What each level runs

| | Light | Standard | Deep |
|---|---|---|---|
| Look at the whole first (step 3) | No | In a few lines | In full |
| Baseline | Yes | Yes | Yes |
| Lenses | None | The one that fits best | All that match, at least two |
| Project checks for the change | Yes | Yes | Yes |
| Reproduce Important findings | Yes | Yes | Yes |
| Independent second read | No | No | Yes, when available |

## Independent second read

At `deep`, have someone else look, if you can start subagents or another coding agent's command
line is installed and signed in. A second model misses different things.

- Give it the base and head commits, one lens, [what-to-report.md](what-to-report.md) and the
  baseline. **Don't give it your findings or your reasoning.** It would confirm them.
- It reads only. It doesn't edit, post or push. Read the change yourself before letting
  another agent run code from it.
- Start one per lens, three at most.
- Treat what comes back as candidates, and verify each one yourself. Agreement between readers
  isn't evidence, and something only one of them saw can still be real.
- Check that it could actually run things. A reader in a checkout with no dependencies falls
  back to reading, often without saying so.

If you can't do this, say in the report that the review was a single read.
