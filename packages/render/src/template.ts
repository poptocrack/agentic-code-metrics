import type { CollectOutput, DataSourceAvailability } from "@ccm/core";
import {
  median,
  mean,
  METRIC_DOCS,
  getMetricsByCategory,
  DATA_SOURCES,
  getMetricsBySource,
} from "@ccm/core";

const AVAILABILITY_LABEL: Record<DataSourceAvailability, string> = {
  live: "Live · automatique",
  insights: "/insights requis",
  hook: "setup requis",
};

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
import {
  groupByWeek,
  efficiencyChartConfig,
  frictionChartConfig,
  costChartConfig,
  tokensChartConfig,
  leadTimeChartConfig,
} from "./charts.js";

export function renderHtml(data: CollectOutput): string {
  const { sessions, experiments } = data;
  const weekly = groupByWeek(sessions);

  const totalSessions = sessions.length;
  const frictionRate = totalSessions
    ? Math.round(
        (sessions.filter((s) => s.friction.frictionTotal > 0).length / totalSessions) *
          100,
      )
    : 0;
  const medianPrompts = median(sessions.map((s) => s.efficiency.userPrompts));
  const totalCost = sessions.reduce((sum, s) => sum + s.cost.estimatedCostUsd, 0);
  const leadTimeSessions = sessions.filter((s) => s.leadTime.promptToPrMinutes !== null);
  const medianLeadTime = leadTimeSessions.length
    ? median(leadTimeSessions.map((s) => s.leadTime.promptToPrMinutes!))
    : null;

  const projects = [...new Set(sessions.map((s) => s.identity.project))].sort();

  const efficiencyChart = JSON.stringify(efficiencyChartConfig(weekly));
  const frictionChart = JSON.stringify(frictionChartConfig(weekly));
  const costChart = JSON.stringify(costChartConfig(weekly));
  const tokensChart = JSON.stringify(tokensChartConfig(weekly));

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Claude Code Metrics</title>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }

    body {
      font-family: 'Inter', -apple-system, sans-serif;
      background: #FFFBF0;
      color: #1a1a1a;
      padding: 2rem;
    }

    h1 {
      font-size: 2rem;
      font-weight: 900;
      margin-bottom: 1.5rem;
      text-transform: uppercase;
      letter-spacing: -0.5px;
    }

    .filters {
      display: flex;
      gap: 1rem;
      margin-bottom: 2rem;
      flex-wrap: wrap;
      align-items: end;
    }

    .filter-group {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .filter-group label {
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
    }

    select, input[type="date"] {
      padding: 0.5rem 1rem;
      border: 3px solid #000;
      box-shadow: 4px 4px 0 #000;
      font-size: 0.9rem;
      font-weight: 600;
      background: #fff;
      cursor: pointer;
    }

    select:focus, input[type="date"]:focus {
      outline: none;
      box-shadow: 2px 2px 0 #000;
      transform: translate(2px, 2px);
    }

    .cards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
      margin-bottom: 2rem;
    }

    .card {
      background: #fff;
      border: 3px solid #000;
      box-shadow: 6px 6px 0 #000;
      padding: 1.5rem;
    }

    .card-value {
      font-size: 2rem;
      font-weight: 900;
    }

    .card-label {
      font-size: 0.8rem;
      font-weight: 700;
      text-transform: uppercase;
      color: #666;
      margin-top: 0.25rem;
    }

    .card--friction { border-color: #FF6B6B; box-shadow: 6px 6px 0 #FF6B6B; }
    .card--cost { border-color: #4ECDC4; box-shadow: 6px 6px 0 #4ECDC4; }
    .card--prompts { border-color: #FFE66D; box-shadow: 6px 6px 0 #FFE66D; }
    .card--leadtime { border-color: #A855F7; box-shadow: 6px 6px 0 #A855F7; }

    .chart-section {
      background: #fff;
      border: 3px solid #000;
      box-shadow: 6px 6px 0 #000;
      padding: 1.5rem;
      margin-bottom: 1.5rem;
    }

    .chart-section h2 {
      font-size: 1.1rem;
      font-weight: 800;
      text-transform: uppercase;
      margin-bottom: 1rem;
    }

    .experiments-list {
      margin-top: 2rem;
      padding: 1.5rem;
      background: #fff;
      border: 3px solid #000;
      box-shadow: 6px 6px 0 #000;
    }

    .experiments-list h2 {
      font-size: 1.1rem;
      font-weight: 800;
      text-transform: uppercase;
      margin-bottom: 0.75rem;
    }

    .experiment-item {
      display: flex;
      gap: 1rem;
      padding: 0.5rem 0;
      border-bottom: 1px solid #eee;
      font-size: 0.85rem;
    }

    .experiment-date {
      font-weight: 700;
      min-width: 90px;
    }

    .card-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-top: 0.25rem;
    }

    .tooltip-trigger {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      height: 18px;
      border: 2px solid #000;
      border-radius: 50%;
      font-size: 0.65rem;
      font-weight: 900;
      cursor: pointer;
      position: relative;
      flex-shrink: 0;
    }

    .tooltip-content {
      display: none;
      position: absolute;
      bottom: calc(100% + 8px);
      left: 50%;
      transform: translateX(-50%);
      background: #1a1a1a;
      color: #fff;
      padding: 0.75rem;
      border: 2px solid #000;
      box-shadow: 4px 4px 0 #000;
      font-size: 0.75rem;
      font-weight: 500;
      white-space: nowrap;
      z-index: 100;
      text-transform: none;
    }

    .tooltip-trigger:hover .tooltip-content,
    .tooltip-trigger:focus .tooltip-content {
      display: block;
    }

    .tooltip-content a {
      color: #4ECDC4;
      text-decoration: none;
      font-weight: 700;
    }

    .doc-section {
      margin-top: 2rem;
      padding: 1.5rem;
      background: #fff;
      border: 3px solid #000;
      box-shadow: 6px 6px 0 #000;
    }

    .doc-section h2 {
      font-size: 1.1rem;
      font-weight: 800;
      text-transform: uppercase;
      margin-bottom: 1rem;
    }

    .doc-category {
      margin-bottom: 1.5rem;
    }

    .doc-category h3 {
      font-size: 0.9rem;
      font-weight: 800;
      text-transform: uppercase;
      margin-bottom: 0.5rem;
      padding-bottom: 0.25rem;
      border-bottom: 2px solid #000;
    }

    .doc-metric {
      display: grid;
      grid-template-columns: 160px 1fr 80px;
      gap: 0.5rem;
      padding: 0.4rem 0;
      border-bottom: 1px solid #eee;
      font-size: 0.8rem;
    }

    .doc-metric-name {
      font-weight: 700;
    }

    .doc-metric-unit {
      font-weight: 600;
      color: #666;
      text-align: right;
    }

    .nav-link {
      display: inline-block;
      margin-bottom: 1.5rem;
      font-size: 0.8rem;
      font-weight: 700;
      text-transform: uppercase;
      color: #1a1a1a;
      text-decoration: none;
      border-bottom: 2px solid #000;
    }

    .tabs {
      display: flex;
      gap: 0.5rem;
      margin-bottom: 1.5rem;
      flex-wrap: wrap;
    }

    .tab-btn {
      padding: 0.5rem 1rem;
      border: 3px solid #000;
      box-shadow: 4px 4px 0 #000;
      background: #fff;
      font-size: 0.8rem;
      font-weight: 800;
      text-transform: uppercase;
      cursor: pointer;
      font-family: inherit;
    }

    .tab-btn.is-active {
      background: #FFE66D;
    }

    .tab-panel {
      display: none;
    }

    .tab-panel.is-active {
      display: block;
    }

    .collecte-intro {
      font-size: 0.9rem;
      margin-bottom: 1.5rem;
      max-width: 60ch;
    }

    .source-item {
      padding: 1rem 0;
      border-bottom: 2px solid #000;
    }

    .source-item:last-child {
      border-bottom: none;
    }

    .source-head {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      flex-wrap: wrap;
      margin-bottom: 0.4rem;
    }

    .source-name {
      font-size: 0.95rem;
      font-weight: 800;
      text-transform: uppercase;
    }

    .source-badge {
      font-size: 0.65rem;
      font-weight: 800;
      text-transform: uppercase;
      padding: 0.15rem 0.5rem;
      border: 2px solid #000;
    }

    .source-badge--live { background: #4ECDC4; }
    .source-badge--insights { background: #FF6B6B; color: #fff; }
    .source-badge--hook { background: #FFE66D; }

    .source-desc {
      font-size: 0.85rem;
      margin-bottom: 0.4rem;
    }

    .source-location {
      display: inline-block;
      font-family: monospace;
      font-size: 0.75rem;
      color: #666;
      margin-bottom: 0.4rem;
      word-break: break-all;
    }

    .source-metrics {
      font-size: 0.78rem;
    }

    .source-metrics-label {
      font-weight: 800;
      text-transform: uppercase;
      font-size: 0.68rem;
      margin-right: 0.4rem;
    }

    .source-metrics--empty {
      color: #999;
    }

    .tooltip-content--wide {
      white-space: normal;
      width: 240px;
      left: 0;
      transform: none;
    }
  </style>
</head>
<body>
  <h1>Claude Code Metrics</h1>

  <div class="tabs">
    <button class="tab-btn is-active" data-tab="dashboard">Dashboard</button>
    <button class="tab-btn" data-tab="collecte">Collecte des données</button>
  </div>

  <section id="tab-dashboard" class="tab-panel is-active">
  <a href="#documentation" class="nav-link">Documentation ↓</a>

  <div class="filters">
    <div class="filter-group">
      <label>Project</label>
      <select id="project-filter">
        <option value="">All projects</option>
        ${projects.map((p) => `<option value="${p}">${p}</option>`).join("\n        ")}
      </select>
    </div>
    <div class="filter-group">
      <label>From</label>
      <input type="date" id="date-from">
    </div>
    <div class="filter-group">
      <label>To</label>
      <input type="date" id="date-to">
    </div>
  </div>

  <div class="cards">
    <div class="card">
      <div class="card-value" id="card-sessions">${totalSessions}</div>
      <div class="card-header">
        <span class="card-label">Sessions</span>
        <span class="tooltip-trigger" tabindex="0">?<span class="tooltip-content">Nombre total de sessions analysées<br><a href="#documentation">Détails →</a></span></span>
      </div>
    </div>
    <div class="card card--friction">
      <div class="card-value" id="card-friction">${frictionRate}%</div>
      <div class="card-header">
        <span class="card-label">Friction rate</span>
        <span class="tooltip-trigger" tabindex="0">?<span class="tooltip-content tooltip-content--wide">% de sessions avec au moins un événement de friction. Source : facets, générée par <strong>/insights</strong> dans Claude Code — non récupérable à la volée.<br><a href="#documentation">Détails →</a></span></span>
      </div>
    </div>
    <div class="card card--prompts">
      <div class="card-value" id="card-prompts">${medianPrompts}</div>
      <div class="card-header">
        <span class="card-label">Prompts/session (median)</span>
        <span class="tooltip-trigger" tabindex="0">?<span class="tooltip-content">Nombre de messages utilisateur par session<br><a href="#documentation">Détails →</a></span></span>
      </div>
    </div>
    <div class="card card--cost">
      <div class="card-value" id="card-cost">$${totalCost.toFixed(2)}</div>
      <div class="card-header">
        <span class="card-label">Total cost</span>
        <span class="tooltip-trigger" tabindex="0">?<span class="tooltip-content">Coût estimé basé sur les tokens × pricing du modèle<br><a href="#documentation">Détails →</a></span></span>
      </div>
    </div>
    <div class="card card--leadtime">
      <div class="card-value" id="card-leadtime">${medianLeadTime !== null ? Math.round(medianLeadTime) + " min" : "—"}</div>
      <div class="card-header">
        <span class="card-label">Lead time (median)</span>
        <span class="tooltip-trigger" tabindex="0">?<span class="tooltip-content">Temps médian entre le premier prompt et la création de PR (${leadTimeSessions.length} session${leadTimeSessions.length > 1 ? "s" : ""} avec PR)<br><a href="#documentation">Détails →</a></span></span>
      </div>
    </div>
  </div>

  <div class="chart-section">
    <h2>Efficiency over time</h2>
    <canvas id="chart-efficiency"></canvas>
  </div>

  <div class="chart-section">
    <h2>Friction over time</h2>
    <canvas id="chart-friction"></canvas>
  </div>

  <div class="chart-section">
    <h2>Lead time — Prompt → PR</h2>
    <canvas id="chart-leadtime"></canvas>
  </div>

  <div class="chart-section">
    <h2>Token consumption over time</h2>
    <canvas id="chart-tokens"></canvas>
  </div>

  <div class="chart-section">
    <h2>Cost over time</h2>
    <canvas id="chart-cost"></canvas>
  </div>

  ${
    experiments.length
      ? `<div class="experiments-list">
    <h2>Experiments</h2>
    ${experiments
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(
        (e) => `<div class="experiment-item">
      <span class="experiment-date">${e.date}</span>
      <span>${e.name}</span>
    </div>`,
      )
      .join("\n    ")}
  </div>`
      : ""
  }

  <section id="documentation" class="doc-section">
    <h2>Documentation</h2>
    <div class="doc-category">
      <h3>Efficiency</h3>
      ${getMetricsByCategory("efficiency")
        .map(
          (m) => `<div class="doc-metric">
        <span class="doc-metric-name">${m.name}</span>
        <span>${m.description}</span>
        <span class="doc-metric-unit">${m.unit}</span>
      </div>`,
        )
        .join("\n      ")}
    </div>
    <div class="doc-category">
      <h3>Friction</h3>
      ${getMetricsByCategory("friction")
        .map(
          (m) => `<div class="doc-metric">
        <span class="doc-metric-name">${m.name}</span>
        <span>${m.description}</span>
        <span class="doc-metric-unit">${m.unit}</span>
      </div>`,
        )
        .join("\n      ")}
    </div>
    <div class="doc-category">
      <h3>Lead Time</h3>
      ${getMetricsByCategory("leadTime")
        .map(
          (m) => `<div class="doc-metric">
        <span class="doc-metric-name">${m.name}</span>
        <span>${m.description}</span>
        <span class="doc-metric-unit">${m.unit}</span>
      </div>`,
        )
        .join("\n      ")}
    </div>
    <div class="doc-category">
      <h3>Cost</h3>
      ${getMetricsByCategory("cost")
        .map(
          (m) => `<div class="doc-metric">
        <span class="doc-metric-name">${m.name}</span>
        <span>${m.description}</span>
        <span class="doc-metric-unit">${m.unit}</span>
      </div>`,
        )
        .join("\n      ")}
    </div>
  </section>
  </section>

  <section id="tab-collecte" class="tab-panel doc-section">
    <h2>Collecte des données</h2>
    <p class="collecte-intro">D'où viennent les chiffres du dashboard. Certaines sources sont lues automatiquement, d'autres ne sont disponibles qu'après une action de votre part dans Claude Code.</p>
    ${DATA_SOURCES.map((s) => {
      const metrics = getMetricsBySource(s.key);
      return `<div class="source-item">
      <div class="source-head">
        <span class="source-name">${esc(s.name)}</span>
        <span class="source-badge source-badge--${s.availability}">${AVAILABILITY_LABEL[s.availability]}</span>
        <span class="tooltip-trigger" tabindex="0">?<span class="tooltip-content tooltip-content--wide">${esc(s.note)}</span></span>
      </div>
      <div class="source-desc">${esc(s.description)}</div>
      <code class="source-location">${esc(s.location)}</code>
      <div class="source-metrics${metrics.length ? "" : " source-metrics--empty"}">
        <span class="source-metrics-label">Alimente</span>${metrics.length ? metrics.map((m) => esc(m.name)).join(", ") : "—"}
      </div>
    </div>`;
    }).join("\n    ")}
  </section>

  <script>
    const DATA = ${JSON.stringify(data)};

    function filterSessions(sessions) {
      const project = document.getElementById('project-filter').value;
      const from = document.getElementById('date-from').value;
      const to = document.getElementById('date-to').value;

      return sessions.filter(s => {
        if (project && s.identity.project !== project) return false;
        if (from && s.identity.date < from) return false;
        if (to && s.identity.date > to) return false;
        return true;
      });
    }

    function formatTokens(n) {
      if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
      if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
      if (n >= 1e3) return (n / 1e3).toFixed(1) + 'k';
      return String(Math.round(n));
    }

    function median(arr) {
      if (!arr.length) return 0;
      const sorted = [...arr].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    }

    function groupByWeek(sessions) {
      const weeks = new Map();
      for (const s of sessions) {
        const date = new Date(s.identity.startTime);
        if (Number.isNaN(date.getTime())) continue;
        const monday = new Date(date);
        monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
        const key = monday.toISOString().slice(0, 10);
        if (!weeks.has(key)) weeks.set(key, []);
        weeks.get(key).push(s);
      }
      return [...weeks.entries()].sort(([a], [b]) => a.localeCompare(b));
    }

    let charts = {};

    function render() {
      const sessions = filterSessions(DATA.sessions);
      const weekly = groupByWeek(sessions);

      const totalSessions = sessions.length;
      const frictionRate = totalSessions
        ? Math.round((sessions.filter(s => s.friction.frictionTotal > 0).length / totalSessions) * 100)
        : 0;
      const medianPrompts = median(sessions.map(s => s.efficiency.userPrompts));
      const totalCost = sessions.reduce((sum, s) => sum + s.cost.estimatedCostUsd, 0);

      const leadTimeSessions = sessions.filter(s => s.leadTime.promptToPrMinutes !== null);
      const medianLeadTime = leadTimeSessions.length ? median(leadTimeSessions.map(s => s.leadTime.promptToPrMinutes)) : null;

      document.getElementById('card-sessions').textContent = totalSessions;
      document.getElementById('card-friction').textContent = frictionRate + '%';
      document.getElementById('card-prompts').textContent = medianPrompts;
      document.getElementById('card-cost').textContent = '$' + totalCost.toFixed(2);
      document.getElementById('card-leadtime').textContent = medianLeadTime !== null ? Math.round(medianLeadTime) + ' min' : '—';

      const labels = weekly.map(([w]) => w);

      if (charts.efficiency) charts.efficiency.destroy();
      if (charts.friction) charts.friction.destroy();
      if (charts.leadtime) charts.leadtime.destroy();
      if (charts.tokens) charts.tokens.destroy();
      if (charts.cost) charts.cost.destroy();

      charts.efficiency = new Chart(document.getElementById('chart-efficiency'), {
        type: 'line',
        data: {
          labels,
          datasets: [
            { label: 'Prompts/session', data: weekly.map(([,s]) => median(s.map(x => x.efficiency.userPrompts))), borderColor: '#FF6B6B', tension: 0.3 },
            { label: 'Duration (min)', data: weekly.map(([,s]) => median(s.map(x => x.efficiency.durationMinutes))), borderColor: '#4ECDC4', tension: 0.3 },
            { label: 'Tool calls/prompt', data: weekly.map(([,s]) => median(s.map(x => x.friction.toolCallsPerPrompt))), borderColor: '#FFE66D', tension: 0.3 },
          ]
        },
        options: { responsive: true, plugins: { legend: { position: 'top' } } }
      });

      charts.friction = new Chart(document.getElementById('chart-friction'), {
        type: 'bar',
        data: {
          labels,
          datasets: [
            { label: 'Friction rate %', data: weekly.map(([,s]) => { const f = s.filter(x => x.friction.frictionTotal > 0).length; return Math.round((f / s.length) * 100); }), backgroundColor: '#FF6B6B', borderColor: '#000', borderWidth: 2 },
            { label: 'Friction events/session (median, sessions w/ friction)', data: weekly.map(([,s]) => median(s.filter(x => x.friction.frictionTotal > 0).map(x => x.friction.frictionTotal))), backgroundColor: '#FF9F1C', borderColor: '#000', borderWidth: 2 },
            { label: 'Tool errors/session (median)', data: weekly.map(([,s]) => median(s.map(x => x.friction.toolErrors))), backgroundColor: '#FFE66D', borderColor: '#000', borderWidth: 2 },
          ]
        },
        options: { responsive: true, plugins: { legend: { position: 'top' } } }
      });

      charts.cost = new Chart(document.getElementById('chart-cost'), {
        type: 'line',
        data: {
          labels,
          datasets: [
            { label: 'Cost/session ($)', data: weekly.map(([,s]) => median(s.map(x => x.cost.estimatedCostUsd))), borderColor: '#4ECDC4', backgroundColor: 'rgba(78,205,196,0.1)', fill: true, tension: 0.3 },
          ]
        },
        options: { responsive: true, plugins: { legend: { position: 'top' } } }
      });

      charts.tokens = new Chart(document.getElementById('chart-tokens'), {
        type: 'line',
        data: {
          labels,
          datasets: [
            { label: 'Total (input + output)', data: weekly.map(([,s]) => median(s.map(x => x.efficiency.inputTokens + x.efficiency.outputTokens))), borderColor: '#1a1a1a', tension: 0.3 },
            { label: 'Input', data: weekly.map(([,s]) => median(s.map(x => x.efficiency.inputTokens))), borderColor: '#4ECDC4', tension: 0.3 },
            { label: 'Output', data: weekly.map(([,s]) => median(s.map(x => x.efficiency.outputTokens))), borderColor: '#FF6B6B', tension: 0.3 },
          ]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { position: 'top' },
            tooltip: { callbacks: { label: ctx => ctx.dataset.label + ': ' + formatTokens(ctx.parsed.y) } }
          },
          scales: { y: { beginAtZero: true, ticks: { callback: v => formatTokens(v) } } }
        }
      });

      const withPr = sessions.filter(s => s.leadTime.promptToPrMinutes !== null).sort((a, b) => a.identity.startTime.localeCompare(b.identity.startTime));
      charts.leadtime = new Chart(document.getElementById('chart-leadtime'), {
        type: 'scatter',
        data: {
          datasets: [
            { label: 'Prompt → PR (min)', data: withPr.map(s => ({ x: s.identity.date, y: s.leadTime.promptToPrMinutes })), backgroundColor: '#FF6B6B', borderColor: '#000', borderWidth: 2, pointRadius: 6 },
          ]
        },
        options: { responsive: true, plugins: { legend: { position: 'top' } }, scales: { x: { type: 'category', title: { display: true, text: 'Date' } }, y: { title: { display: true, text: 'Minutes' }, beginAtZero: true } } }
      });
    }

    document.getElementById('project-filter').addEventListener('change', render);
    document.getElementById('date-from').addEventListener('change', render);
    document.getElementById('date-to').addEventListener('change', render);

    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanels = document.querySelectorAll('.tab-panel');
    tabBtns.forEach(btn => btn.addEventListener('click', () => {
      const id = 'tab-' + btn.dataset.tab;
      tabBtns.forEach(b => b.classList.toggle('is-active', b === btn));
      tabPanels.forEach(p => p.classList.toggle('is-active', p.id === id));
    }));

    render();
  </script>
</body>
</html>`;
}
