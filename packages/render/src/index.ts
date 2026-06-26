#!/usr/bin/env npx tsx

import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { resolve } from "path";
import type { CollectOutput } from "@ccm/core";
import { renderHtml } from "./template.js";

const input = readFileSync(0, "utf-8");
const data: CollectOutput = JSON.parse(input);

const outputDir = resolve(process.cwd(), "output");
mkdirSync(outputDir, { recursive: true });

const html = renderHtml(data);
const outputPath = resolve(outputDir, "dashboard.html");
writeFileSync(outputPath, html);

process.stderr.write(`Dashboard generated: ${outputPath}\n`);
