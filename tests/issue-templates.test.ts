import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const REPO = fileURLToPath(new URL("..", import.meta.url))
const LINTER = join(REPO, "bin", "issue-lint")
const INSTALLER = join(REPO, "bin", "issue-template-install")
const FEATURE_TEMPLATE = join(REPO, "templates", "issue-feature.md")
const TASK_TEMPLATE = join(REPO, "templates", "issue-task.md")

function run(script, args, options = {}) {
  return spawnSync(script, args, { encoding: "utf8", ...options })
}

function frontmatterOf(body) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(body)
  assert.ok(match, "the template must start with YAML frontmatter")
  return match[1]
}

function tempDir(t, prefix) {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

function initGitRepo(t) {
  const root = tempDir(t, "issue-install-")
  const repo = join(root, "repo")
  mkdirSync(repo)
  const init = spawnSync("git", ["init", "-q", repo], { encoding: "utf8" })
  assert.equal(init.status, 0, init.stderr)
  return { root, repo }
}

test("the shipped feature template passes the parent linter and carries the new sections", () => {
  const body = readFileSync(FEATURE_TEMPLATE, "utf8")
  const result = run(LINTER, ["--parent", FEATURE_TEMPLATE])
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stderr, "")

  const frontmatter = frontmatterOf(body)
  for (const key of ["name", "about", "title", "labels"]) {
    assert.match(frontmatter, new RegExp(`^${key}:\\s*\\S`, "m"), `frontmatter needs ${key}`)
  }
  for (const heading of ["## Use cases", "## Estimate"]) {
    assert.ok(body.includes(heading), `feature template needs ${heading}`)
  }
  assert.match(body, /400 lines/i)
  assert.match(body, /subdivided/i)
  assert.match(body, /GitHub subissue/i)
  assert.match(body, /chained PRs/i)
  assert.match(body, /Risk line/i)
})

test("the shipped task template passes the task linter and carries the new sections", () => {
  const body = readFileSync(TASK_TEMPLATE, "utf8")
  const result = run(LINTER, ["--task", TASK_TEMPLATE])
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stderr, "")

  const frontmatter = frontmatterOf(body)
  for (const key of ["name", "about", "title", "labels"]) {
    assert.match(frontmatter, new RegExp(`^${key}:\\s*\\S`, "m"), `frontmatter needs ${key}`)
  }
  for (const heading of ["## Use cases", "## Estimate"]) {
    assert.ok(body.includes(heading), `task template needs ${heading}`)
  }
  assert.match(body, /400 lines/i)
  assert.match(body, /subdivided/i)
  assert.match(body, /Risk line/i)
})

test("the linter accepts a valid issue with YAML frontmatter", () => {
  const frontmatter = "---\nname: Task\nabout: A task\ntitle: \"[Task] \"\nlabels: task\n---\n\n"
  const task = `Parent: #12

## Objective

Parse the flag.

## Specs

S1

## Acceptance criteria

- [ ] \`--limit\` caps the rows and exits 0.

## Allowed edit surfaces

src/parser.ts

## Verification

- \`true; echo "exit=$?"\` → exit 0
`
  const result = run(LINTER, ["--task"], { input: frontmatter + task })
  assert.equal(result.status, 0, result.stderr)
})

test("the installer creates both templates, skips existing files, and updates them with --force", (t) => {
  const { repo } = initGitRepo(t)
  const destDir = join(repo, ".github", "ISSUE_TEMPLATE")
  const featureDest = join(destDir, "issue-feature.md")
  const taskDest = join(destDir, "issue-task.md")

  const created = run(INSTALLER, [repo])
  assert.equal(created.status, 0, created.stderr)
  assert.deepEqual(created.stdout.trim().split("\n"), [`created ${featureDest}`, `created ${taskDest}`])
  assert.equal(readFileSync(featureDest, "utf8"), readFileSync(FEATURE_TEMPLATE, "utf8"))
  assert.equal(readFileSync(taskDest, "utf8"), readFileSync(TASK_TEMPLATE, "utf8"))

  writeFileSync(featureDest, "local change\n")
  const skipped = run(INSTALLER, [repo])
  assert.equal(skipped.status, 0, skipped.stderr)
  assert.deepEqual(skipped.stdout.trim().split("\n"), [`skipped ${featureDest}`, `skipped ${taskDest}`])
  assert.equal(readFileSync(featureDest, "utf8"), "local change\n")

  const updated = run(INSTALLER, [repo, "--force"])
  assert.equal(updated.status, 0, updated.stderr)
  assert.deepEqual(updated.stdout.trim().split("\n"), [`updated ${featureDest}`, `updated ${taskDest}`])
  assert.equal(readFileSync(featureDest, "utf8"), readFileSync(FEATURE_TEMPLATE, "utf8"))
  assert.equal(readFileSync(taskDest, "utf8"), readFileSync(TASK_TEMPLATE, "utf8"))
})

test("the installer rejects a directory that is not a git repository", (t) => {
  const root = tempDir(t, "issue-install-nongit-")
  const target = join(root, "not-a-repo")
  mkdirSync(target)

  const result = run(INSTALLER, [target])
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /not a git repository/i)
  assert.equal(existsSync(join(target, ".github")), false)
})

test("the installer fails clearly when a source template is missing", (t) => {
  const { root, repo } = initGitRepo(t)
  const pkg = join(root, "incomplete-package")
  mkdirSync(join(pkg, "bin"), { recursive: true })
  mkdirSync(join(pkg, "templates"), { recursive: true })
  const script = join(pkg, "bin", "issue-template-install")
  copyFileSync(INSTALLER, script)
  chmodSync(script, 0o755)
  copyFileSync(FEATURE_TEMPLATE, join(pkg, "templates", "issue-feature.md"))

  const result = run(script, [repo])
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /missing template/i)
  assert.match(result.stderr, /issue-task\.md/i)
  assert.equal(existsSync(join(repo, ".github")), false)
})
