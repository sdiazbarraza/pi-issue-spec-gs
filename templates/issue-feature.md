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

Replace each `#0` placeholder with the real issue numbers. The tasks follow the shape and rules in
the pi-issue-spec-gs document `docs/issue-spec.md`.

## Estimate

Development-line estimate per task and the total:

- T1: <n> lines
- Total: <n> lines

## Acceptance criteria

- [ ] <a criterion that holds only when the whole feature is done>

## Log

- L1 (verbatim): "<the human's request>"

## Notes

Before the first write, run `bin/issue-lint --parent < this-issue.md` and fix every line it prints.
`bin/issue-lint` ships with the pi-issue-spec-gs package, not with this repository; run it from a
pi-issue-spec-gs checkout or install, and if it is unavailable, skip the check and say so in the
issue.

Tasks over 400 lines are subdivided, every task is a real GitHub subissue, and a subissue that
exceeds its estimate is delivered as chained PRs with a Risk line on each PR; `docs/issue-spec.md`
in the pi-issue-spec-gs package is the full rule.
