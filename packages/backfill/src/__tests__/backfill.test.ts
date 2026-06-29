import { describe, it, expect, vi } from "vitest";
import { backfill } from "../backfill.js";
import type { SessionMetrics } from "@ccm/core";

function fakeSession(sessionId: string, project = "my-project"): SessionMetrics {
  return {
    identity: {
      sessionId,
      source: "claude",
      project,
      date: "2025-06-20",
      startTime: "2025-06-20T09:00:00Z",
      firstPrompt: "do a thing",
      sessionType: "feature",
      primaryModel: "claude-sonnet-4-20250514",
    },
    efficiency: {
      userPrompts: 1,
      inputTokens: 1,
      outputTokens: 1,
      cacheWriteTokens: 0,
      cacheReadTokens: 0,
      contextSizePeak: 1,
      durationMinutes: 1,
      toolCalls: 0,
      topTools: {},
    },
    friction: {
      toolErrors: 0,
      toolCallsPerPrompt: 0,
      outcome: "success",
      frictionCounts: {},
      frictionTotal: 0,
    },
    leadTime: { promptToPrMinutes: null },
    cost: { estimatedCostUsd: 0 },
  };
}

describe("backfill", () => {
  it("ensures the schema then writes every session, returning the count", async () => {
    const sessions = [fakeSession("s1"), fakeSession("s2"), fakeSession("s3")];
    const initDb = vi.fn().mockResolvedValue(undefined);
    const writeSession = vi.fn().mockResolvedValue(undefined);

    const result = await backfill({
      dbPath: "/tmp/x.db",
      loadSessions: () => sessions,
      initDb,
      writeSession,
    });

    expect(initDb).toHaveBeenCalledWith("/tmp/x.db");
    expect(writeSession).toHaveBeenCalledTimes(3);
    expect(writeSession).toHaveBeenNthCalledWith(1, "/tmp/x.db", sessions[0]);
    expect(writeSession).toHaveBeenNthCalledWith(3, "/tmp/x.db", sessions[2]);
    expect(result.count).toBe(3);
  });

  it("initializes the schema before writing (so the table exists)", async () => {
    const order: string[] = [];
    const initDb = vi.fn().mockImplementation(async () => {
      order.push("init");
    });
    const writeSession = vi.fn().mockImplementation(async () => {
      order.push("write");
    });

    await backfill({
      dbPath: "/tmp/x.db",
      loadSessions: () => [fakeSession("s1")],
      initDb,
      writeSession,
    });

    expect(order).toEqual(["init", "write"]);
  });

  it("passes the project filter through to the adapter loadSessions", async () => {
    const loadSessions = vi.fn().mockReturnValue([]);

    await backfill({
      dbPath: "/tmp/x.db",
      project: "my-project",
      loadSessions,
      initDb: vi.fn().mockResolvedValue(undefined),
      writeSession: vi.fn().mockResolvedValue(undefined),
    });

    expect(loadSessions).toHaveBeenCalledWith({ project: "my-project" });
  });

  it("passes no filter when no project is given", async () => {
    const loadSessions = vi.fn().mockReturnValue([]);

    await backfill({
      dbPath: "/tmp/x.db",
      loadSessions,
      initDb: vi.fn().mockResolvedValue(undefined),
      writeSession: vi.fn().mockResolvedValue(undefined),
    });

    expect(loadSessions).toHaveBeenCalledWith(undefined);
  });

  it("returns count 0 when the adapter finds nothing", async () => {
    const result = await backfill({
      dbPath: "/tmp/x.db",
      loadSessions: () => [],
      initDb: vi.fn().mockResolvedValue(undefined),
      writeSession: vi.fn().mockResolvedValue(undefined),
    });

    expect(result.count).toBe(0);
  });
});
