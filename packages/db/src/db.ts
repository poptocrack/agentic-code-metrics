import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { dirname } from "path";
import initSqlJs, { type Database } from "sql.js";
import type { SessionMetrics } from "@ccm/core";
import { SCHEMA, SESSION_COLUMNS } from "./schema.js";
import { sessionToRow, rowToSession } from "./mappers.js";
import type { SessionEvent, SessionRow } from "./types.js";

// --- Primitives bas niveau (sur un handle Database, synchrones) ---------------

/** Ouvre la base (ou en crée une vide si le fichier n'existe pas). */
export async function openDb(dbPath: string): Promise<Database> {
  const SQL = await initSqlJs();
  if (existsSync(dbPath)) {
    return new SQL.Database(readFileSync(dbPath));
  }
  return new SQL.Database();
}

/** Crée les tables si elles n'existent pas. Idempotent. */
export function initSchema(db: Database): void {
  db.run(SCHEMA);
}

/** Persiste le contenu de la base dans le fichier. */
export function saveDb(db: Database, dbPath: string): void {
  mkdirSync(dirname(dbPath), { recursive: true });
  writeFileSync(dbPath, Buffer.from(db.export()));
}

function isBlank(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    value === "" ||
    value === 0 ||
    value === "{}" ||
    value === "[]"
  );
}

function readRow(db: Database, sessionId: string): SessionRow | null {
  const stmt = db.prepare("SELECT * FROM sessions WHERE session_id = ?");
  stmt.bind([sessionId]);
  const row = stmt.step()
    ? (stmt.getAsObject() as unknown as SessionRow)
    : null;
  stmt.free();
  return row;
}

function mergeRows(existing: SessionRow, incoming: SessionRow): SessionRow {
  const merged = { ...existing };
  for (const column of SESSION_COLUMNS) {
    const key = column as keyof SessionRow;
    if (!isBlank(incoming[key])) {
      (merged[key] as SessionRow[typeof key]) = incoming[key];
    }
  }
  return merged;
}

/**
 * Écrit une session par `session_id`, en enrichissant sans dégrader : une
 * valeur vide (chaîne vide, 0, `{}`, null) n'écrase jamais une valeur déjà
 * renseignée. L'ordre d'écriture (hook live vs backfill) devient indifférent.
 */
export function upsertSession(db: Database, session: SessionMetrics): void {
  const incoming = sessionToRow(session);
  const existing = readRow(db, incoming.session_id);
  const row = existing ? mergeRows(existing, incoming) : incoming;
  const placeholders = SESSION_COLUMNS.map(() => "?").join(", ");
  const values = SESSION_COLUMNS.map((c) => row[c as keyof SessionRow]);
  db.run(
    `INSERT OR REPLACE INTO sessions (${SESSION_COLUMNS.join(", ")}) VALUES (${placeholders})`,
    values,
  );
}

/** Lit les sessions (optionnellement filtrées), triées par start_time décroissant. */
export function querySessions(
  db: Database,
  filter?: { project?: string },
): SessionMetrics[] {
  let query = "SELECT * FROM sessions";
  const params: string[] = [];

  if (filter?.project) {
    query += " WHERE project = ?";
    params.push(filter.project);
  }

  query += " ORDER BY start_time DESC";

  const stmt = db.prepare(query);
  if (params.length) stmt.bind(params);

  const sessions: SessionMetrics[] = [];
  while (stmt.step()) {
    sessions.push(rowToSession(stmt.getAsObject()));
  }
  stmt.free();

  return sessions;
}

/** Insère un événement horodaté. */
export function insertEvent(db: Database, event: SessionEvent): void {
  db.run(`INSERT INTO events (session_id, type, metadata) VALUES (?, ?, ?)`, [
    event.sessionId,
    event.type,
    event.metadata ?? null,
  ]);
}

// --- API niveau chemin (ouvre / mute / persiste / ferme) ----------------------

/** Crée le fichier de base et son schéma. */
export async function initDb(dbPath: string): Promise<void> {
  const db = await openDb(dbPath);
  initSchema(db);
  saveDb(db, dbPath);
  db.close();
}

/** Écrit une session dans la base (garantit le schéma au passage). */
export async function writeSession(
  dbPath: string,
  session: SessionMetrics,
): Promise<void> {
  const db = await openDb(dbPath);
  initSchema(db);
  upsertSession(db, session);
  saveDb(db, dbPath);
  db.close();
}

/** Lit les sessions depuis le fichier de base. Retourne [] si absent. */
export async function loadSessions(
  dbPath: string,
  filter?: { project?: string },
): Promise<SessionMetrics[]> {
  if (!existsSync(dbPath)) return [];
  const db = await openDb(dbPath);
  const sessions = querySessions(db, filter);
  db.close();
  return sessions;
}

/** Enregistre un événement dans la base (garantit le schéma au passage). */
export async function recordEvent(
  dbPath: string,
  event: SessionEvent,
): Promise<void> {
  const db = await openDb(dbPath);
  initSchema(db);
  insertEvent(db, event);
  saveDb(db, dbPath);
  db.close();
}
