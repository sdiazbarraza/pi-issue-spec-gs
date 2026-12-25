import { test } from "node:test"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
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

test("the installer rejects bad arguments and prints help", (t) => {
  const { repo } = initGitRepo(t)

  const unknown = run(INSTALLER, ["--bogus"])
  assert.equal(unknown.status, 2)
  assert.match(unknown.stderr, /unknown option: --bogus/)

  const extra = run(INSTALLER, [repo, repo])
  assert.equal(extra.status, 2)
  assert.match(extra.stderr, /only one target_repo_root/)

  const help = run(INSTALLER, ["--help"])
  assert.equal(help.status, 0)
  assert.match(help.stdout, /usage: issue-template-install/)
  assert.equal(existsSync(join(repo, ".github")), false)
})

test("the installer resolves a subdirectory target to the work-tree root", (t) => {
  const { repo } = initGitRepo(t)
  const sub = join(repo, "src", "nested")
  mkdirSync(sub, { recursive: true })
  const destDir = join(repo, ".github", "ISSUE_TEMPLATE")

  const result = run(INSTALLER, [sub])
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(result.stdout.trim().split("\n"), [
    `created ${join(destDir, "issue-feature.md")}`,
    `created ${join(destDir, "issue-task.md")}`,
  ])
  assert.equal(existsSync(join(sub, ".github")), false)
  assert.equal(existsSync(join(destDir, "issue-feature.md")), true)
  assert.equal(existsSync(join(destDir, "issue-task.md")), true)
})

test("the installer reports a bare repository distinctly from a non-repository", (t) => {
  const root = tempDir(t, "issue-install-bare-")
  const bare = join(root, "bare.git")
  const init = spawnSync("git", ["init", "--bare", "-q", bare], { encoding: "utf8" })
  assert.equal(init.status, 0, init.stderr)

  const result = run(INSTALLER, [bare])
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /bare repository/i)
  assert.doesNotMatch(result.stderr, /not a git repository/i)
  assert.equal(existsSync(join(bare, ".github")), false)
})

test("the installer refuses a destination that is a directory", (t) => {
  const { repo } = initGitRepo(t)
  const destDir = join(repo, ".github", "ISSUE_TEMPLATE")
  const featureDest = join(destDir, "issue-feature.md")
  const taskDest = join(destDir, "issue-task.md")
  mkdirSync(featureDest, { recursive: true })

  for (const args of [[repo], [repo, "--force"]]) {
    const result = run(INSTALLER, args)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /destination is a directory/i)
    assert.equal(result.stdout, "")
    assert.equal(existsSync(taskDest), false)
    assert.equal(lstatSync(featureDest).isDirectory(), true)
  }
})

test("the installer refuses a destination that is a symlink", (t) => {
  const { root, repo } = initGitRepo(t)
  const destDir = join(repo, ".github", "ISSUE_TEMPLATE")
  const featureDest = join(destDir, "issue-feature.md")
  const taskDest = join(destDir, "issue-task.md")
  mkdirSync(destDir, { recursive: true })
  const outside = join(root, "outside.md")
  writeFileSync(outside, "outside content\n")
  symlinkSync(outside, featureDest)

  for (const args of [[repo], [repo, "--force"]]) {
    const result = run(INSTALLER, args)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /symlink/i)
    assert.equal(result.stdout, "")
    assert.equal(readFileSync(outside, "utf8"), "outside content\n")
    assert.equal(lstatSync(featureDest).isSymbolicLink(), true)
    assert.equal(existsSync(taskDest), false)
  }
})

test("the installer cleans up created directories and temp files when a copy fails", (t) => {
  const { root, repo } = initGitRepo(t)
  mkdirSync(join(repo, ".github"))
  writeFileSync(join(repo, ".github", "keep.txt"), "keep\n")
  const pkg = join(root, "package")
  mkdirSync(join(pkg, "bin"), { recursive: true })
  mkdirSync(join(pkg, "templates"), { recursive: true })
  const script = join(pkg, "bin", "issue-template-install")
  copyFileSync(INSTALLER, script)
  chmodSync(script, 0o755)
  copyFileSync(FEATURE_TEMPLATE, join(pkg, "templates", "issue-feature.md"))
  const taskSource = join(pkg, "templates", "issue-task.md")
  copyFileSync(TASK_TEMPLATE, taskSource)
  chmodSync(taskSource, 0o000)

  const result = run(script, [repo])
  assert.notEqual(result.status, 0)
  assert.equal(result.stdout, "")
  assert.equal(existsSync(join(repo, ".github", "ISSUE_TEMPLATE")), false)
  assert.deepEqual(readdirSync(join(repo, ".github")), ["keep.txt"])
})

test("the installer leaves existing templates unchanged when the second copy fails", (t) => {
  const { root, repo } = initGitRepo(t)
  const destDir = join(repo, ".github", "ISSUE_TEMPLATE")
  mkdirSync(destDir, { recursive: true })
  const featureDest = join(destDir, "issue-feature.md")
  writeFileSync(featureDest, "local change\n")
  const pkg = join(root, "package")
  mkdirSync(join(pkg, "bin"), { recursive: true })
  mkdirSync(join(pkg, "templates"), { recursive: true })
  const script = join(pkg, "bin", "issue-template-install")
  copyFileSync(INSTALLER, script)
  chmodSync(script, 0o755)
  copyFileSync(FEATURE_TEMPLATE, join(pkg, "templates", "issue-feature.md"))
  const taskSource = join(pkg, "templates", "issue-task.md")
  copyFileSync(TASK_TEMPLATE, taskSource)
  chmodSync(taskSource, 0o000)

  const result = run(script, [repo, "--force"])
  assert.notEqual(result.status, 0)
  assert.equal(result.stdout, "")
  assert.equal(readFileSync(featureDest, "utf8"), "local change\n")
  assert.deepEqual(readdirSync(destDir), ["issue-feature.md"])
})
