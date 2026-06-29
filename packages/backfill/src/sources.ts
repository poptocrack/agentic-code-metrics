import type { Adapter } from "@ccm/core";
import { claudeAdapter } from "@ccm/adapter-claude";

/**
 * Registre des sources connues. Ajouter un outil = enregistrer son adapter ici
 * (cf. ADR-002). Le backfill reste générique : il délègue le décodage à l'adapter.
 */
const SOURCES: Record<string, Adapter> = {
  claude: claudeAdapter,
};

export function resolveSource(name: string): Adapter {
  const adapter = SOURCES[name];
  if (!adapter) {
    const known = Object.keys(SOURCES).join(", ");
    throw new Error(`Unknown source "${name}". Known sources: ${known}`);
  }
  return adapter;
}

export function knownSources(): string[] {
  return Object.keys(SOURCES);
}
