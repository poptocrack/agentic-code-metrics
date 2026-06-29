import { recordEvent as dbRecordEvent } from "@ccm/db";

export interface EventInput {
  session_id: string;
  tool_input?: Record<string, any>;
  tool_output?: string;
}

export interface EventOptions {
  dbPath: string;
  type: string;
  input: EventInput;
}

/**
 * Capture LIVE (hook PostToolUse) : enregistre un événement horodaté en base.
 * Le filtrage spécifique à l'événement (ex. `gh pr create`) reste ici ; le
 * stockage passe par @ccm/db.
 */
export async function recordEvent(options: EventOptions): Promise<void> {
  const { dbPath, type, input } = options;

  if (type === "pr-created" && !isPrCreateCommand(input.tool_input?.command)) {
    return;
  }

  const metadata = input.tool_output
    ? JSON.stringify({ tool_input: input.tool_input, tool_output: input.tool_output })
    : JSON.stringify({ tool_input: input.tool_input });

  await dbRecordEvent(dbPath, {
    sessionId: input.session_id,
    type,
    metadata,
  });
}

function isPrCreateCommand(command: string | undefined): boolean {
  if (!command) return false;
  return /^gh\s+pr\s+create(\s|$)/.test(command.trim());
}
