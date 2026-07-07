import { describe, it, expect } from "vitest";
import { groupByWeek } from "../charts.js";
import type { SessionMetrics } from "@ccm/core";

function makeSession(overrides: Partial<SessionMetrics["identity"]>): SessionMetrics {
  return {
    identity: {
      sessionId: "sess-001",
      source: "claude",
      project: "my-project",
      date: "2025-06-20",
      startTime: "2025-06-20T09:00:00Z",
      firstPrompt: "Fix the login bug",
      sessionType: "bugfix",
      primaryModel: "claude-sonnet-4-20250514",
      ...overrides,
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
}

describe("groupByWeek", () => {
  it("groups sessions by the Monday of their week", () => {
    const friday = makeSession({ sessionId: "s1", startTime: "2025-06-20T09:00:00Z" });
    const sunday = makeSession({ sessionId: "s2", startTime: "2025-06-22T09:00:00Z" });
    const nextMonday = makeSession({ sessionId: "s3", startTime: "2025-06-23T09:00:00Z" });

    const weekly = groupByWeek([friday, sunday, nextMonday]);

    expect(weekly.map((w) => w.week)).toEqual(["2025-06-16", "2025-06-23"]);
    expect(weekly[0].sessions).toHaveLength(2);
    expect(weekly[1].sessions).toHaveLength(1);
  });

  it("skips sessions with an invalid startTime instead of crashing", () => {
    const valid = makeSession({ sessionId: "s1" });
    const empty = makeSession({ sessionId: "s2", startTime: "" });
    const garbage = makeSession({ sessionId: "s3", startTime: "not-a-date" });

    const weekly = groupByWeek([valid, empty, garbage]);

    expect(weekly).toHaveLength(1);
    expect(weekly[0].sessions).toEqual([valid]);
  });

  it("returns an empty array when every session has an invalid startTime", () => {
    const empty = makeSession({ startTime: "" });

    expect(groupByWeek([empty])).toEqual([]);
  });
});
