import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { execSync } from "child_process";
import { mkdtempSync, rmSync, mkdirSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { resolveProject } from "../project.js";

const git = (cwd: string, args: string) =>
  execSync(`git ${args}`, { cwd, stdio: ["ignore", "pipe", "ignore"] });

describe("resolveProject", () => {
  let root: string;
  let repo: string;
  let worktree: string;

  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), "ccm-project-"));
    repo = join(root, "monrepo");
    mkdirSync(repo);
    git(repo, "init -q");
    git(repo, "-c user.email=t@t -c user.name=t commit -q --allow-empty -m init");
    worktree = join(root, "monrepo-feature");
    git(repo, `worktree add -q ${worktree}`);
  });

  afterAll(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it("dérive le nom du dépôt depuis sa racine", () => {
    expect(resolveProject(repo)).toBe("monrepo");
  });

  it("rattache un worktree au projet du dépôt parent", () => {
    expect(resolveProject(worktree)).toBe("monrepo");
  });

  it("retombe sur le basename pour un chemin hors dépôt git", () => {
    expect(resolveProject("/Users/me/code/my-project")).toBe("my-project");
  });

  it("renvoie une chaîne vide pour un chemin vide", () => {
    expect(resolveProject("")).toBe("");
  });
});
