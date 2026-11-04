# <feature name>

<The outcome in two or three lines, and the repositories or areas it touches.>

## Specs

S1 — "<the human's request, verbatim>"

## Tasks

- [ ] T1 | S1 | <one-line task> | subissue: #<n>

## Acceptance criteria

- [ ] <a criterion that holds only when the whole feature is done>

## Log

- L1 (verbatim): "<the human's request>"

## Notes

Before the first write, run `bin/issue-lint --parent < this-issue.md` and fix every line it prints.
Each task in `## Tasks` becomes one subissue created from `templates/issue-task.md`; paste that
subissue's number into the task line.
