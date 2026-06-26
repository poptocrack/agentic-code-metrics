#!/usr/bin/env npx tsx

import { parseArgs } from "util";
import { loadExperiments } from "@ccm/core";
import type { CollectOutput } from "@ccm/core";
import { claudeAdapter } from "./adapter.js";

const { values } = parseArgs({
  options: {
    project: { type: "string", short: "p" },
    experiments: { type: "string", short: "e" },
  },
});

const sessions = claudeAdapter.loadSessions(
  values.project ? { project: values.project } : undefined,
);

const experiments = loadExperiments(values.experiments);

const output: CollectOutput = {
  sessions,
  experiments,
  collectedAt: new Date().toISOString(),
};

process.stdout.write(JSON.stringify(output));
