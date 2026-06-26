# Spec vs Implementation Status

Tableau de bord des ecarts entre ce qui est specifie et ce qui est implemente.
Maintenir ce fichier a jour a chaque modification de spec ou implementation.

Legende :
- OK = implemented
- PARTIAL = partially implemented (gap decrit)
- TODO = not implemented

---

## Summary Cards (specs/dashboard.md section 1)

| Feature | Status | Gap |
| ------- | ------ | --- |
| Sessions count | OK | |
| Friction rate (% sessions avec friction) | OK | |
| Mediane prompts/session | OK | |
| Cout total estime | OK | |
| Lead time (mediane) | OK | Non specifie dans dashboard.md comme summary card mais implemente |

---

## Charts (specs/dashboard.md sections 2-5)

### Efficiency over time (section 2)

| Feature | Status | Gap |
| ------- | ------ | --- |
| Prompts / session (mediane hebdo) | OK | |
| Duration (mediane hebdo) | OK | |
| Context peak (mediane hebdo) | OK | |
| Tool calls / prompt (mediane hebdo) | OK | |

### Friction over time (section 3)

| Feature | Status | Gap |
| ------- | ------ | --- |
| Friction rate par semaine | OK | |
| Tool errors par semaine | OK | |
| Stacked bar chart breakdown par type de friction | OK | |

### Lead time (section 4)

| Feature | Status | Gap |
| ------- | ------ | --- |
| Scatter plot Prompt -> PR | OK | |

### Cost over time (section 5)

| Feature | Status | Gap |
| ------- | ------ | --- |
| Cout par session (line chart) | OK | |
| Cout cumule (area chart optionnel) | TODO | Specifie comme optionnel dans dashboard.md, pas implemente |

---

## Lead Time Detection (specs/metrics.md)

| Feature | Status | Gap |
| ------- | ------ | --- |
| Detection `gh pr create` dans Bash tool calls | OK | |
| Detection MCP `mcp__github__create_pull_request` | TODO | Specifie dans metrics.md et adapters.md, pas implemente |
| Filtrage outliers > 480 min | TODO | Specifie dans metrics.md, pas implemente |
| Correlation git | TODO | Evolution envisagee, pas specifiee en detail |
| Annotation manuelle | TODO | Evolution envisagee, pas specifiee en detail |

---

## Filtres (specs/dashboard.md)

| Feature | Status | Gap |
| ------- | ------ | --- |
| Filtre projet (dropdown) | OK | |
| Filtre periode (date from/to) | OK | |
| Shortcuts periode (7/30/90 days) | TODO | Specifie comme optionnel dans dashboard.md, pas implemente |

---

## Experimentations (specs/experiments.md + specs/dashboard.md)

| Feature | Status | Gap |
| ------- | ------ | --- |
| Declaration YAML | OK | |
| Liste des experimentations dans le dashboard | OK | |
| Annotations verticales sur les graphes temporels | TODO | Specifie dans dashboard.md, code d'annotation existe dans charts.ts mais pas branche dans le template |
| Filtrage par projet des annotations | TODO | Dependant de l'implementation des annotations |

---

## Documentation integree (specs/dashboard.md)

| Feature | Status | Gap |
| ------- | ------ | --- |
| Tooltips contextuels sur les cards | OK | |
| Section documentation en bas du dashboard | OK | |

---

## Adapter Claude Code (specs/adapters.md)

| Feature | Status | Gap |
| ------- | ------ | --- |
| Lecture session-meta | OK | |
| Lecture facets | OK | |
| Lecture transcripts | OK | |
| Donnees partielles (partial: true) | OK | |
| Signal PR creation CLI (gh pr create) | OK | |
| Signal PR creation MCP | TODO | Specifie dans adapters.md, pas implemente |

---

## Design (specs/dashboard.md)

| Feature | Status | Gap |
| ------- | ------ | --- |
| Style neobrutalism | OK | |
| CSS pur inline | OK | |
| Chart.js via CDN | OK | |

---

## Retention des donnees (specs/adapters.md - probleme ouvert)

Aucune solution retenue. Pistes documentees :
- TODO : Hook post-session
- TODO : Cron de backup
- TODO : Collecte incrementale automatique

---

## Pipeline (CLAUDE.md)

| Feature | Status | Gap |
| ------- | ------ | --- |
| `pnpm collect` (JSON stdout) | OK | |
| `pnpm render` (stdin JSON -> HTML) | OK | |
| `pnpm metrics` (collect pipe render) | OK | |
| Filtre --project sur collect | OK | |
