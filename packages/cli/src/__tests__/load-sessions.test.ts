import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import initSqlJs from "sql.js";
import { initDatabase } from "../commands/setup.js";
import { loadSessionsFromDb } from "../commands/load-sessions.js";
import type { SessionMetrics } from "@ccm/core";

const SEED_SQL = `INSERT INTO sessions (
  session_id, source, project, date, start_time, first_prompt, session_type, primary_model,
  user_prompts, input_tokens, output_tokens, cache_write_tokens, cache_read_tokens,
  context_size_peak, duration_minutes, tool_calls, top_tools,
  tool_errors, tool_calls_per_prompt, outcome, friction_counts, friction_total,
  prompt_to_pr_minutes, estimated_cost_usd
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

function seedSession(db: any, overrides: Partial<{
  sessionId: string;
  project: string;
  startTime: string;
  promptToPrMinutes: number | null;
}> = {}) {
  const defaults = {
    sessionId: "sess-001",
    project: "my-project",
    startTime: "2025-06-20T09:00:00Z",
    promptToPrMinutes: 12,
  };
  const s = { ...defaults, ...overrides };

  db.run(SEED_SQL, [
    s.sessionId,
    "claude",
    s.project,
    s.startTime.slice(0, 10),
    s.startTime,
    "Fix the login bug",
    "bugfix",
    "claude-sonnet-4-20250514",
    5,
    10000,
    5000,
    100,
    200,
    15000,
    12,
    8,
    JSON.stringify({ Read: 4, Edit: 3, Bash: 1 }),
    1,
    1.6,
    "success",
    JSON.stringify({ "permission-denied": 1 }),
    1,
    s.promptToPrMinutes,
    0.15,
  ]);
}

describe("loadSessionsFromDb", () => {
  let tmp: string;
  let dbPath: string;

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), "ccm-test-"));
    dbPath = join(tmp, "metrics.db");
    await initDatabase(dbPath);
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true });
  });

  it("returns empty array when no sessions exist", async () => {
    const sessions = await loadSessionsFromDb(dbPath);
    expect(sessions).toEqual([]);
  });

  it("returns empty array when database file does not exist", async () => {
    const sessions = await loadSessionsFromDb("/nonexistent/path/metrics.db");
    expect(sessions).toEqual([]);
  });

  it("returns all sessions when no filter provided", async () => {
    const db = await openDb(dbPath);
    seedSession(db, { sessionId: "sess-001", project: "project-a" });
    seedSession(db, { sessionId: "sess-002", project: "project-b" });
    persist(db, dbPath);

    const sessions = await loadSessionsFromDb(dbPath);
    expect(sessions).toHaveLength(2);
  });

  it("filters by project", async () => {
    const db = await openDb(dbPath);
    seedSession(db, { sessionId: "sess-001", project: "project-a" });
    seedSession(db, { sessionId: "sess-002", project: "project-b" });
    seedSession(db, { sessionId: "sess-003", project: "project-a" });
    persist(db, dbPath);

    const sessions = await loadSessionsFromDb(dbPath, { project: "project-a" });
    expect(sessions).toHaveLength(2);
    expect(sessions.every((s) => s.identity.project === "project-a")).toBe(true);
  });

  it("maps all columns to SessionMetrics correctly", async () => {
    const db = await openDb(dbPath);
    seedSession(db);
    persist(db, dbPath);

    const [session] = await loadSessionsFromDb(dbPath);

    const expected: SessionMetrics = {
      identity: {
        sessionId: "sess-001",
        source: "claude",
        project: "my-project",
        date: "2025-06-20",
        startTime: "2025-06-20T09:00:00Z",
        firstPrompt: "Fix the login bug",
        sessionType: "bugfix",
        primaryModel: "claude-sonnet-4-20250514",
      },
      efficiency: {
        userPrompts: 5,
        inputTokens: 10000,
        outputTokens: 5000,
        cacheWriteTokens: 100,
        cacheReadTokens: 200,
        contextSizePeak: 15000,
        durationMinutes: 12,
        toolCalls: 8,
        topTools: { Read: 4, Edit: 3, Bash: 1 },
      },
      friction: {
        toolErrors: 1,
        toolCallsPerPrompt: 1.6,
        outcome: "success",
        frictionCounts: { "permission-denied": 1 },
        frictionTotal: 1,
      },
      leadTime: { promptToPrMinutes: 12 },
      cost: { estimatedCostUsd: 0.15 },
    };

    expect(session).toEqual(expected);
  });

  it("handles null prompt_to_pr_minutes", async () => {
    const db = await openDb(dbPath);
    seedSession(db, { promptToPrMinutes: null });
    persist(db, dbPath);

    const [session] = await loadSessionsFromDb(dbPath);
    expect(session.leadTime.promptToPrMinutes).toBeNull();
  });

  it("orders sessions by start_time descending", async () => {
    const db = await openDb(dbPath);
    seedSession(db, { sessionId: "sess-old", startTime: "2025-06-01T09:00:00Z" });
    seedSession(db, { sessionId: "sess-new", startTime: "2025-06-20T09:00:00Z" });
    persist(db, dbPath);

    const sessions = await loadSessionsFromDb(dbPath);
    expect(sessions[0].identity.sessionId).toBe("sess-new");
    expect(sessions[1].identity.sessionId).toBe("sess-old");
  });
});

async function openDb(dbPath: string) {
  const SQL = await initSqlJs();
  return new SQL.Database(readFileSync(dbPath));
}

function persist(db: any, dbPath: string) {
  writeFileSync(dbPath, Buffer.from(db.export()));
  db.close();
}
