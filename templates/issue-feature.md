---
name: Feature issue
about: Parent issue with verbatim specs, use cases, a task plan and a development-line estimate
title: "[Feature] "
labels: feature
---

# <feature name>

<The outcome in two or three lines, and the repositories or areas it touches.>

## Use cases

- <Who uses the outcome, what they do, and the observable result.>
- <A second scenario that only succeeds when the feature is done.>

## Specs

S1 — "<the human's request, verbatim>"

## Tasks

- [ ] T1 | S1 | <one-line task> | subissue: #0

Every task in `## Tasks` is created as a real GitHub subissue from `templates/issue-task.md`; replace
the `#0` placeholder with the subissue number the task line names. A task estimated over 400 lines
must be subdivided before it is created. A subissue that exceeds its estimate is delivered as
chained PRs of about 400 lines each, never more than 400 lines, and each PR carries its own Risk
line.

## Estimate

Development-line estimate per task and the total:

- T1: <n> lines
- Total: <n> lines

No task is planned above 400 lines: subdivide any task estimated over 400 lines into smaller tasks
before opening its subissue. Keep the estimate aligned with the subissues and their chained PRs.

## Acceptance criteria

- [ ] <a criterion that holds only when the whole feature is done>

## Log

- L1 (verbatim): "<the human's request>"

## Notes

Before the first write, run `bin/issue-lint --parent < this-issue.md` and fix every line it prints.
Each task in `## Tasks` becomes one subissue created from `templates/issue-task.md`; paste that
subissue's number into the task line. Every task is a real GitHub subissue, and a subissue that
exceeds its estimate is delivered as chained PRs of about 400 lines each with its own Risk line.
