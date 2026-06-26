import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { initDatabase } from "../commands/setup.js";
import { ingest, type IngestInput } from "../commands/ingest.js";
import type { SessionMetrics } from "@ccm/core";

const fakeSession: SessionMetrics = {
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

describe("ingest", () => {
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

  it("inserts a session into the database", async () => {
    const input: IngestInput = {
      session_id: "sess-001",
      transcript_path: "/fake/path/transcript.jsonl",
      cwd: "/fake/project",
    };

    await ingest({
      dbPath,
      input,
      parseTranscript: () => fakeSession,
    });

    const db = await reopenDb(dbPath);
    const rows = db.exec("SELECT session_id, project, user_prompts FROM sessions");
    expect(rows[0].values[0]).toEqual(["sess-001", "my-project", 5]);
  });

  it("stores JSON fields correctly", async () => {
    const input: IngestInput = {
      session_id: "sess-001",
      transcript_path: "/fake/path/transcript.jsonl",
      cwd: "/fake/project",
    };

    await ingest({
      dbPath,
      input,
      parseTranscript: () => fakeSession,
    });

    const db = await reopenDb(dbPath);
    const rows = db.exec("SELECT top_tools, friction_counts FROM sessions");
    expect(JSON.parse(rows[0].values[0][0] as string)).toEqual({ Read: 4, Edit: 3, Bash: 1 });
    expect(JSON.parse(rows[0].values[0][1] as string)).toEqual({ "permission-denied": 1 });
  });

  it("does nothing when parseTranscript returns null", async () => {
    const input: IngestInput = {
      session_id: "sess-001",
      transcript_path: "/nonexistent/path.jsonl",
      cwd: "/fake/project",
    };

    await ingest({
      dbPath,
      input,
      parseTranscript: () => null,
    });

    const db = await reopenDb(dbPath);
    const rows = db.exec("SELECT count(*) FROM sessions");
    expect(rows[0].values[0][0]).toBe(0);
  });

  it("replaces existing session on re-ingest (idempotent)", async () => {
    const input: IngestInput = {
      session_id: "sess-001",
      transcript_path: "/fake/path/transcript.jsonl",
      cwd: "/fake/project",
    };

    await ingest({ dbPath, input, parseTranscript: () => fakeSession });
    await ingest({ dbPath, input, parseTranscript: () => ({ ...fakeSession, efficiency: { ...fakeSession.efficiency, userPrompts: 10 } }) });

    const db = await reopenDb(dbPath);
    const rows = db.exec("SELECT user_prompts FROM sessions WHERE session_id = 'sess-001'");
    expect(rows[0].values[0][0]).toBe(10);
  });
});

async function reopenDb(dbPath: string) {
  const { readFileSync } = await import("fs");
  const initSqlJs = (await import("sql.js")).default;
  const SQL = await initSqlJs();
  return new SQL.Database(readFileSync(dbPath));
}
