export interface MetricDoc {
  key: string;
  name: string;
  description: string;
  unit: string;
  source: string;
  category: "efficiency" | "friction" | "leadTime" | "cost";
}

export const METRIC_DOCS: MetricDoc[] = [
  {
    key: "sessions",
    name: "Sessions",
    description: "Nombre total de sessions analysées",
    unit: "count",
    source: "session-meta",
    category: "efficiency",
  },
  {
    key: "prompts-per-session",
    name: "Prompts / session",
    description: "Nombre de messages utilisateur par session",
    unit: "count",
    source: "session-meta.user_message_count",
    category: "efficiency",
  },
  {
    key: "tokens-input",
    name: "Tokens (input)",
    description: "Total tokens envoyés au modèle",
    unit: "count",
    source: "transcript usage.input_tokens",
    category: "efficiency",
  },
  {
    key: "tokens-output",
    name: "Tokens (output)",
    description: "Total tokens générés par le modèle",
    unit: "count",
    source: "transcript usage.output_tokens",
    category: "efficiency",
  },
  {
    key: "context-peak",
    name: "Context peak",
    description: "Plus grand contexte atteint dans une session (input + cache)",
    unit: "tokens",
    source: "transcript calculé",
    category: "efficiency",
  },
  {
    key: "duration",
    name: "Duration",
    description: "Durée totale de la session",
    unit: "minutes",
    source: "session-meta.duration_minutes",
    category: "efficiency",
  },
  {
    key: "friction-rate",
    name: "Friction rate",
    description:
      "Pourcentage de sessions avec au moins un événement de friction",
    unit: "%",
    source: "facets.friction_counts",
    category: "friction",
  },
  {
    key: "friction-events",
    name: "Friction events",
    description: "Nombre total d'événements de friction par session",
    unit: "count",
    source: "facets.friction_counts",
    category: "friction",
  },
  {
    key: "tool-errors",
    name: "Tool errors",
    description: "Nombre d'appels d'outils qui échouent",
    unit: "count",
    source: "transcript tool_result.is_error",
    category: "friction",
  },
  {
    key: "tool-calls-per-prompt",
    name: "Tool calls / prompt",
    description:
      "Ratio autonomie — combien d'actions l'assistant prend par prompt",
    unit: "ratio",
    source: "calculé",
    category: "friction",
  },
  {
    key: "prompt-to-pr",
    name: "Prompt → PR",
    description: "Temps entre le premier prompt et la création de la PR",
    unit: "minutes",
    source: "transcript (gh pr create timestamp - first prompt timestamp)",
    category: "leadTime",
  },
  {
    key: "cost-per-session",
    name: "Cost / session",
    description: "Coût estimé basé sur les tokens × pricing du modèle",
    unit: "USD",
    source: "transcript calculé",
    category: "cost",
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
