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

## Use cases

- <who uses the outcome, what they do, and the observable result>
- <a second scenario that only succeeds when the feature is done>

## Specs

S1 — "<the human's request, verbatim>"
S2 — "<a correction or a decision, verbatim>"
S3 — "<another one>"

## Tasks

- [ ] T1 | S1 S2 | <one-line task> | subissue: #0
- [ ] T2 | S3 | <one-line task> | subissue: #0
- [ ] T3 | S2 | <one-line task> | subissue: #0

Replace each `#0` placeholder with the real issue numbers.

## Estimate

- T1: <n> lines
- T2: <n> lines
- T3: <n> lines
- Total: <n> lines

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
5. `## Use cases` names who uses the feature, what they do, and the observable result; it describes
   the finished feature, not implementation steps.
6. `## Estimate` states the development-line estimate per task and the total. Every task in
   `## Tasks` is created as a real GitHub subissue from `templates/issue-task.md` and the task line
   names that subissue; a task estimated over 400 lines must be subdivided into smaller tasks before
   it is created as a subissue; a subissue that exceeds its estimate is delivered as chained PRs of
   about 400 lines each, never more than 400 lines, and each PR carries its own Risk line.

## The subissue

```markdown
Parent: #0

## Objective

<what this task produces, in one paragraph>

## Use cases

- <who or what exercises this task, and the observable result>

## Specs

S1, S3

## Acceptance criteria

- [ ] <observable effect, written so a check can fail>
- [ ] <the exit code, the exact output, and that rejected input changed nothing>
- [ ] <the previous behaviour of the command or option this task touches>

## Allowed edit surfaces

src/parser.ts
tests/parser.test.ts

## Verification

- `node --test tests/parser.test.ts; echo "exit=$?"` → exit 0
- `grep -rn "oldName" src; echo "exit=$?"` → exit 1, no output

## Estimate

<n> development lines, matching the parent's estimate for this task.

## Constraints

<what must not change, and why>

## Report

<what the worker returns: files, line deltas, command output, anything left on purpose>
```

Rules the subissue must satisfy:

1. `Parent: #0` on its own line, replaced with the parent issue number: a task that does not name
   its parent cannot be reconciled.
2. `## Specs` lists the `S#` of the parent this task serves.
3. Every acceptance criterion is a checkbox that a check can turn red. "It works" is not a
   criterion; an exit code, an exact message and an unchanged state are.
4. `## Allowed edit surfaces` is repository-relative paths or narrow globs, one per line, with no
   bullets, no `.`, no absolute path, no `..` and no `**`.
5. `## Verification` names commands whose failure is visible; a pipeline that swallows the status of
   what it checks is not verification.
6. A task that changes behaviour says `Strict TDD is active.` as the first line of `## Steps` and
   gives the failing command before the implementation.
7. `## Use cases` names who or what exercises this task and the observable result.
8. `## Estimate` states the development-line estimate for the task, matching the parent's estimate.
   The 400-line limit and chained-PR rule is parent rule 6.

## What the retired brief review used to check

Every check below is now content of the issue rather than a gate. Each maps to a rule above or to a
linter check with the same id.

| Id | Check | Where it lives now |
| --- | --- | --- |
| C1 | Only a writer brief was validated | The mode: `--parent` or `--task` |
| C2 | The brief was smaller than 3072 bytes | `--max-bytes` (default 8192 for a parent issue, 4096 for a task) |
| C3 | Eight sections present and non-empty | Parent: Objective, Specs, Tasks, Acceptance criteria; task: Objective, Specs, Acceptance criteria, Allowed edit surfaces, Verification |
| C4 | Sections in a fixed order, first occurrence only | Same check, per shape |
| C5 | `## Steps` ended with the stop-and-report clause | Same clause, still the last line of a task's `## Steps` |
| C6 | `Strict TDD is active.` was the first Steps line | Same rule (subissue rule 6) |
| C7 | No `preferred`, `may` or `if possible` in `## Steps` | Same check |
| C8 | The target branch, HEAD and `git status --short` were named | Named in the worker handoff, not in the issue |
| C9 | Allowed edit surfaces were paths or narrow globs | Same check (subissue rule 4) |
| C10 | Verification could not hide a failure | Same check (subissue rule 5) |
| C11 | Fail-open on parsing; every problem at once | Same behaviour in `bin/issue-lint` |
| C12 | Delivery, environment-file and right-work judgements belonged elsewhere | The execution-time guard and verify, unchanged |

## Using the linter

```bash
bin/issue-lint --parent < parent-issue.md ; echo "exit=$?"
bin/issue-lint --task < subissue.md ; echo "exit=$?"
```

Exit `0` means the shape is valid, `2` means at least one problem was printed, one per line, with
its check id. An unparsable input exits `0`: the linter reports structure, it never blocks work.

## GitHub issue templates and installer

Both `templates/issue-feature.md` and `templates/issue-task.md` start with valid GitHub
issue-template YAML frontmatter (`name`, `about`, `title`, `labels`) so they can be copied directly
into a repository's `.github/ISSUE_TEMPLATE/` directory. The linter accepts the frontmatter, and both
shipped templates pass their checks:

```bash
bin/issue-lint --parent templates/issue-feature.md ; echo "exit=$?"
bin/issue-lint --task templates/issue-task.md ; echo "exit=$?"
```

Install them into a repository with the installer:

```bash
bin/issue-template-install /path/to/repo
bin/issue-template-install /path/to/repo --force
```

`issue-template-install [target_repo_root] [--force]` resolves `target_repo_root` (default `.`) to
the repository work-tree root with `git -C <arg> rev-parse --show-toplevel`, and writes
`<work-tree-root>/.github/ISSUE_TEMPLATE/issue-feature.md` and `issue-task.md`, printing
`created|updated|skipped <path>` with those resolved paths. Existing regular files are skipped
unless `--force` is given. Before writing, it validates both destinations: a destination that is a
directory or a symlink is refused with a clear message and a non-zero exit. Each file is written
atomically through a temporary file in the destination directory and a rename; on failure the
temporary files and any directory the installer created are removed, leaving the target repository
unchanged. A target that is not a git repository or is a bare repository fails with its own distinct clear
message and a non-zero exit; a missing source template fails the same way before anything is
written.
