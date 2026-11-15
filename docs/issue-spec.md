# The issue is the spec

A task is specified by its GitHub issue. There is no brief, no reviewer and no approval: what a
worker needs to know is written in the issue, and what the work must satisfy is written there as
acceptance criteria.

The shape is two levels. One **parent issue** holds the feature: its specs and its task list. Each
task in that list is one **subissue** that holds the objective, the surfaces and the acceptance
criteria of that task alone.

`bin/issue-lint` checks both shapes. You run it by hand; nothing invokes it and it blocks nothing.

## The parent issue

```markdown
# <feature name>

<two or three lines: the outcome, and the repositories or areas it touches>

## Specs

S1 — "<the human's request, verbatim>"
S2 — "<a correction or a decision, verbatim>"
S3 — "<another one>"

## Tasks

- [ ] T1 | S1 S2 | <one-line task> | subissue: #<n>
- [ ] T2 | S3 | <one-line task> | subissue: #<n>
- [ ] T3 | S2 | <one-line task> | subissue: #<n>

## Acceptance criteria

- [ ] <a criterion that holds only when the whole feature is done>

## Log

- L1 (verbatim): "<the human's first message>"
- L2 (verbatim): "<each later correction>"
```

Rules the parent must satisfy:

1. Every requirement is an `S#` and quotes the human's own words. Nothing is summarised, nothing is
   added that the human did not ask for.
2. Every task is one line in `## Tasks`, and every line names the `S#` it serves and the subissue
   that carries it.
3. The task list is the plan: no task exists outside it, and a task is ticked only when its subissue
   is closed with its acceptance criteria observed.
4. A requirement change appends its verbatim line to `## Log`, rewrites only the `S#` it affects, and
   reopens only the task that serves it.

## The subissue

```markdown
Parent: #<n>

## Objective

<what this task produces, in one paragraph>

## Specs

S1, S3

## Acceptance criteria

- [ ] <observable effect, written so a check can fail>
- [ ] <the exit code, the exact output, and that rejected input changed nothing>
- [ ] <the previous behaviour of the command or option this task touches>

## Out of scope

- <what this task deliberately leaves out, and where it is handled instead>

## Estimation

<the lines this task is expected to touch, as a bare integer>

## Depends on

<the issue or the change that must land first, or `none`>

## Allowed edit surfaces

src/parser.ts
tests/parser.test.ts

## Verification

- `node --test tests/parser.test.ts; echo "exit=$?"` → exit 0
- `grep -rn "oldName" src; echo "exit=$?"` → exit 1, no output

## Constraints

<what must not change, and why>

## Report

<what the worker returns: files, line deltas, command output, anything left on purpose>
```

Rules the subissue must satisfy:

1. `Parent: #<n>` on its own line: a task that does not name its parent cannot be reconciled.
2. `## Specs` lists the `S#` of the parent this task serves.
3. Every acceptance criterion is a checkbox, `- [ ]` or `- [x]`, that a check can turn red, and its
   text names a command in backticks, a route, a status code, a file or a concrete count. "It works"
   is not a criterion; an exit code, an exact message and an unchanged state are (check `C14`).
4. `## Out of scope` names what the task deliberately leaves out, in at least one line that is not a
   `<...>` placeholder: a task that cannot say what it excludes has no boundary (check `C11`).
5. `## Estimation` is one bare integer on its own line: the lines the task is expected to touch,
   nothing else on that line (check `C12`). Above 400 the task is too big for one worker and must
   carry `Split: yes` in the same section (check `C13`).
6. `## Depends on` is never empty: name the issue or the change that must land first, or write
   `none` (check `C3`).
7. `## Allowed edit surfaces` is repository-relative paths or narrow globs, one per line, with no
   bullets, no `.`, no absolute path, no `..` and no `**`.
8. `## Verification` names commands whose failure is visible; a pipeline that swallows the status of
   what it checks is not verification.
9. A task that changes behaviour says `Strict TDD is active.` as the first line of `## Steps` and
   gives the failing command before the implementation.

A task carries eleven sections, read in this order: `## Objective`, `## Specs`,
`## Acceptance criteria`, `## Out of scope`, `## Estimation`, `## Depends on`,
`## Allowed edit surfaces`, `## Verification`, `## Constraints`, `## Report` and `## Steps`.

## What the retired brief review used to check

Every check below is now content of the issue rather than a gate. Each maps to a rule above or to a
linter check with the same id.

| Id | Check | Where it lives now |
| --- | --- | --- |
| C1 | Only a writer brief was validated | The mode: `--parent` or `--task` |
| C2 | The brief was smaller than 3072 bytes | `--max-bytes` (default 8192 for a parent issue, 4096 for a task) |
| C3 | Eight sections present and non-empty | Parent: Specs, Tasks, Acceptance criteria; task: Objective, Specs, Acceptance criteria, Out of scope, Estimation, Depends on, Allowed edit surfaces, Verification |
| C4 | Sections in a fixed order, first occurrence only | Same check, per shape |
| C5 | `## Steps` ended with the stop-and-report clause | Same clause, still the last line of a task's `## Steps` |
| C6 | `Strict TDD is active.` was the first Steps line | Same rule (subissue rule 9) |
| C7 | No `preferred`, `may` or `if possible` in `## Steps` | Same check |
| C8 | The target branch, HEAD and `git status --short` were named | Named in the worker handoff, not in the issue |
| C9 | Allowed edit surfaces were paths or narrow globs | Same check (subissue rule 7) |
| C10 | Verification could not hide a failure | Same check (subissue rule 8) |
| C11 | Fail-open on parsing; every problem at once | Same behaviour in `bin/issue-lint` |
| C12 | Delivery, environment-file and right-work judgements belonged elsewhere | The execution-time guard and verify, unchanged |

## Using the linter

```bash
bin/issue-lint --parent < parent-issue.md ; echo "exit=$?"
bin/issue-lint --task < subissue.md ; echo "exit=$?"
```

Exit `0` means the shape is valid, `2` means at least one problem was printed, one per line, with
its check id. An unparsable input exits `0`: the linter reports structure, it never blocks work.
