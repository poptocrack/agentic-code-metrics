import { join } from "path";
import { homedir } from "os";

const DEFAULT_BASE_DIR = join(homedir(), ".claude");

export function getSessionMetaDir(baseDir?: string): string {
  return join(baseDir ?? DEFAULT_BASE_DIR, "usage-data", "session-meta");
}

export function getFacetsDir(baseDir?: string): string {
  return join(baseDir ?? DEFAULT_BASE_DIR, "usage-data", "facets");
}

export function getProjectsDir(baseDir?: string): string {
  return join(baseDir ?? DEFAULT_BASE_DIR, "projects");
}
