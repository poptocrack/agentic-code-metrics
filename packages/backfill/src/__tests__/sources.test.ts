import { describe, it, expect } from "vitest";
import { resolveSource } from "../sources.js";

describe("resolveSource", () => {
  it("resolves the claude adapter", () => {
    const adapter = resolveSource("claude");
    expect(adapter.name).toBe("claude");
    expect(typeof adapter.loadSessions).toBe("function");
  });

  it("throws on an unknown source", () => {
    expect(() => resolveSource("codex")).toThrow(/unknown source/i);
  });
});
