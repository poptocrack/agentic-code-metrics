export interface MetricDoc {
  key: string;
  name: string;
  description: string;
  unit: string;
  source: string;
  sourceKey: DataSourceDoc["key"];
  category: "efficiency" | "friction" | "leadTime" | "cost";
}

export type DataSourceAvailability = "live" | "insights" | "hook";

export interface DataSourceDoc {
  key: "transcript" | "session-meta" | "facets" | "event";
  name: string;
  description: string;
  location: string;
  availability: DataSourceAvailability;
  retention: string;
  note: string;
}

export const METRIC_DOCS: MetricDoc[] = [
  {
    key: "sessions",
    name: "Sessions",
    description: "Nombre total de sessions analysées",
    unit: "count",
    source: "session-meta",
    sourceKey: "session-meta",
    category: "efficiency",
  },
  {
    key: "prompts-per-session",
    name: "Prompts / session",
    description: "Nombre de messages utilisateur par session",
    unit: "count",
    source: "session-meta.user_message_count",
    sourceKey: "session-meta",
    category: "efficiency",
  },
  {
    key: "tokens-input",
    name: "Tokens (input)",
    description: "Total tokens envoyés au modèle",
    unit: "count",
    source: "transcript usage.input_tokens",
    sourceKey: "transcript",
    category: "efficiency",
  },
  {
    key: "tokens-output",
    name: "Tokens (output)",
    description: "Total tokens générés par le modèle",
    unit: "count",
    source: "transcript usage.output_tokens",
    sourceKey: "transcript",
    category: "efficiency",
  },
  {
    key: "context-peak",
    name: "Context peak",
    description: "Plus grand contexte atteint dans une session (input + cache)",
    unit: "tokens",
    source: "transcript calculé",
    sourceKey: "transcript",
    category: "efficiency",
  },
  {
    key: "duration",
    name: "Duration",
    description: "Durée totale de la session",
    unit: "minutes",
    source: "session-meta.duration_minutes",
    sourceKey: "session-meta",
    category: "efficiency",
  },
  {
    key: "friction-rate",
    name: "Friction rate",
    description:
      "Pourcentage de sessions avec au moins un événement de friction",
    unit: "%",
    source: "facets.friction_counts",
    sourceKey: "facets",
    category: "friction",
  },
  {
    key: "friction-events",
    name: "Friction events",
    description:
      "Nombre total d'événements de friction par session (dashboard : médiane par session, sur sessions touchées uniquement)",
    unit: "count",
    source: "facets.friction_counts",
    sourceKey: "facets",
    category: "friction",
  },
  {
    key: "tool-errors",
    name: "Tool errors",
    description: "Nombre d'appels d'outils qui échouent (dashboard : médiane par session)",
    unit: "count",
    source: "transcript tool_result.is_error",
    sourceKey: "transcript",
    category: "friction",
  },
  {
    key: "tool-calls-per-prompt",
    name: "Tool calls / prompt",
    description:
      "Ratio autonomie — combien d'actions l'assistant prend par prompt",
    unit: "ratio",
    source: "calculé",
    sourceKey: "transcript",
    category: "friction",
  },
  {
    key: "prompt-to-pr",
    name: "Prompt → PR",
    description: "Temps entre le premier prompt et la création de la PR",
    unit: "minutes",
    source: "transcript (gh pr create timestamp - first prompt timestamp)",
    sourceKey: "transcript",
    category: "leadTime",
  },
  {
    key: "cost-per-session",
    name: "Cost / session",
    description: "Coût estimé basé sur les tokens × pricing du modèle",
    unit: "USD",
    source: "transcript calculé",
    sourceKey: "transcript",
    category: "cost",
  },
];

export const DATA_SOURCES: DataSourceDoc[] = [
  {
    key: "transcript",
    name: "Transcript",
    description:
      "Enregistrement complet de la session : messages, tool calls et usage de tokens par tour.",
    location: "~/.claude/projects/<hash>/<session>.jsonl",
    availability: "live",
    retention: "~30 jours",
    note: "Lu directement sur le système de fichiers, sans action de votre part. C'est la seule source disponible à la volée.",
  },
  {
    key: "session-meta",
    name: "Session meta",
    description:
      "Métadonnées agrégées de session : durée, nombre de prompts, tokens.",
    location: "~/.claude/usage-data/session-meta/<session>.json",
    availability: "insights",
    retention: "écrasé à chaque /insights",
    note: "Non récupérable à la volée : ces fichiers ne sont écrits que lorsque vous lancez la commande /insights dans Claude Code.",
  },
  {
    key: "facets",
    name: "Facets",
    description:
      "Analyse qualitative de session : issue (outcome), friction et type de session.",
    location: "~/.claude/usage-data/facets/<session>.json",
    availability: "insights",
    retention: "écrasé à chaque /insights",
    note: "Non récupérable à la volée : généré uniquement par la commande /insights dans Claude Code. Sans elle, les métriques de friction restent vides.",
  },
  {
    key: "event",
    name: "Événements (hook)",
    description:
      "Faits datés capturés pendant la session, comme la création d'une PR.",
    location: "hook PostToolUse → ~/.agentic-code-metrics/metrics.db",
    availability: "hook",
    retention: "permanent (en base)",
    note: "Capturé en temps réel uniquement si le hook a été installé via `agentic-code-metrics setup`.",
  },
];

export function getMetricDoc(key: string): MetricDoc | undefined {
  return METRIC_DOCS.find((m) => m.key === key);
}

export function getMetricsByCategory(
  category: MetricDoc["category"],
): MetricDoc[] {
  return METRIC_DOCS.filter((m) => m.category === category);
}

export function getDataSource(
  key: DataSourceDoc["key"],
): DataSourceDoc | undefined {
  return DATA_SOURCES.find((s) => s.key === key);
}

export function getMetricsBySource(key: DataSourceDoc["key"]): MetricDoc[] {
  return METRIC_DOCS.filter((m) => m.sourceKey === key);
}
