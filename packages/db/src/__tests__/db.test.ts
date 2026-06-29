import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, existsSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import {
  initDb,
  writeSession,
  loadSessions,
  recordEvent,
  openDb,
} from "../index.js";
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

function withProject(project: string, sessionId: string, startTime: string): SessionMetrics {
  return {
    ...fakeSession,
    identity: { ...fakeSession.identity, sessionId, project, startTime, date: startTime.slice(0, 10) },
  };
}

const thinSession: SessionMetrics = {
  ...fakeSession,
  identity: { ...fakeSession.identity, firstPrompt: "", sessionType: "" },
  efficiency: { ...fakeSession.efficiency, durationMinutes: 0 },
  friction: {
    ...fakeSession.friction,
    toolCallsPerPrompt: 0,
    outcome: "",
    frictionCounts: {},
    frictionTotal: 0,
  },
};

describe("db", () => {
  let tmp: string;
  let dbPath: string;

  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), "ccm-db-test-"));
    dbPath = join(tmp, "metrics.db");
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true });
  });

  it("initDb creates the database file with the schema", async () => {
    await initDb(dbPath);
    expect(existsSync(dbPath)).toBe(true);

    const db = await openDb(dbPath);
    const tables = db.exec(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name",
    );
    const names = tables[0].values.map((r) => r[0]);
    expect(names).toContain("sessions");
    expect(names).toContain("events");
    db.close();
  });

  it("writeSession then loadSessions round-trips the domain object", async () => {
    await initDb(dbPath);
    await writeSession(dbPath, fakeSession);

    const sessions = await loadSessions(dbPath);
    expect(sessions).toEqual([fakeSession]);
  });

  it("loadSessions returns [] when the file does not exist", async () => {
    const sessions = await loadSessions(join(tmp, "nope.db"));
    expect(sessions).toEqual([]);
  });

  it("writeSession is idempotent (upsert by session_id)", async () => {
    await initDb(dbPath);
    await writeSession(dbPath, fakeSession);
    await writeSession(dbPath, {
      ...fakeSession,
      efficiency: { ...fakeSession.efficiency, userPrompts: 99 },
    });

    const sessions = await loadSessions(dbPath);
    expect(sessions).toHaveLength(1);
    expect(sessions[0].efficiency.userPrompts).toBe(99);
  });

  it("ne dégrade pas un champ renseigné quand une réécriture apporte une valeur vide", async () => {
    await initDb(dbPath);
    await writeSession(dbPath, fakeSession);
    await writeSession(dbPath, thinSession);

    const [s] = await loadSessions(dbPath);
    expect(s.identity.firstPrompt).toBe("Fix the login bug");
    expect(s.identity.sessionType).toBe("bugfix");
    expect(s.friction.outcome).toBe("success");
    expect(s.friction.frictionCounts).toEqual({ "permission-denied": 1 });
    expect(s.friction.frictionTotal).toBe(1);
    expect(s.efficiency.durationMinutes).toBe(12);
  });

  it("renseigne un champ vide quand une réécriture apporte une valeur", async () => {
    await initDb(dbPath);
    await writeSession(dbPath, thinSession);
    await writeSession(dbPath, fakeSession);

    const [s] = await loadSessions(dbPath);
    expect(s.friction.outcome).toBe("success");
    expect(s.identity.firstPrompt).toBe("Fix the login bug");
    expect(s.efficiency.durationMinutes).toBe(12);
  });

  it("applique une nouvelle valeur non vide par-dessus l'ancienne", async () => {
    await initDb(dbPath);
    await writeSession(dbPath, fakeSession);
    await writeSession(dbPath, {
      ...fakeSession,
      friction: { ...fakeSession.friction, outcome: "partial" },
    });

    const [s] = await loadSessions(dbPath);
    expect(s.friction.outcome).toBe("partial");
  });

  it("filters by project", async () => {
    await initDb(dbPath);
    await writeSession(dbPath, withProject("project-a", "s1", "2025-06-20T09:00:00Z"));
    await writeSession(dbPath, withProject("project-b", "s2", "2025-06-20T10:00:00Z"));
    await writeSession(dbPath, withProject("project-a", "s3", "2025-06-20T11:00:00Z"));

    const sessions = await loadSessions(dbPath, { project: "project-a" });
    expect(sessions).toHaveLength(2);
    expect(sessions.every((s) => s.identity.project === "project-a")).toBe(true);
  });

  it("orders sessions by start_time descending", async () => {
    await initDb(dbPath);
    await writeSession(dbPath, withProject("p", "old", "2025-06-01T09:00:00Z"));
    await writeSession(dbPath, withProject("p", "new", "2025-06-20T09:00:00Z"));

    const sessions = await loadSessions(dbPath);
    expect(sessions[0].identity.sessionId).toBe("new");
    expect(sessions[1].identity.sessionId).toBe("old");
  });

  it("writeSession ensures the schema exists even without initDb", async () => {
    await writeSession(dbPath, fakeSession);
    const sessions = await loadSessions(dbPath);
    expect(sessions).toHaveLength(1);
  });

  it("recordEvent stores a timestamped event row", async () => {
    await initDb(dbPath);
    await recordEvent(dbPath, {
      sessionId: "sess-001",
      type: "pr-created",
      metadata: JSON.stringify({ tool_input: { command: "gh pr create" } }),
    });

    const db = await openDb(dbPath);
    const rows = db.exec("SELECT session_id, type, metadata FROM events");
    expect(rows[0].values[0][0]).toBe("sess-001");
    expect(rows[0].values[0][1]).toBe("pr-created");
    expect(JSON.parse(rows[0].values[0][2] as string)).toEqual({
      tool_input: { command: "gh pr create" },
    });
    db.close();
  });
});
