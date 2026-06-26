import { readFileSync, writeFileSync, existsSync } from "fs";
import initSqlJs, { type Database } from "sql.js";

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

export async function recordEvent(options: EventOptions): Promise<void> {
  const { dbPath, type, input } = options;

  if (type === "pr-created" && !isPrCreateCommand(input.tool_input?.command)) {
    return;
  }

  const db = await openDatabase(dbPath);

  const metadata = input.tool_output
    ? JSON.stringify({ tool_input: input.tool_input, tool_output: input.tool_output })
    : JSON.stringify({ tool_input: input.tool_input });

  db.run(
    `INSERT INTO events (session_id, type, metadata) VALUES (?, ?, ?)`,
    [input.session_id, type, metadata]
  );

  const data = db.export();
  writeFileSync(dbPath, Buffer.from(data));
  db.close();
}

function isPrCreateCommand(command: string | undefined): boolean {
  if (!command) return false;
  return /^gh\s+pr\s+create(\s|$)/.test(command.trim());
}

async function openDatabase(dbPath: string): Promise<Database> {
  const SQL = await initSqlJs();
  if (existsSync(dbPath)) {
    const buffer = readFileSync(dbPath);
    return new SQL.Database(buffer);
  }
  return new SQL.Database();
}
