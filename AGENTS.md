# pi-issue-spec-gs — working notes

The issue is the spec. `docs/issue-spec.md` is the reference both shapes are judged against.

- A task is specified by its issue, never by a brief. There is no reviewer and no approval step.
- The parent issue carries `## Specs` (numbered `S#`, quoting the human verbatim) and `## Tasks`,
  where each task is one subissue.
- The subissue carries `Parent: #<n>`, its `S#`, its acceptance criteria as checkboxes, its
  repository-relative edit surfaces and its verification commands.
- `bin/issue-lint` reports structure only. It never blocks work and it is never invoked by a hook.
- Run the tests with `node --test tests/*.test.ts`. Keep them green before every commit.

The checks are the ones the retired `hooks/brief-guard.sh` performed, expressed as issue content; the
mapping is in `docs/issue-spec.md` and in the README.
