# pi-issue-spec-gs

The issue is the spec. This package carries the protocol that describes an issue well enough for a
worker to implement it, plus a linter you run by hand.

It replaces the brief review that [`pi-warden-gs`](https://github.com/sdiazbarraza/pi-warden-gs)
retired in 3.0.0: instead of reviewing a brief before a launch, the detail lives in the issue, and
every check the old script performed is an acceptance criterion now.

- Author: Sebastián Díaz ([@sdiazbarraza](https://github.com/sdiazbarraza))
- License: [MIT](LICENSE)

## What it ships

| Path | What it is |
| --- | --- |
| `docs/issue-spec.md` | The protocol: the parent issue, the subissue, the rules of each, and the map of the twelve retired checks |
| `templates/issue-feature.md` | Skeleton of a parent issue: specs, task list, feature-level acceptance criteria |
| `templates/issue-task.md` | Skeleton of a subissue: objective, specs, criteria, out of scope, estimation, depends on, surfaces, verification |
| `bin/issue-lint` | The linter: reads an issue body and prints every structural problem |
| `tests/issue-lint.test.ts` | The linter's own tests |

It ships no extension, no hook and no agent. Nothing here runs by itself, and nothing blocks a
launch.

## The shape

A parent issue holds the feature. Its `## Specs` quote the human's words verbatim as `S1`, `S2`, ...
and its `## Tasks` is the plan: one line per task, each naming the `S#` it serves and the subissue
that carries it.

Each task is one subissue. It names its `Parent: #<n>`, the `S#` it serves, its acceptance criteria as
checkboxes that a check can turn red, the repository-relative surfaces it may edit, and the commands
that verify it.

A task carries eleven sections, read in this order: `## Objective`, `## Specs`,
`## Acceptance criteria`, `## Out of scope`, `## Estimation`, `## Depends on`,
`## Allowed edit surfaces`, `## Verification`, `## Constraints`, `## Report` and `## Steps`.
The four sections the older shape did not have keep it honest: `## Out of scope` holds a line that
is not a `<...>` placeholder, `## Estimation` holds a bare integer of expected lines — above 400
the task also says `Split: yes` in that section — `## Depends on` is never empty, and every
acceptance criterion is a `- [ ]` or `- [x]` checkbox whose text names a command, a route, a status
code, a file or a count.

Read `docs/issue-spec.md` before writing the first issue; it is the reference both shapes are judged
against.

## Install

Nothing is installed automatically: this package has no installer and no hook. Use it by copying what
you need, or register it as a path so the protocol document travels with your Pi settings:

```bash
pi install /path/to/pi-issue-spec-gs
```

Then, per repository, copy `templates/issue-feature.md` into your issue workflow or use its content
as the body of the feature issue you open.

## Use the linter

```bash
bin/issue-lint --parent < parent-issue.md ; echo "exit=$?"
bin/issue-lint --task < subissue.md ; echo "exit=$?"
bin/issue-lint --task docs/example-task.md          # or a file
bin/issue-lint --task --max-bytes 8192 < subissue.md
```

Exit `0` means the shape is valid. Exit `2` means at least one problem, printed one per line with
the id of the check that found it. An input the linter cannot parse exits `0`: it reports structure,
it never blocks work.

## Checks

| Id | What it reports |
| --- | --- |
| C1 | An unknown mode; `--parent` or `--task` is required |
| C2 | A body larger than the budget: 8192 bytes for a parent issue, 4096 for a task |
| C3 | A required section that is missing or empty; a task needs `## Out of scope`, `## Estimation` and `## Depends on` too |
| C4 | Sections out of order |
| C5 | `## Steps` that does not end with the stop-and-report clause |
| C6 | `Strict TDD is active.` that is not the first line of `## Steps` |
| C7 | `preferred`, `may` or `if possible` in `## Steps` |
| C8 | A task issue without `Parent: #<n>` |
| C9 | An edit surface that is not a path or a narrow glob, or a parent task line without its `S#` or its subissue |
| C10 | A `## Verification` command that hides a failure: `export VAR=$(...)` or a pipe into `while read` |
| C11 | `## Out of scope` that holds only a `<...>` placeholder |
| C12 | `## Estimation` without a bare integer line |
| C13 | `## Estimation` above 400 lines without `Split: yes` in that section |
| C14 | A `## Acceptance criteria` line that is not a checkbox, or a checkbox without a command, a route, a status code, a file or a count |

## Migration from the brief review

| Retired | Now |
| --- | --- |
| `gentle-ai-brief-review` agent | The issue's acceptance criteria, reviewed by a human like any other content |
| `hooks/brief-guard.sh` | `bin/issue-lint`, run by hand |
| Brief approval hash, three-round cap, human-approval marker | Nothing: no brief is a verified artifact |
| `~/.claude/hooks/brief-approval.mjs` and `lib/approvals.mjs` | Nothing |

Installing `pi-warden-gs` 3.0.0 removes the retired files and their hook registrations from a
previous install.

## Tests

```bash
node --test tests/*.test.ts
```

Node >= 22 runs the tests; the TypeScript stripping it uses for the test file is experimental, so the
flag is required on Node 22 alone.
