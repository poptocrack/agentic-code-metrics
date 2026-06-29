import { writeSession } from "@ccm/db";
import type { SessionMetrics } from "@ccm/core";

export interface IngestInput {
  session_id: string;
  transcript_path: string;
  cwd: string;
}

export interface IngestOptions {
  dbPath: string;
  input: IngestInput;
  parseTranscript: (transcriptPath: string, cwd: string) => SessionMetrics | null;
}

/**
 * Capture LIVE (hook SessionEnd) : parse un transcript et l'écrit en base.
 * Le décodage Claude vit dans l'adapter (parseTranscript injecté) ; l'écriture
 * en base passe par @ccm/db.
 */
export async function ingest(options: IngestOptions): Promise<void> {
  const { dbPath, input, parseTranscript } = options;

  const session = parseTranscript(input.transcript_path, input.cwd);
  if (!session) return;

  await writeSession(dbPath, session);
}
