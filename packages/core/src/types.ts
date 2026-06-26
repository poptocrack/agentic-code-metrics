export interface SessionIdentity {
  sessionId: string;
  source: string;
  project: string;
  date: string;
  startTime: string;
  firstPrompt: string;
  sessionType: string;
  primaryModel: string;
}

export interface SessionEfficiency {
  userPrompts: number;
  inputTokens: number;
  outputTokens: number;
  cacheWriteTokens: number;
  cacheReadTokens: number;
  contextSizePeak: number;
  durationMinutes: number;
  toolCalls: number;
  topTools: Record<string, number>;
}

export interface SessionFriction {
  toolErrors: number;
  toolCallsPerPrompt: number;
  outcome: string;
  frictionCounts: Record<string, number>;
  frictionTotal: number;
}

export interface SessionLeadTime {
  promptToPrMinutes: number | null;
}

export interface SessionCost {
  estimatedCostUsd: number;
}

export interface SessionMetrics {
  identity: SessionIdentity;
  efficiency: SessionEfficiency;
  friction: SessionFriction;
  leadTime: SessionLeadTime;
  cost: SessionCost;
}

export interface Adapter {
  name: string;
  loadSessions(filter?: { project?: string }): SessionMetrics[];
}

export interface Experiment {
  name: string;
  date: string;
  projects?: string[];
  description?: string;
}

export interface CollectOutput {
  sessions: SessionMetrics[];
  experiments: Experiment[];
  collectedAt: string;
}
