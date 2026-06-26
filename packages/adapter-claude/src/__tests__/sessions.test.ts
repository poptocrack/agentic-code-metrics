import { describe, it, expect } from "vitest";
import { join } from "path";
import type {
  SessionMetrics,
  SessionIdentity,
  SessionEfficiency,
  SessionFriction,
  SessionLeadTime,
  SessionCost,
} from "@ccm/core";
import { loadSessions } from "../sessions.js";

const FIXTURES_DIR = join(import.meta.dirname, "fixtures");
const FIXTURES_MISSING_TRANSCRIPT = join(
  import.meta.dirname,
  "fixtures-missing-transcript",
);
const FIXTURES_MISSING_FACETS = join(
  import.meta.dirname,
  "fixtures-missing-facets",
);

const IDENTITY_KEYS: (keyof SessionIdentity)[] = [
  "sessionId",
  "source",
  "project",
  "date",
  "startTime",
  "firstPrompt",
  "sessionType",
  "primaryModel",
];

const EFFICIENCY_KEYS: (keyof SessionEfficiency)[] = [
  "userPrompts",
  "inputTokens",
  "outputTokens",
  "cacheWriteTokens",
  "cacheReadTokens",
  "contextSizePeak",
  "durationMinutes",
  "toolCalls",
  "topTools",
];

const FRICTION_KEYS: (keyof SessionFriction)[] = [
  "toolErrors",
  "toolCallsPerPrompt",
  "outcome",
  "frictionCounts",
  "frictionTotal",
];

const LEAD_TIME_KEYS: (keyof SessionLeadTime)[] = ["promptToPrMinutes"];

const COST_KEYS: (keyof SessionCost)[] = ["estimatedCostUsd"];

const CATEGORY_KEYS: (keyof SessionMetrics)[] = [
  "identity",
  "efficiency",
  "friction",
  "leadTime",
  "cost",
];

describe("schema conformance", () => {
  const sessions = loadSessions({ baseDir: FIXTURES_DIR });

  describe("top-level categories", () => {
    it.each(CATEGORY_KEYS)("has category: %s", (key) => {
      for (const session of sessions) {
        expect(session).toHaveProperty(key);
      }
    });

    it("has no extra top-level keys", () => {
      for (const session of sessions) {
        const extraKeys = Object.keys(session).filter(
          (k) => !CATEGORY_KEYS.includes(k as keyof SessionMetrics),
        );
        expect(extraKeys).toEqual([]);
      }
    });
  });

  describe("identity keys", () => {
    it.each(IDENTITY_KEYS)("has key: %s", (key) => {
      for (const session of sessions) {
        expect(session.identity).toHaveProperty(key);
      }
    });

    it("has no extra identity keys", () => {
      for (const session of sessions) {
        const extraKeys = Object.keys(session.identity).filter(
          (k) => !IDENTITY_KEYS.includes(k as keyof SessionIdentity),
        );
        expect(extraKeys).toEqual([]);
      }
    });
  });

  describe("efficiency keys", () => {
    it.each(EFFICIENCY_KEYS)("has key: %s", (key) => {
      for (const session of sessions) {
        expect(session.efficiency).toHaveProperty(key);
      }
    });

    it("has no extra efficiency keys", () => {
      for (const session of sessions) {
        const extraKeys = Object.keys(session.efficiency).filter(
          (k) => !EFFICIENCY_KEYS.includes(k as keyof SessionEfficiency),
        );
        expect(extraKeys).toEqual([]);
      }
    });
  });

  describe("friction keys", () => {
    it.each(FRICTION_KEYS)("has key: %s", (key) => {
      for (const session of sessions) {
        expect(session.friction).toHaveProperty(key);
      }
    });

    it("has no extra friction keys", () => {
      for (const session of sessions) {
        const extraKeys = Object.keys(session.friction).filter(
          (k) => !FRICTION_KEYS.includes(k as keyof SessionFriction),
        );
        expect(extraKeys).toEqual([]);
      }
    });
  });

  describe("lead time keys", () => {
    it.each(LEAD_TIME_KEYS)("has key: %s", (key) => {
      for (const session of sessions) {
        expect(session.leadTime).toHaveProperty(key);
      }
    });

    it("has no extra leadTime keys", () => {
      for (const session of sessions) {
        const extraKeys = Object.keys(session.leadTime).filter(
          (k) => !LEAD_TIME_KEYS.includes(k as keyof SessionLeadTime),
        );
        expect(extraKeys).toEqual([]);
      }
    });
  });

  describe("cost keys", () => {
    it.each(COST_KEYS)("has key: %s", (key) => {
      for (const session of sessions) {
        expect(session.cost).toHaveProperty(key);
      }
    });

    it("has no extra cost keys", () => {
      for (const session of sessions) {
        const extraKeys = Object.keys(session.cost).filter(
          (k) => !COST_KEYS.includes(k as keyof SessionCost),
        );
        expect(extraKeys).toEqual([]);
      }
    });
  });
});

describe("collection", () => {
  it("returns all sessions from fixtures", () => {
    const sessions = loadSessions({ baseDir: FIXTURES_DIR });
    expect(sessions).toHaveLength(2);
  });

  it("returns empty array when baseDir does not exist", () => {
    expect(loadSessions({ baseDir: "/nonexistent/path" })).toEqual([]);
  });
});

describe("incomplete sessions", () => {
  it("returns session with zeroed transcript fields when transcript is missing", () => {
    const sessions = loadSessions({ baseDir: FIXTURES_MISSING_TRANSCRIPT });
    const session = sessions.find((s) => s.identity.sessionId === "session-broken");
    expect(session).toBeDefined();
    expect(session!.efficiency.inputTokens).toBe(0);
    expect(session!.efficiency.outputTokens).toBe(0);
    expect(session!.efficiency.toolCalls).toBe(0);
    expect(session!.cost.estimatedCostUsd).toBe(0);
  });

  it("returns session with empty friction fields when facets file is missing", () => {
    const sessions = loadSessions({ baseDir: FIXTURES_MISSING_FACETS });
    const session = sessions.find((s) => s.identity.sessionId === "session-broken");
    expect(session).toBeDefined();
    expect(session!.friction.outcome).toBe("");
    expect(session!.friction.frictionCounts).toEqual({});
    expect(session!.identity.sessionType).toBe("");
  });
});

describe("filtering", () => {
  it("filters sessions by project name", () => {
    const filtered = loadSessions({
      baseDir: FIXTURES_DIR,
      project: "my-project",
    });
    expect(filtered).toHaveLength(1);
  });

  it("returns the matching session when filtering", () => {
    const filtered = loadSessions({
      baseDir: FIXTURES_DIR,
      project: "my-project",
    });
    expect(filtered[0].identity.sessionId).toBe("session-001");
  });
});

describe("session-001 — identity", () => {
  const session = loadSessions({ baseDir: FIXTURES_DIR }).find(
    (s) => s.identity.sessionId === "session-001",
  )!;

  it("sets source to claude", () => {
    expect(session.identity.source).toBe("claude");
  });

  it("extracts project name from path", () => {
    expect(session.identity.project).toBe("my-project");
  });

  it("extracts date from start_time", () => {
    expect(session.identity.date).toBe("2025-01-15");
  });

  it("preserves full startTime", () => {
    expect(session.identity.startTime).toBe("2025-01-15T09:00:00Z");
  });

  it("truncates firstPrompt to 80 chars", () => {
    expect(session.identity.firstPrompt).toBe(
      "Add user authentication with JWT tokens",
    );
  });

  it("reads sessionType from facets", () => {
    expect(session.identity.sessionType).toBe("feature");
  });

  it("identifies primaryModel as most used model", () => {
    expect(session.identity.primaryModel).toBe("claude-sonnet-4-20250514");
  });
});

describe("session-001 — efficiency", () => {
  const session = loadSessions({ baseDir: FIXTURES_DIR }).find(
    (s) => s.identity.sessionId === "session-001",
  )!;

  it("reads userPrompts from meta", () => {
    expect(session.efficiency.userPrompts).toBe(8);
  });

  it("sums inputTokens from transcript turns", () => {
    const turn1 = 800;
    const turn2 = 1200;
    const turn3 = 1000;
    expect(session.efficiency.inputTokens).toBe(turn1 + turn2 + turn3);
  });

  it("sums outputTokens from transcript turns", () => {
    const turn1 = 400;
    const turn2 = 600;
    const turn3 = 200;
    expect(session.efficiency.outputTokens).toBe(turn1 + turn2 + turn3);
  });

  it("sums cacheWriteTokens from transcript turns", () => {
    const turn1 = 200;
    const turn2 = 0;
    const turn3 = 0;
    expect(session.efficiency.cacheWriteTokens).toBe(turn1 + turn2 + turn3);
  });

  it("sums cacheReadTokens from transcript turns", () => {
    const turn1 = 100;
    const turn2 = 500;
    const turn3 = 300;
    expect(session.efficiency.cacheReadTokens).toBe(turn1 + turn2 + turn3);
  });

  it("computes contextSizePeak as max(input + cacheRead + cacheWrite) per turn", () => {
    const turn1Context = 800 + 100 + 200;
    const turn2Context = 1200 + 500 + 0;
    const turn3Context = 1000 + 300 + 0;
    const peak = Math.max(turn1Context, turn2Context, turn3Context);
    expect(session.efficiency.contextSizePeak).toBe(peak);
  });

  it("reads durationMinutes from meta", () => {
    expect(session.efficiency.durationMinutes).toBe(25);
  });

  it("counts tool_use blocks from transcript", () => {
    const readCall = 1;
    const editCall = 1;
    const bashCall = 1;
    expect(session.efficiency.toolCalls).toBe(readCall + editCall + bashCall);
  });

  it("extracts topTools with call counts", () => {
    expect(session.efficiency.topTools).toEqual({
      Read: 1,
      Edit: 1,
      Bash: 1,
    });
  });
});

describe("session-001 — friction", () => {
  const session = loadSessions({ baseDir: FIXTURES_DIR }).find(
    (s) => s.identity.sessionId === "session-001",
  )!;

  it("counts tool errors from tool_result with is_error", () => {
    expect(session.friction.toolErrors).toBe(0);
  });

  it("computes toolCallsPerPrompt as toolCalls / userPrompts", () => {
    const toolCalls = 3;
    const userPrompts = 8;
    const expected = Math.round((toolCalls / userPrompts) * 100) / 100;
    expect(session.friction.toolCallsPerPrompt).toBe(expected);
  });

  it("reads outcome from facets", () => {
    expect(session.friction.outcome).toBe("success");
  });

  it("reads frictionCounts from facets", () => {
    expect(session.friction.frictionCounts).toEqual({
      context_loss: 1,
      wrong_tool: 2,
    });
  });

  it("computes frictionTotal as sum of friction counts", () => {
    const contextLoss = 1;
    const wrongTool = 2;
    expect(session.friction.frictionTotal).toBe(contextLoss + wrongTool);
  });
});

describe("session-001 — lead time", () => {
  const session = loadSessions({ baseDir: FIXTURES_DIR }).find(
    (s) => s.identity.sessionId === "session-001",
  )!;

  it("computes promptToPrMinutes from first user prompt to gh pr create", () => {
    const firstPromptTime = new Date("2025-01-15T09:00:00Z").getTime();
    const prCreatedTime = new Date("2025-01-15T09:01:30Z").getTime();
    const expectedMinutes =
      Math.round(((prCreatedTime - firstPromptTime) / 60_000) * 10) / 10;
    expect(session.leadTime.promptToPrMinutes).toBe(expectedMinutes);
  });
});

describe("session-001 — cost", () => {
  const session = loadSessions({ baseDir: FIXTURES_DIR }).find(
    (s) => s.identity.sessionId === "session-001",
  )!;

  it("computes estimatedCostUsd using sonnet-4 pricing", () => {
    const inputTokens = 3000;
    const outputTokens = 1200;
    const cacheWriteTokens = 200;
    const cacheReadTokens = 900;

    const sonnetInputRate = 3.0;
    const sonnetOutputRate = 15.0;
    const sonnetCacheWriteRate = 3.75;
    const sonnetCacheReadRate = 0.3;

    const rawCost =
      (inputTokens / 1_000_000) * sonnetInputRate +
      (outputTokens / 1_000_000) * sonnetOutputRate +
      (cacheWriteTokens / 1_000_000) * sonnetCacheWriteRate +
      (cacheReadTokens / 1_000_000) * sonnetCacheReadRate;
    const expected = Math.round(rawCost * 10000) / 10000;

    expect(session.cost.estimatedCostUsd).toBe(expected);
  });
});

describe("session-002 — identity", () => {
  const session = loadSessions({ baseDir: FIXTURES_DIR }).find(
    (s) => s.identity.sessionId === "session-002",
  )!;

  it("sets source to claude", () => {
    expect(session.identity.source).toBe("claude");
  });

  it("extracts project name from path", () => {
    expect(session.identity.project).toBe("other-project");
  });

  it("reads sessionType from facets", () => {
    expect(session.identity.sessionType).toBe("bugfix");
  });

  it("identifies primaryModel from transcript", () => {
    expect(session.identity.primaryModel).toBe("claude-sonnet-4-20250514");
  });
});

describe("session-002 — efficiency", () => {
  const session = loadSessions({ baseDir: FIXTURES_DIR }).find(
    (s) => s.identity.sessionId === "session-002",
  )!;

  it("sums inputTokens from transcript turns", () => {
    const turn1 = 1500;
    const turn2 = 500;
    expect(session.efficiency.inputTokens).toBe(turn1 + turn2);
  });

  it("sums outputTokens from transcript turns", () => {
    const turn1 = 800;
    const turn2 = 700;
    expect(session.efficiency.outputTokens).toBe(turn1 + turn2);
  });

  it("sums cacheWriteTokens from transcript turns", () => {
    const turn1 = 0;
    const turn2 = 100;
    expect(session.efficiency.cacheWriteTokens).toBe(turn1 + turn2);
  });

  it("sums cacheReadTokens from transcript turns", () => {
    const turn1 = 200;
    const turn2 = 0;
    expect(session.efficiency.cacheReadTokens).toBe(turn1 + turn2);
  });

  it("counts tool_use blocks from transcript", () => {
    const readCall = 1;
    const editCall = 1;
    expect(session.efficiency.toolCalls).toBe(readCall + editCall);
  });
});

describe("session-002 — friction", () => {
  const session = loadSessions({ baseDir: FIXTURES_DIR }).find(
    (s) => s.identity.sessionId === "session-002",
  )!;

  it("counts tool errors from tool_result with is_error", () => {
    expect(session.friction.toolErrors).toBe(1);
  });

  it("reads outcome from facets", () => {
    expect(session.friction.outcome).toBe("partial");
  });

  it("has empty frictionCounts when facets has none", () => {
    expect(session.friction.frictionCounts).toEqual({});
  });

  it("computes frictionTotal as 0 when no friction events", () => {
    expect(session.friction.frictionTotal).toBe(0);
  });
});

describe("session-002 — lead time", () => {
  const session = loadSessions({ baseDir: FIXTURES_DIR }).find(
    (s) => s.identity.sessionId === "session-002",
  )!;

  it("returns null promptToPrMinutes when no PR was created", () => {
    expect(session.leadTime.promptToPrMinutes).toBeNull();
  });
});

describe("session-002 — cost", () => {
  const session = loadSessions({ baseDir: FIXTURES_DIR }).find(
    (s) => s.identity.sessionId === "session-002",
  )!;

  it("computes estimatedCostUsd from transcript", () => {
    const inputTokens = 2000;
    const outputTokens = 1500;
    const cacheWriteTokens = 100;
    const cacheReadTokens = 200;

    const sonnetInputRate = 3.0;
    const sonnetOutputRate = 15.0;
    const sonnetCacheWriteRate = 3.75;
    const sonnetCacheReadRate = 0.3;

    const rawCost =
      (inputTokens / 1_000_000) * sonnetInputRate +
      (outputTokens / 1_000_000) * sonnetOutputRate +
      (cacheWriteTokens / 1_000_000) * sonnetCacheWriteRate +
      (cacheReadTokens / 1_000_000) * sonnetCacheReadRate;
    const expected = Math.round(rawCost * 10000) / 10000;

    expect(session.cost.estimatedCostUsd).toBe(expected);
  });
});
