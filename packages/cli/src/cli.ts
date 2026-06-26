#!/usr/bin/env node

import cac from "cac";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { resolve } from "path";
import { claudeAdapter } from "@ccm/adapter-claude";
import { loadExperiments } from "@ccm/core";
import { renderHtml } from "@ccm/render";
import { collect } from "./commands/collect.js";
import { render } from "./commands/render.js";
import { metrics } from "./commands/metrics.js";
import { setup } from "./commands/setup.js";
import { ingest } from "./commands/ingest.js";
import { recordEvent } from "./commands/event.js";
import { loadSessionsFromDb } from "./commands/load-sessions.js";

const cli = cac("agentic-code-metrics");

function writeOutput(html: string, outputDir?: string): void {
  const dir = outputDir ?? resolve(process.cwd(), "output");
  mkdirSync(dir, { recursive: true });
  const outputPath = resolve(dir, "dashboard.html");
  writeFileSync(outputPath, html);
  process.stderr.write(`Dashboard generated: ${outputPath}\n`);
}

const home = process.env.HOME ?? process.env.USERPROFILE ?? "";
const defaultDbPath = `${home}/.agentic-code-metrics/metrics.db`;

cli
  .command("collect", "Collect session metrics to JSON stdout")
  .option("-p, --project <name>", "Filter by project name")
  .option("-e, --experiments <path>", "Path to experiments.yaml")
  .action(async (options) => {
    const result = await collect({
      project: options.project,
      experiments: options.experiments,
      loadSessions: (filter) => loadSessionsFromDb(defaultDbPath, filter),
      loadExperiments,
    });
    process.stdout.write(JSON.stringify(result));
  });

cli
  .command("render", "Render dashboard from JSON stdin")
  .option("-o, --output <dir>", "Output directory")
  .action((options) => {
    const input = readFileSync(0, "utf-8");
    render({
      input,
      outputDir: options.output,
      renderHtml,
      writeOutput,
    });
  });

cli
  .command("[...args]", "Collect and render (default)")
  .option("-p, --project <name>", "Filter by project name")
  .option("-e, --experiments <path>", "Path to experiments.yaml")
  .option("-o, --output <dir>", "Output directory")
  .action(async (args, options) => {
    await metrics({
      project: options.project,
      experiments: options.experiments,
      outputDir: options.output,
      loadSessions: (filter) => loadSessionsFromDb(defaultDbPath, filter),
      loadExperiments,
      renderHtml,
      writeOutput,
    });
  });

cli
  .command("setup", "Initialize data retention (database + session hook)")
  .action(async () => {
    await setup();
    process.stderr.write("Setup complete: database initialized and hook registered.\n");
  });

cli
  .command("ingest", "Ingest a session from hook stdin (called by SessionEnd hook)")
  .action(async () => {
    const raw = readFileSync(0, "utf-8");
    const input = JSON.parse(raw);
    const home = process.env.HOME ?? process.env.USERPROFILE ?? "";
    await ingest({
      dbPath: `${home}/.agentic-code-metrics/metrics.db`,
      input,
      parseTranscript: (transcriptPath, cwd) =>
        claudeAdapter.parseTranscriptToSession(transcriptPath, cwd),
    });
  });

cli
  .command("event <type>", "Record a session event from hook stdin (called by PostToolUse hook)")
  .action(async (type) => {
    const raw = readFileSync(0, "utf-8");
    const input = JSON.parse(raw);
    const home = process.env.HOME ?? process.env.USERPROFILE ?? "";
    await recordEvent({
      dbPath: `${home}/.agentic-code-metrics/metrics.db`,
      type,
      input,
    });
  });

cli.help();
cli.version("0.1.0");
cli.parse();
