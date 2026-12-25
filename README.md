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
| `templates/issue-feature.md` | Ready-to-use GitHub issue template for a parent issue: frontmatter, use cases, specs, task list, estimate, acceptance criteria |
| `templates/issue-task.md` | Ready-to-use GitHub issue template for a subissue: frontmatter, objective, use cases, specs, acceptance criteria, surfaces, verification, estimate |
| `bin/issue-lint` | The linter: reads an issue body and prints every structural problem |
| `bin/issue-template-install` | Copies both templates into a repository's `.github/ISSUE_TEMPLATE/`; skips existing files unless `--force` |
| `tests/issue-lint.test.ts` | The linter's own tests |
| `tests/issue-templates.test.ts` | Template lint checks and installer tests |

It ships no extension, no hook and no agent. Nothing here runs by itself, and nothing blocks a
launch.

## The shape

A parent issue holds the feature. Its `## Use cases` states who uses the feature and the observable
result, its `## Specs` quote the human's words verbatim as `S1`, `S2`, ..., and its `## Tasks` is the
plan: one line per task, each naming the `S#` it serves and the subissue that carries it. Its
`## Estimate` gives the development-line estimate per task and the total; a task estimated over 400
lines must be subdivided before it is created.

Each task is one subissue. It names its `Parent: #<n>`, the `S#` it serves, its use cases, its
acceptance criteria as checkboxes that a check can turn red, the repository-relative surfaces it may
edit, the commands that verify it, and its development-line estimate. Every task is created as a real
GitHub subissue, and a subissue that exceeds its estimate is delivered as chained PRs of about 400
lines each, never more than 400 lines, with a Risk line on each PR.

Read `docs/issue-spec.md` before writing the first issue; it is the reference both shapes are judged
against.

## Install

Nothing is installed automatically and this package has no hook. Register it as a path so the
protocol document travels with your Pi settings:

```bash
pi install /path/to/pi-issue-spec-gs
```

Both templates start with valid GitHub issue-template YAML frontmatter (`name`, `about`, `title`,
`labels`) and still pass the linter. Per repository, install them into `.github/ISSUE_TEMPLATE/`:

```bash
bin/issue-template-install /path/to/repo          # create the two templates
bin/issue-template-install /path/to/repo --force  # overwrite them if they already exist
```

`issue-template-install [target_repo_root] [--force]` copies `templates/issue-feature.md` and
`templates/issue-task.md` into `<repo>/.github/ISSUE_TEMPLATE/`, printing `created|updated|skipped
<path>` for each file. The target defaults to `.`, existing files are skipped unless `--force` is
given, and a target that is not a git repository or a missing source template fails with a clear
message and a non-zero exit.

## Use the linter

```bash
bin/issue-lint --parent < parent-issue.md ; echo "exit=$?"
bin/issue-lint --task < subissue.md ; echo "exit=$?"
bin/issue-lint --task docs/example-task.md          # or a file
bin/issue-lint --task --max-bytes 8192 < subissue.md
```

Exit `0` means the shape is valid. Exit `2` means at least one problem, printed one per line with
the id of the check that found it. An input the linter cannot parse exits `0`: it reports structure,
it never blocks work. Both shipped templates carry YAML frontmatter and pass their checks:

```bash
bin/issue-lint --parent templates/issue-feature.md ; echo "exit=$?"
bin/issue-lint --task templates/issue-task.md ; echo "exit=$?"
```

## Checks

| Id | What it reports |
| --- | --- |
| C1 | An unknown mode; `--parent` or `--task` is required |
| C2 | A body larger than the budget: 8192 bytes for a parent issue, 4096 for a task |
| C3 | A required section that is missing or empty |
| C4 | Sections out of order |
| C5 | `## Steps` that does not end with the stop-and-report clause |
| C6 | `Strict TDD is active.` that is not the first line of `## Steps` |
| C7 | `preferred`, `may` or `if possible` in `## Steps` |
| C8 | A task issue without `Parent: #<n>` |
| C9 | An edit surface that is not a path or a narrow glob, or a parent task line without its `S#` or its subissue |
| C10 | A `## Verification` command that hides a failure: `export VAR=$(...)` or a pipe into `while read` |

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
