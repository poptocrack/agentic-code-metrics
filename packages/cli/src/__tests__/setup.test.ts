import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, readFileSync, writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { initDatabase } from "../commands/setup.js";
import { registerHook } from "../commands/setup.js";

describe("initDatabase", () => {
  let tmp: string;

  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), "ccm-test-"));
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true });
  });

  it("creates the database file", async () => {
    const dbPath = join(tmp, "metrics.db");
    await initDatabase(dbPath);

    const stat = readFileSync(dbPath);
    expect(stat.length).toBeGreaterThan(0);
  });

  it("creates the sessions table with expected columns", async () => {
    const dbPath = join(tmp, "metrics.db");
    const db = await initDatabase(dbPath);

    const rows = db.exec(
      "SELECT name FROM pragma_table_info('sessions') ORDER BY cid"
    );
    const columns = rows[0].values.map((r) => r[0]);

    expect(columns).toContain("session_id");
    expect(columns).toContain("source");
    expect(columns).toContain("project");
    expect(columns).toContain("date");
    expect(columns).toContain("start_time");
    expect(columns).toContain("first_prompt");
    expect(columns).toContain("session_type");
    expect(columns).toContain("primary_model");
    expect(columns).toContain("user_prompts");
    expect(columns).toContain("input_tokens");
    expect(columns).toContain("output_tokens");
    expect(columns).toContain("cache_write_tokens");
    expect(columns).toContain("cache_read_tokens");
    expect(columns).toContain("context_size_peak");
    expect(columns).toContain("duration_minutes");
    expect(columns).toContain("tool_calls");
    expect(columns).toContain("top_tools");
    expect(columns).toContain("tool_errors");
    expect(columns).toContain("tool_calls_per_prompt");
    expect(columns).toContain("outcome");
    expect(columns).toContain("friction_counts");
    expect(columns).toContain("friction_total");
    expect(columns).toContain("prompt_to_pr_minutes");
    expect(columns).toContain("estimated_cost_usd");
  });

  it("creates the events table with expected columns", async () => {
    const dbPath = join(tmp, "metrics.db");
    const db = await initDatabase(dbPath);

    const rows = db.exec(
      "SELECT name FROM pragma_table_info('events') ORDER BY cid"
    );
    const columns = rows[0].values.map((r) => r[0]);

    expect(columns).toContain("id");
    expect(columns).toContain("session_id");
    expect(columns).toContain("type");
    expect(columns).toContain("timestamp");
    expect(columns).toContain("metadata");
  });

  it("is idempotent — calling twice does not error", async () => {
    const dbPath = join(tmp, "metrics.db");
    await initDatabase(dbPath);
    await expect(initDatabase(dbPath)).resolves.not.toThrow();
  });

  it("creates parent directories if they do not exist", async () => {
    const dbPath = join(tmp, "nested", "dir", "metrics.db");
    await initDatabase(dbPath);

    const stat = readFileSync(dbPath);
    expect(stat.length).toBeGreaterThan(0);
  });
});

describe("registerHook", () => {
  let tmp: string;

  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), "ccm-test-"));
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true });
  });

  it("creates settings.json with SessionEnd and PostToolUse hooks when file does not exist", () => {
    const settingsPath = join(tmp, "settings.json");
    registerHook(settingsPath);

    const settings = JSON.parse(readFileSync(settingsPath, "utf-8"));
    expect(settings.hooks.SessionEnd).toHaveLength(1);
    expect(settings.hooks.SessionEnd[0].hooks[0].type).toBe("command");
    expect(settings.hooks.SessionEnd[0].hooks[0].command).toContain(
      "agentic-code-metrics ingest"
    );

    expect(settings.hooks.PostToolUse).toHaveLength(1);
    expect(settings.hooks.PostToolUse[0].matcher).toBe("Bash");
    expect(settings.hooks.PostToolUse[0].hooks[0].if).toBe("Bash(gh pr create*)");
    expect(settings.hooks.PostToolUse[0].hooks[0].command).toContain(
      "agentic-code-metrics event pr-created"
    );
  });

  it("preserves existing settings when adding hook", () => {
    const settingsPath = join(tmp, "settings.json");
    writeFileSync(
      settingsPath,
      JSON.stringify({ model: "claude-opus-4", env: { FOO: "bar" } })
    );

    registerHook(settingsPath);

    const settings = JSON.parse(readFileSync(settingsPath, "utf-8"));
    expect(settings.model).toBe("claude-opus-4");
    expect(settings.env.FOO).toBe("bar");
    expect(settings.hooks.SessionEnd).toHaveLength(1);
  });

  it("preserves existing hooks when adding the ingest hook", () => {
    const settingsPath = join(tmp, "settings.json");
    writeFileSync(
      settingsPath,
      JSON.stringify({
        hooks: {
          SessionEnd: [
            { matcher: "other", hooks: [{ type: "command", command: "echo hi" }] },
          ],
        },
      })
    );

    registerHook(settingsPath);

    const settings = JSON.parse(readFileSync(settingsPath, "utf-8"));
    expect(settings.hooks.SessionEnd).toHaveLength(2);
  });

  it("is idempotent — does not duplicate hooks on second call", () => {
    const settingsPath = join(tmp, "settings.json");
    registerHook(settingsPath);
    registerHook(settingsPath);

    const settings = JSON.parse(readFileSync(settingsPath, "utf-8"));
    const ingestHooks = settings.hooks.SessionEnd.filter((h: any) =>
      h.hooks.some((cmd: any) => cmd.command.includes("agentic-code-metrics ingest"))
    );
    expect(ingestHooks).toHaveLength(1);

    const prHooks = settings.hooks.PostToolUse.filter((h: any) =>
      h.hooks.some((cmd: any) => cmd.command.includes("agentic-code-metrics event pr-created"))
    );
    expect(prHooks).toHaveLength(1);
  });

  it("creates parent directories if they do not exist", () => {
    const settingsPath = join(tmp, "nested", ".claude", "settings.json");
    registerHook(settingsPath);

    const settings = JSON.parse(readFileSync(settingsPath, "utf-8"));
    expect(settings.hooks.SessionEnd).toHaveLength(1);
  });
});
