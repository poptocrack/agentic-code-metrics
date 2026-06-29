import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { registerHook, setup } from "../commands/setup.js";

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

describe("setup", () => {
  let tmp: string;

  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), "ccm-test-"));
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true });
  });

  it("initializes the database and registers the hooks", async () => {
    const dbPath = join(tmp, "data", "metrics.db");
    const settingsPath = join(tmp, ".claude", "settings.json");

    await setup({ dbPath, settingsPath });

    expect(existsSync(dbPath)).toBe(true);
    const settings = JSON.parse(readFileSync(settingsPath, "utf-8"));
    expect(settings.hooks.SessionEnd).toHaveLength(1);
    expect(settings.hooks.PostToolUse).toHaveLength(1);
  });
});
