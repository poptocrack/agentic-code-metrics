import type { SessionMetrics } from "@ccm/core";

export interface BackfillOptions {
  dbPath: string;
  /** Lecture en masse de l'historique d'une source (adapter.loadSessions). */
  loadSessions: (
    filter?: { project?: string },
  ) => SessionMetrics[] | Promise<SessionMetrics[]>;
  /** Garantit l'existence de la base + du schéma. */
  initDb: (dbPath: string) => Promise<void>;
  /** Écrit une session en base (upsert). */
  writeSession: (dbPath: string, session: SessionMetrics) => Promise<void>;
  project?: string;
}

export interface BackfillResult {
  count: number;
}

/**
 * Orchestration GÉNÉRIQUE du rattrapage d'historique : lit toutes les sessions
 * d'une source via son adapter et les pousse en base. Ne connaît rien au format
 * d'un outil en particulier — le décodage vit dans l'adapter (cf. ADR-002).
 */
export async function backfill(options: BackfillOptions): Promise<BackfillResult> {
  const { dbPath, loadSessions, initDb, writeSession, project } = options;

  await initDb(dbPath);

  const sessions = await loadSessions(project ? { project } : undefined);

  for (const session of sessions) {
    await writeSession(dbPath, session);
  }

  return { count: sessions.length };
}
