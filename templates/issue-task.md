---
name: Task subissue
about: Subissue carrying one task from a parent feature issue
title: "[Task] "
labels: task
---

Parent: #0

## Objective

<What this task produces, in one paragraph.>

## Use cases

- <Who or what exercises this task, and the observable result.>

## Specs

S1

## Acceptance criteria

- [ ] <Observable effect, written so a check can fail.>

## Allowed edit surfaces

src/file.ts

## Verification

- `<command>; echo "exit=$?"` → <expected result>

## Estimate

<Development lines estimated for this task; the parent's total names the same figure.>

## Constraints

<What must not change, and why.>

## Report

<What the worker returns: files, line deltas, command output, anything left on purpose.>

## Notes

Replace `#0` with the parent issue number. Run `bin/issue-lint --task < this-issue.md` before the
first write and fix every line it prints. `bin/issue-lint` ships with the pi-issue-spec-gs package,
not with this repository; run it from a pi-issue-spec-gs checkout or install, and if it is
unavailable, skip the check and say so in `## Report`.

Tasks over 400 lines are subdivided, every task is a real GitHub subissue, and a subissue that
exceeds its estimate is delivered as chained PRs with a Risk line on each PR; `docs/issue-spec.md`
in the pi-issue-spec-gs package is the full rule.

## Steps

Strict TDD is active.
1. Write the failing test or check that demonstrates the first acceptance criterion.
2. Run it and record the expected failure before changing implementation.
3. Implement the smallest change that turns the check green.
4. Re-run the focused check and the previous-behaviour check.

If a step fails for a reason this issue does not cover, stop and report it; never change the planned design on your own.
