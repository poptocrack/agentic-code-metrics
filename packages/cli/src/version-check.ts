import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

const REGISTRY_URL = "https://registry.npmjs.org/agentic-code-metrics/latest";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 1500;

export function isNewer(latest: string, current: string): boolean {
  const parse = (v: string) =>
    v.replace(/^v/, "").split(".").map((n) => parseInt(n, 10) || 0);
  const [la = 0, lb = 0, lc = 0] = parse(latest);
  const [ca = 0, cb = 0, cc = 0] = parse(current);
  if (la !== ca) return la > ca;
  if (lb !== cb) return lb > cb;
  return lc > cc;
}

export function currentVersion(): string {
  const pkgPath = resolve(dirname(fileURLToPath(import.meta.url)), "../package.json");
  return JSON.parse(readFileSync(pkgPath, "utf-8")).version;
}

function cachePath(): string | null {
  const home = process.env.HOME ?? process.env.USERPROFILE;
  return home ? resolve(home, ".agentic-code-metrics", "update-check.json") : null;
}

async function fetchLatest(): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(REGISTRY_URL, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as { version?: unknown };
    return typeof data.version === "string" ? data.version : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveLatest(): Promise<string | null> {
  const path = cachePath();
  const now = Date.now();
  if (path) {
    try {
      const cache = JSON.parse(readFileSync(path, "utf-8"));
      if (typeof cache.latest === "string" && now - cache.checkedAt < CACHE_TTL_MS) {
        return cache.latest;
      }
    } catch {}
  }
  const latest = await fetchLatest();
  if (latest && path) {
    try {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, JSON.stringify({ latest, checkedAt: now }));
    } catch {}
  }
  return latest;
}

function notify(current: string, latest: string): void {
  process.stderr.write(
    `\n📦 agentic-code-metrics ${current} → ${latest} disponible.\n` +
      `   Global : npm install -g agentic-code-metrics@latest\n` +
      `   npx    : npx agentic-code-metrics@latest <commande> (ou videz ~/.npm/_npx)\n\n`
  );
}

export async function checkForUpdate(): Promise<void> {
  if (process.env.CCM_NO_UPDATE_CHECK) return;
  try {
    const current = currentVersion();
    const latest = await resolveLatest();
    if (latest && isNewer(latest, current)) notify(current, latest);
  } catch {}
}
