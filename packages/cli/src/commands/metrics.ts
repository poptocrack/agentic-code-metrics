import type { CollectOutput, SessionMetrics, Experiment } from "@ccm/core";

export interface MetricsOptions {
  project?: string;
  experiments?: string;
  outputDir?: string;
  loadSessions: (filter?: { project?: string }) => SessionMetrics[];
  loadExperiments: (path?: string) => Experiment[];
  renderHtml: (data: CollectOutput) => string;
  writeOutput: (html: string, outputDir?: string) => void;
}

export function metrics(options: MetricsOptions): void {
  const {
    project,
    experiments,
    outputDir,
    loadSessions,
    loadExperiments,
    renderHtml,
    writeOutput,
  } = options;

  const sessions = loadSessions(project ? { project } : undefined);
  const exps = loadExperiments(experiments);

  const collectOutput: CollectOutput = {
    sessions,
    experiments: exps,
    collectedAt: new Date().toISOString(),
  };

  const html = renderHtml(collectOutput);
  writeOutput(html, outputDir);
}
