# Methodology

How `/audit-review-process` produces its numbers, and what they can't tell you.
Definitions version: **1**. Raise it here and in `scripts/summarize.mjs` when a definition
changes, so runs that aren't comparable are never compared.

## Definitions

- **Cohort**: pull requests merged in the window, without bot-authored ones and release
  rollups. Everything that happened on them up to the merge counts, even before the window.
- **Peer**: a person other than the pull request's author. Bots and
  known coding-agent accounts are never peers.
- **Feedback**: a peer's comment, a review with a body, or an inline comment. **An approval
  with no text is not feedback**, though it does count as a response.
- **Peer commit**: a non-merge commit on the pull request written by a peer.

## Measures

| Field in `metrics.json` | Meaning | Look closer when |
|---|---|---|
| `hoursToFirstResponse` | Opened to the first peer comment or review, median and 90th percentile | The 90th percentile is many times the median: some pull requests get stuck |
| `hoursToMerge` | Opened to merged | It is long while first response is short: the back-and-forth is slow |
| `reviewDepth` | Each pull request once: `none`, `approvalOnly`, `commentOnly`, `commitOnly`, `commentAndCommit` | `none` plus `approvalOnly` is large outside trivial changes |
| `changedAfterFeedback` | Share of pull requests with feedback that got a commit afterwards | Low: feedback may be optional or arriving too late |
| `bySize` | The same measures by lines changed | Large pull requests get less feedback than small ones |
| `byArea` | Share without peer feedback, by directory, for areas with three or more pull requests | An area with real changes and little feedback |
| `reviewerSpread` | How many people gave feedback, and the share of those pull requests that the busiest one covered | One person covers most: a bottleneck, and a risk when they are away |
| `automatedReview` | Share with a bot comment or review | Use with themes: is the bot catching what people still raise? |
| `followUps` | Later pull requests that say they fix, revert or follow up an earlier one in the cohort | Every one is a lead to read, not a confirmed escape |

`reviewerSpread` is the one measure built from individuals. It is reported as a team-wide
share and never says who.

## Themes

Give each piece of feedback one main theme. Skip thanks, status updates and questions that
needed no change.

| Theme | Covers |
|---|---|
| Correctness | Wrong behavior, edge cases, error handling |
| Security | Authorization, trust boundaries, secrets, untrusted input |
| State and concurrency | Races, retries, replay, idempotency |
| Data | Migrations, backfills, existing records, indexes, rollback |
| Design | Structure, duplication, fit with existing patterns |
| Tests | Missing, weak or misleading tests |
| Product | User-visible behavior, copy, rollout |
| Conventions | Naming, style, formatting |
| Clarity | The reviewer couldn't tell what the change does or why |

Themes are a judgment. Count pull requests rather than comments, so one long thread doesn't
look like a trend, and don't call something a pattern below three pull requests.
Frequent **Conventions** feedback usually belongs in a linter. Frequent **Clarity** feedback
usually belongs in the PR description. Frequent **Design** feedback usually means the
discussion should happen before the code.

## Limits to state in the report

- Time spent as a draft counts as waiting, and so do nights and weekends.
- A rebase rewrites commit dates, which can inflate `changedAfterFeedback`.
- Peer commits rely on GitHub linking the commit to an account. Co-author trailers aren't
  counted, and a commit can't show whether it was a correction or pairing.
- Review in calls, chat or pairing is invisible. No recorded feedback doesn't prove there
  was no review.
- Feedback posted by a person may have been written by an agent.
- `followUps` finds only pull requests that mention the earlier one by number.
- Pull requests closed without merging, or still open, aren't in the cohort.
- Below about 30 pull requests, report counts and avoid percentages.
