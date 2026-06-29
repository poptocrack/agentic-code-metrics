import { backfill, resolveSource, type BackfillResult } from "@ccm/backfill";
import { initDb, writeSession } from "@ccm/db";

export interface BackfillCommandOptions {
  dbPath: string;
  source?: string;
  project?: string;
}

/**
 * Rattrapage d'historique : lit toutes les sessions d'une source (via son
 * adapter) et les pousse en base. Câble le backfill générique (@ccm/backfill)
 * avec l'écriture @ccm/db.
 */
export async function runBackfill(
  options: BackfillCommandOptions,
): Promise<BackfillResult> {
  const adapter = resolveSource(options.source ?? "claude");

  return backfill({
    dbPath: options.dbPath,
    loadSessions: (filter) => adapter.loadSessions(filter),
    initDb,
    writeSession,
    project: options.project,
  });
}
