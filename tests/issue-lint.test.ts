import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

import { lint, sectionsOf } from "../bin/issue-lint"

const SCRIPT = fileURLToPath(new URL("../bin/issue-lint", import.meta.url))

const VALID_TASK = `Parent: #12

## Objective

Parse the flag.

## Specs

S1

## Acceptance criteria

- [ ] \`--limit\` caps the rows and exits 0.

## Allowed edit surfaces

src/parser.ts
tests/parser.test.ts

## Verification

- \`node --test tests/parser.test.ts; echo "exit=$?"\` → exit 0

## Steps

Strict TDD is active.
1. Write the failing test.
If a step fails for a reason this issue does not cover, stop and report it; never change the planned design on your own.
`

const VALID_PARENT = `# Capping rows

Adds a limit to the export command.

## Specs

S1 — "quiero que el export acepte un limite"

## Tasks

- [ ] T1 | S1 | add the flag | subissue: #12
- [ ] T2 | S1 | document it | subissue: #13

## Acceptance criteria

- [ ] The export honors the limit and the guide names it.
`

function run(args, input) {
  return spawnSync(SCRIPT, args, { input, encoding: "utf8" })
}

function ids(problems) {
  return problems.map(([id]) => id)
}

test("a valid task issue passes the linter", () => {
  assert.deepEqual(lint(VALID_TASK, { mode: "task" }), [])
  const result = run(["--task"], VALID_TASK)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stderr, "")
})

test("a valid parent issue passes the linter", () => {
  assert.deepEqual(lint(VALID_PARENT, { mode: "parent" }), [])
  const result = run(["--parent"], VALID_PARENT)
  assert.equal(result.status, 0, result.stderr)
})

test("an unparsable or empty input exits 0: the linter never blocks work", () => {
  assert.deepEqual(lint("", { mode: "task" }), [])
  assert.deepEqual(lint("   \n\n", { mode: "parent" }), [])
  assert.equal(run(["--task"], "").status, 0)
})

test("missing and empty sections are reported once each", () => {
  const body = `Parent: #1\n\n## Objective\n\nreal\n\n## Specs\n\n\n## Acceptance criteria\n\n- [ ] x\n\n## Allowed edit surfaces\n\nsrc/a.ts\n`
  const problemIds = ids(lint(body, { mode: "task" }))
  assert.ok(problemIds.includes("C3"), "a missing Verification section must be reported")
  const empty = lint(`Parent: #1\n\n## Objective\n\n\n## Specs\n\nS1\n\n## Acceptance criteria\n\n- [ ] x\n\n## Allowed edit surfaces\n\nsrc/a.ts\n\n## Verification\n\n- \`true\`\n`, { mode: "task" })
  assert.ok(ids(empty).includes("C3"), "an empty Objective must be reported")
})

test("sections out of order are reported", () => {
  const body = VALID_TASK.replace(
    "## Acceptance criteria",
    "## Temp\n\nx\n\n## Acceptance criteria",
  ).replace("## Specs\n\nS1\n", "## Specs\n\nS1\n\n## Acceptance criteria")
  const problemIds = ids(lint(body, { mode: "task" }))
  assert.ok(problemIds.length > 0)
})

test("a body over the size budget is reported", () => {
  const padded = VALID_PARENT.replace("## Acceptance criteria", `${"x".repeat(200)}\n\n## Acceptance criteria`)
  assert.ok(ids(lint(padded, { mode: "parent", maxBytes: 100 })).includes("C2"))
  assert.deepEqual(lint(padded, { mode: "parent", maxBytes: 100_000 }), [])
})

test("the stop-and-report clause must close Steps", () => {
  const body = VALID_TASK.replace(
    "If a step fails for a reason this issue does not cover, stop and report it; never change the planned design on your own.\n",
    "2. done\n",
  )
  assert.ok(ids(lint(body, { mode: "task" })).includes("C5"))
})

test("Strict TDD must be the first line of Steps", () => {
  const body = VALID_TASK.replace("Strict TDD is active.\n1. Write the failing test.", "1. Write the failing test.\nStrict TDD is active.")
  assert.ok(ids(lint(body, { mode: "task" })).includes("C6"))
})

test("the banned words in Steps are reported", () => {
  for (const word of ["preferred", "may", "if possible"]) {
    const body = VALID_TASK.replace("1. Write the failing test.", `1. Do it the ${word} way.`)
    const found = lint(body, { mode: "task" })
    assert.ok(ids(found).includes("C7"), `${word} must be reported`)
  }
})

test("a task without a Parent line is reported", () => {
  const body = VALID_TASK.replace("Parent: #12\n\n", "")
  assert.ok(ids(lint(body, { mode: "task" })).includes("C8"))
})

test("allowed edit surfaces must be paths or narrow globs", () => {
  for (const entry of ["- src/a.ts", "/etc/passwd", "src/../a.ts", "src/**/*.ts", "src/a b.ts", "."]) {
    const body = VALID_TASK.replace("src/parser.ts", entry)
    const found = lint(body, { mode: "task" })
    assert.ok(ids(found).includes("C9"), `${entry} must be reported`)
  }
  const ok = VALID_TASK.replace("src/parser.ts", "src/*.ts")
  assert.deepEqual(lint(ok, { mode: "task" }), [])
})

test("verification that hides a failure is reported", () => {
  for (const command of ["export OUT=$(node --test tests/parser.test.ts)", "cat out.txt | while read line; do echo $line; done"]) {
    const body = VALID_TASK.replace('node --test tests/parser.test.ts; echo "exit=$?"', command)
    assert.ok(ids(lint(body, { mode: "task" })).includes("C10"), `${command} must be reported`)
  }
})

test("every parent task names its S# and its subissue", () => {
  const noSubissue = VALID_PARENT.replace(" | subissue: #12", "")
  assert.ok(ids(lint(noSubissue, { mode: "parent" })).includes("C9"))
  const noSpec = VALID_PARENT.replace(" | S1 | add the flag", " | add the flag")
  assert.ok(ids(lint(noSpec, { mode: "parent" })).includes("C9"))
})

test("the parent task list needs at least one checkbox line", () => {
  const body = VALID_PARENT.replace(/^- \[ \] T\d.*$/gm, "").replace("## Tasks\n\n", "## Tasks\n\nT1 add the flag\n")
  assert.ok(ids(lint(body, { mode: "parent" })).includes("C9"))
})

test("sectionsOf ignores a heading inside a fenced block", () => {
  const found = sectionsOf("## Objective\n\n```\n## Not a section\n```\n\n## Specs\n\nS1\n")
  assert.deepEqual(found.map((s) => s.title), ["Objective", "Specs"])
})

test("the CLI needs a mode and reports an unknown option", () => {
  assert.equal(run([], VALID_TASK).status, 2)
  assert.equal(run(["--nope"], VALID_TASK).status, 2)
  assert.equal(run(["--help"], "").status, 0)
})

test("the CLI reads a file and prints one line per problem", () => {
  const dir = mkdtempSync(join(tmpdir(), "issue-lint-"))
  try {
    const file = join(dir, "bad-task.md")
    writeFileSync(file, "Parent: #1\n\n## Objective\n\nreal\n")
    const result = run(["--task", file])
    assert.equal(result.status, 2)
    assert.ok(result.stderr.split("\n").filter(Boolean).length >= 2)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
