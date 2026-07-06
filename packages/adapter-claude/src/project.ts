import { execSync } from "child_process";
import { basename, dirname, resolve } from "path";

const cache = new Map<string, string>();

export function resolveProject(dir: string): string {
  if (!dir) return "";
  const cached = cache.get(dir);
  if (cached !== undefined) return cached;
  const project = repoName(dir) ?? basename(dir);
  cache.set(dir, project);
  return project;
}

function repoName(dir: string): string | null {
  try {
    const commonDir = execSync("git rev-parse --git-common-dir", {
      cwd: dir,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (!commonDir) return null;
    return basename(dirname(resolve(dir, commonDir)));
  } catch {
    return null;
  }
}
