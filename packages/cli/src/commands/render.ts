import type { CollectOutput } from "@ccm/core";

export interface RenderOptions {
  input: string;
  outputDir?: string;
  renderHtml: (data: CollectOutput) => string;
  writeOutput: (html: string, outputDir?: string) => void;
}

export function render(options: RenderOptions): void {
  const { input, outputDir, renderHtml, writeOutput } = options;

  const data: CollectOutput = JSON.parse(input);
  const html = renderHtml(data);
  writeOutput(html, outputDir);
}
