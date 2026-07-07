import type { SessionMetrics, Experiment } from "@ccm/core";
import { median } from "@ccm/core";

interface WeeklyData {
  week: string;
  sessions: SessionMetrics[];
}

export function groupByWeek(sessions: SessionMetrics[]): WeeklyData[] {
  const weeks = new Map<string, SessionMetrics[]>();

  for (const s of sessions) {
    const date = new Date(s.identity.startTime);
    if (Number.isNaN(date.getTime())) continue;
    const monday = new Date(date);
    monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    const key = monday.toISOString().slice(0, 10);
    const list = weeks.get(key) ?? [];
    list.push(s);
    weeks.set(key, list);
  }

  return [...weeks.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, sessions]) => ({ week, sessions }));
}

export function efficiencyChartConfig(weekly: WeeklyData[]) {
  return {
    type: "line",
    data: {
      labels: weekly.map((w) => w.week),
      datasets: [
        {
          label: "Prompts/session (median)",
          data: weekly.map((w) => median(w.sessions.map((s) => s.efficiency.userPrompts))),
          borderColor: "#FF6B6B",
          backgroundColor: "#FF6B6B",
          tension: 0.3,
        },
        {
          label: "Duration min (median)",
          data: weekly.map((w) =>
            median(w.sessions.map((s) => s.efficiency.durationMinutes)),
          ),
          borderColor: "#4ECDC4",
          backgroundColor: "#4ECDC4",
          tension: 0.3,
        },
        {
          label: "Tool calls/prompt (median)",
          data: weekly.map((w) =>
            median(w.sessions.map((s) => s.friction.toolCallsPerPrompt)),
          ),
          borderColor: "#FFE66D",
          backgroundColor: "#FFE66D",
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { position: "top" } },
    },
  };
}

export function frictionChartConfig(weekly: WeeklyData[]) {
  return {
    type: "bar",
    data: {
      labels: weekly.map((w) => w.week),
      datasets: [
        {
          label: "Friction rate %",
          data: weekly.map((w) => {
            const withFriction = w.sessions.filter(
              (s) => s.friction.frictionTotal > 0,
            ).length;
            return Math.round((withFriction / w.sessions.length) * 100);
          }),
          backgroundColor: "#FF6B6B",
          borderColor: "#000",
          borderWidth: 2,
        },
        {
          label: "Friction events/session (median, sessions w/ friction)",
          data: weekly.map((w) =>
            median(
              w.sessions
                .filter((s) => s.friction.frictionTotal > 0)
                .map((s) => s.friction.frictionTotal),
            ),
          ),
          backgroundColor: "#FF9F1C",
          borderColor: "#000",
          borderWidth: 2,
        },
        {
          label: "Tool errors/session (median)",
          data: weekly.map((w) =>
            median(w.sessions.map((s) => s.friction.toolErrors)),
          ),
          backgroundColor: "#FFE66D",
          borderColor: "#000",
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { position: "top" } },
    },
  };
}

export function costChartConfig(weekly: WeeklyData[]) {
  return {
    type: "line",
    data: {
      labels: weekly.map((w) => w.week),
      datasets: [
        {
          label: "Cost/session median ($)",
          data: weekly.map((w) =>
            median(w.sessions.map((s) => s.cost.estimatedCostUsd)),
          ),
          borderColor: "#4ECDC4",
          backgroundColor: "rgba(78, 205, 196, 0.1)",
          fill: true,
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { position: "top" } },
    },
  };
}

export function tokensChartConfig(weekly: WeeklyData[]) {
  return {
    type: "line",
    data: {
      labels: weekly.map((w) => w.week),
      datasets: [
        {
          label: "Total (input + output)",
          data: weekly.map((w) =>
            median(w.sessions.map((s) => s.efficiency.inputTokens + s.efficiency.outputTokens)),
          ),
          borderColor: "#1a1a1a",
          backgroundColor: "#1a1a1a",
          tension: 0.3,
        },
        {
          label: "Input",
          data: weekly.map((w) => median(w.sessions.map((s) => s.efficiency.inputTokens))),
          borderColor: "#4ECDC4",
          backgroundColor: "#4ECDC4",
          tension: 0.3,
        },
        {
          label: "Output",
          data: weekly.map((w) => median(w.sessions.map((s) => s.efficiency.outputTokens))),
          borderColor: "#FF6B6B",
          backgroundColor: "#FF6B6B",
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { position: "top" } },
      scales: { y: { beginAtZero: true } },
    },
  };
}

export function leadTimeChartConfig(sessions: SessionMetrics[]) {
  const withPr = sessions
    .filter((s) => s.leadTime.promptToPrMinutes !== null)
    .sort((a, b) => a.identity.startTime.localeCompare(b.identity.startTime));

  return {
    type: "scatter",
    data: {
      datasets: [
        {
          label: "Prompt → PR (min)",
          data: withPr.map((s) => ({
            x: s.identity.date,
            y: s.leadTime.promptToPrMinutes,
          })),
          backgroundColor: "#FF6B6B",
          borderColor: "#000",
          borderWidth: 2,
          pointRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { position: "top" } },
      scales: {
        x: { type: "category", title: { display: true, text: "Date" } },
        y: { title: { display: true, text: "Minutes" }, beginAtZero: true },
      },
    },
  };
}

export function experimentAnnotations(experiments: Experiment[]) {
  return experiments.map((e) => ({
    type: "line" as const,
    xMin: e.date,
    xMax: e.date,
    borderColor: "#000",
    borderWidth: 2,
    borderDash: [5, 5],
    label: {
      content: e.name,
      display: true,
      position: "start" as const,
    },
  }));
}
