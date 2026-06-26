import type { CollectOutput, SessionMetrics, Experiment } from "@ccm/core";

export interface CollectOptions {
  project?: string;
  experiments?: string;
  loadSessions: (filter?: { project?: string }) => SessionMetrics[];
  loadExperiments: (path?: string) => Experiment[];
}

export function collect(options: CollectOptions): CollectOutput {
  const { project, experiments, loadSessions, loadExperiments } = options;

  const sessions = loadSessions(project ? { project } : undefined);
  const exps = loadExperiments(experiments);

  return {
    sessions,
    experiments: exps,
    collectedAt: new Date().toISOString(),
  };
}
