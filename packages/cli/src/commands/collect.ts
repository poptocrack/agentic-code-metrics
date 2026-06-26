import type { CollectOutput, SessionMetrics, Experiment } from "@ccm/core";

export interface CollectOptions {
  project?: string;
  experiments?: string;
  loadSessions: (filter?: { project?: string }) => SessionMetrics[] | Promise<SessionMetrics[]>;
  loadExperiments: (path?: string) => Experiment[];
}

export async function collect(options: CollectOptions): Promise<CollectOutput> {
  const { project, experiments, loadSessions, loadExperiments } = options;

  const sessions = await loadSessions(project ? { project } : undefined);
  const exps = loadExperiments(experiments);

  return {
    sessions,
    experiments: exps,
    collectedAt: new Date().toISOString(),
  };
}
