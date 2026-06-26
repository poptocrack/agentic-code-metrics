import { describe, it, expect, vi } from "vitest";
import { render } from "../commands/render.js";
import type { CollectOutput } from "@ccm/core";

const fakeCollectOutput: CollectOutput = {
  sessions: [],
  experiments: [],
  collectedAt: "2025-01-15T10:00:00Z",
};

describe("render command", () => {
  it("calls renderHtml with parsed input data", () => {
    const renderHtml = vi.fn().mockReturnValue("<html></html>");
    const writeOutput = vi.fn();

    render({
      input: JSON.stringify(fakeCollectOutput),
      renderHtml,
      writeOutput,
    });

    expect(renderHtml).toHaveBeenCalledWith(fakeCollectOutput);
  });

  it("passes rendered HTML to writeOutput", () => {
    const renderHtml = vi.fn().mockReturnValue("<html>dashboard</html>");
    const writeOutput = vi.fn();

    render({
      input: JSON.stringify(fakeCollectOutput),
      renderHtml,
      writeOutput,
    });

    expect(writeOutput).toHaveBeenCalledWith("<html>dashboard</html>", undefined);
  });

  it("uses custom outputDir when provided", () => {
    const renderHtml = vi.fn().mockReturnValue("<html></html>");
    const writeOutput = vi.fn();

    render({
      input: JSON.stringify(fakeCollectOutput),
      outputDir: "/custom/output",
      renderHtml,
      writeOutput,
    });

    expect(writeOutput).toHaveBeenCalledWith("<html></html>", "/custom/output");
  });

  it("throws on invalid JSON input", () => {
    const renderHtml = vi.fn();
    const writeOutput = vi.fn();

    expect(() =>
      render({
        input: "not json",
        renderHtml,
        writeOutput,
      }),
    ).toThrow();
  });
});
