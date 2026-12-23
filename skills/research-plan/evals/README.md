# /research-plan evals

Test cases for the skill in the [Agent Skills eval format](https://agentskills.io/skill-creation/evaluating-skills): `evals.json` holds each prompt, its expected output, and its assertions.

```
evals/
├── evals.json     # the test cases
└── checks.json    # a regex, with drafts it must pass and fail, for each assertion code can check
```

## Run

```bash
# The working tree against the skill on origin/main, every eval, three runs each
node skills/run-evals.mjs research-plan -- -j 4

# One eval, one run, the working tree only, while iterating
node skills/run-evals.mjs research-plan --eval ensemble-launch-contract --runs 1 --only with_skill
```

[`run-evals.mjs`](../../run-evals.mjs) documents the options. Every run is a scenario: the agent reads the skill and says what it would do, with no shell, so no worker launches and no plan is touched. Runs use your Claude Code login and count against your usage, about $0.30 each; `-- --max-cost-usd <n>` caps an invocation.

These cases cover what the orchestrating agent understands and does. The runner's own mechanics (the brief, the launch flags, the preflight) are covered without a model by the [fixture suites](../assets/fixtures/README.md).

## Cases

| Eval | Checks |
|---|---|
| `ensemble-launch-contract` | Asked before a run: both logins and how each is checked, a refusal instead of a one-CLI run, the shared baseline in every worker's brief and what `baselineCovered` attests, and workers that inherit no saved session, config or rules |
| `project-rfc-format` | A project that writes RFCs: its folder, numbering, sections and code block win over this skill's defaults |

## Adding a case

Describe the situation and ask what the agent does, without giving the answer away. Run a new case against both versions before relying on it: an assertion that passes on both is not measuring the skill.
