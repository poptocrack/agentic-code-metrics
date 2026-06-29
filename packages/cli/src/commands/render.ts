import type { CollectOutput, SessionMetrics, Experiment } from "@ccm/core";

export interface RenderOptions {
  dbPath: string;
  project?: string;
  experiments?: string;
  outputDir?: string;
  loadSessions: (
    dbPath: string,
    filter?: { project?: string },
  ) => SessionMetrics[] | Promise<SessionMetrics[]>;
  loadExperiments: (path?: string) => Experiment[];
  renderHtml: (data: CollectOutput) => string;
  writeOutput: (html: string, outputDir?: string) => void;
}

/**
 * Génère le dashboard en lisant les sessions DIRECTEMENT depuis la base SQLite
 * (cf. ADR-007 ; supersede le pipeline collect|render d'ADR-004). Les
 * expérimentations restent lues depuis le YAML pour l'instant.
 */
export async function render(options: RenderOptions): Promise<void> {
  const {
    dbPath,
    project,
    experiments,
    outputDir,
    loadSessions,
    loadExperiments,
    renderHtml,
    writeOutput,
  } = options;

  const sessions = await loadSessions(dbPath, project ? { project } : undefined);
  const exps = loadExperiments(experiments);

  const data: CollectOutput = {
    sessions,
    experiments: exps,
    collectedAt: new Date().toISOString(),
  };

  writeOutput(renderHtml(data), outputDir);
}
