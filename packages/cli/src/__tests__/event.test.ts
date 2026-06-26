import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { initDatabase } from "../commands/setup.js";
import { recordEvent, type EventInput } from "../commands/event.js";

describe("recordEvent", () => {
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

  it("inserts a pr-created event", async () => {
    const input: EventInput = {
      session_id: "sess-001",
      tool_input: { command: "gh pr create --title 'Fix bug'" },
      tool_output: "https://github.com/org/repo/pull/42",
    };

    await recordEvent({ dbPath, type: "pr-created", input });

    const db = await reopenDb(dbPath);
    const rows = db.exec("SELECT session_id, type, metadata FROM events");
    expect(rows[0].values[0][0]).toBe("sess-001");
    expect(rows[0].values[0][1]).toBe("pr-created");

    const metadata = JSON.parse(rows[0].values[0][2] as string);
    expect(metadata.tool_input.command).toContain("gh pr create");
    expect(metadata.tool_output).toContain("pull/42");
  });

  it("stores timestamp automatically", async () => {
    const input: EventInput = {
      session_id: "sess-001",
      tool_input: { command: "gh pr create" },
    };

    await recordEvent({ dbPath, type: "pr-created", input });

    const db = await reopenDb(dbPath);
    const rows = db.exec("SELECT timestamp FROM events");
    expect(rows[0].values[0][0]).toMatch(/^\d{4}-\d{2}-\d{2}/);
  });

  it("allows multiple events for the same session", async () => {
    const input: EventInput = {
      session_id: "sess-001",
      tool_input: { command: "gh pr create" },
    };

    await recordEvent({ dbPath, type: "pr-created", input });
    await recordEvent({ dbPath, type: "pr-created", input });

    const db = await reopenDb(dbPath);
    const rows = db.exec("SELECT count(*) FROM events WHERE session_id = 'sess-001'");
    expect(rows[0].values[0][0]).toBe(2);
  });

  it("stores event without tool_output", async () => {
    const input: EventInput = {
      session_id: "sess-001",
      tool_input: { command: "gh pr create" },
    };

    await recordEvent({ dbPath, type: "pr-created", input });

    const db = await reopenDb(dbPath);
    const rows = db.exec("SELECT metadata FROM events");
    const metadata = JSON.parse(rows[0].values[0][0] as string);
    expect(metadata.tool_output).toBeUndefined();
  });

  it("rejects pr-created event when command is not gh pr create", async () => {
    const input: EventInput = {
      session_id: "sess-001",
      tool_input: { command: "gh issue list" },
      tool_output: "some output",
    };

    await recordEvent({ dbPath, type: "pr-created", input });

    const db = await reopenDb(dbPath);
    const rows = db.exec("SELECT count(*) FROM events");
    expect(rows[0].values[0][0]).toBe(0);
  });

  it("rejects pr-created event when tool_input is missing", async () => {
    const input: EventInput = {
      session_id: "sess-001",
    };

    await recordEvent({ dbPath, type: "pr-created", input });

    const db = await reopenDb(dbPath);
    const rows = db.exec("SELECT count(*) FROM events");
    expect(rows[0].values[0][0]).toBe(0);
  });

  it("accepts pr-created when command contains gh pr create with args", async () => {
    const input: EventInput = {
      session_id: "sess-001",
      tool_input: { command: "gh pr create --title 'My PR' --body 'description'" },
      tool_output: "https://github.com/org/repo/pull/99",
    };

    await recordEvent({ dbPath, type: "pr-created", input });

    const db = await reopenDb(dbPath);
    const rows = db.exec("SELECT count(*) FROM events");
    expect(rows[0].values[0][0]).toBe(1);
  });

  it("rejects pr-created when gh pr create is in a longer unrelated command", async () => {
    const input: EventInput = {
      session_id: "sess-001",
      tool_input: { command: "echo 'gh pr create' && git status" },
      tool_output: "some output",
    };

    await recordEvent({ dbPath, type: "pr-created", input });

    const db = await reopenDb(dbPath);
    const rows = db.exec("SELECT count(*) FROM events");
    expect(rows[0].values[0][0]).toBe(0);
  });
});

async function reopenDb(dbPath: string) {
  const { readFileSync } = await import("fs");
  const initSqlJs = (await import("sql.js")).default;
  const SQL = await initSqlJs();
  return new SQL.Database(readFileSync(dbPath));
}
