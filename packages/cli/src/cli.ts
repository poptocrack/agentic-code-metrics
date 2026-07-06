#!/usr/bin/env node

import cac from "cac";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { resolve } from "path";
import { claudeAdapter } from "@ccm/adapter-claude";
import { loadExperiments } from "@ccm/core";
import { loadSessions } from "@ccm/db";
import { renderHtml } from "@ccm/render";
import { render } from "./commands/render.js";
import { runBackfill } from "./commands/backfill.js";
import { setup } from "./commands/setup.js";
import { ingest } from "./commands/ingest.js";
import { recordEvent } from "./commands/event.js";
import { checkForUpdate, currentVersion } from "./version-check.js";

const cli = cac("agentic-code-metrics");

function writeOutput(html: string, outputDir?: string): void {
  const dir = outputDir ?? resolve(process.cwd(), "output");
  mkdirSync(dir, { recursive: true });
  const outputPath = resolve(dir, "dashboard.html");
  writeFileSync(outputPath, html);
  process.stderr.write(`Dashboard generated: ${outputPath}\n`);
}

const home = process.env.HOME ?? process.env.USERPROFILE ?? "";
// `CCM_DB_PATH` permet de pointer une autre base (tests e2e isolés, debug)
// sans toucher à la base de production `~/.agentic-code-metrics/metrics.db`.
const defaultDbPath =
  process.env.CCM_DB_PATH ?? `${home}/.agentic-code-metrics/metrics.db`;

async function renderDashboard(options: {
  project?: string;
  experiments?: string;
  output?: string;
}): Promise<void> {
  await render({
    dbPath: defaultDbPath,
    project: options.project,
    experiments: options.experiments,
    outputDir: options.output,
    loadSessions,
    loadExperiments,
    renderHtml,
    writeOutput,
  });
  await checkForUpdate();
}

cli
  .command("render", "Render the dashboard from the SQLite database")
  .alias("")
  .option("-p, --project <name>", "Filter by project name")
  .option("-e, --experiments <path>", "Path to experiments.yaml")
  .option("-o, --output <dir>", "Output directory")
  .action(renderDashboard);

cli
  .command("backfill", "Import historical sessions from a source into the database")
  .option("-s, --source <name>", "Source to backfill (default: claude)")
  .option("-p, --project <name>", "Filter by project name")
  .action(async (options) => {
    const result = await runBackfill({
      dbPath: defaultDbPath,
      source: options.source,
      project: options.project,
    });
    process.stderr.write(`Backfill complete: ${result.count} sessions imported.\n`);
    await checkForUpdate();
  });

cli
  .command("setup", "Initialize data retention (database + session hooks)")
  .action(async () => {
    await setup();
    process.stderr.write("Setup complete: database initialized and hooks registered.\n");
    await checkForUpdate();
  });

cli
  .command("ingest", "Ingest a session from hook stdin (called by SessionEnd hook)")
  .action(async () => {
    const input = JSON.parse(readFileSync(0, "utf-8"));
    await ingest({
      dbPath: defaultDbPath,
      input,
      parseTranscript: (transcriptPath, cwd) =>
        claudeAdapter.parseTranscriptToSession(transcriptPath, cwd),
    });
  });

cli
  .command("event <type>", "Record a session event from hook stdin (called by PostToolUse hook)")
  .action(async (type) => {
    const input = JSON.parse(readFileSync(0, "utf-8"));
    await recordEvent({ dbPath: defaultDbPath, type, input });
  });

cli.help();
cli.version(currentVersion());
cli.parse();
