import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import type { Experiment } from "./types.js";

export function loadExperiments(filePath?: string): Experiment[] {
  const path = filePath ?? resolve(process.cwd(), "experiments.yaml");

  if (!existsSync(path)) return [];

  const content = readFileSync(path, "utf-8");
  const experiments: Experiment[] = [];

  let current: Partial<Experiment> | null = null;
  let inProjects = false;

  for (const line of content.split("\n")) {
    const trimmed = line.trim();

    if (trimmed.startsWith("- name:")) {
      if (current?.name && current?.date) {
        experiments.push(current as Experiment);
      }
      current = {
        name: trimmed
          .replace("- name:", "")
          .trim()
          .replace(/^["']|["']$/g, ""),
      };
      inProjects = false;
    } else if (current && trimmed.startsWith("date:")) {
      current.date = trimmed
        .replace("date:", "")
        .trim()
        .replace(/^["']|["']$/g, "");
      inProjects = false;
    } else if (current && trimmed.startsWith("description:")) {
      current.description = trimmed
        .replace("description:", "")
        .trim()
        .replace(/^["']|["']$/g, "");
      inProjects = false;
    } else if (current && trimmed.startsWith("projects:")) {
      inProjects = true;
      current.projects = [];
      const inline = trimmed.replace("projects:", "").trim();
      if (inline.startsWith("[")) {
        current.projects = inline
          .replace(/^\[|\]$/g, "")
          .split(",")
          .map((s) => s.trim().replace(/^["']|["']$/g, ""))
          .filter(Boolean);
        inProjects = false;
      }
    } else if (inProjects && current && trimmed.startsWith("-")) {
      current.projects = current.projects ?? [];
      current.projects.push(
        trimmed.replace(/^-\s*/, "").replace(/^["']|["']$/g, ""),
      );
    } else if (
      trimmed &&
      !trimmed.startsWith("#") &&
      !trimmed.startsWith("experiments:")
    ) {
      inProjects = false;
    }
  }

  if (current?.name && current?.date) {
    experiments.push(current as Experiment);
  }

  return experiments;
}
