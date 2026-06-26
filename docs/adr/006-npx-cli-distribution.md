# ADR-006: Distribution via npx avec package `agentic-code-metrics`

## Status

Accepted

## Context

Le projet est actuellement utilisable uniquement en clonant le monorepo et en lançant `pnpm metrics`. Cela impose plusieurs étapes manuelles (clone, install, mise) avant de pouvoir visualiser ses métriques. Ce workflow est acceptable pour les contributeurs du projet, mais pas pour un utilisateur final qui veut juste mesurer ses sessions.

Le principe **Zero friction** exige que l'outil fonctionne sans configuration préalable. On a besoin d'un mécanisme de distribution qui permette un usage immédiat.

Par ailleurs, le nom `claude-code-metrics` est trop spécifique à un seul outil. L'architecture adapter (ADR-002) prévoit le support de plusieurs agents (Codex, Mistral…). Le nom du package distribué doit refléter cette ambition.

## Decision

Créer un package `packages/cli/` publié sur npm sous le nom **`agentic-code-metrics`** qui :

1. Expose un binaire via le champ `bin` de package.json
2. Bundle les packages internes (core, adapter-claude, render) en un seul artefact distribuable
3. Permet l'usage via `npx agentic-code-metrics` sans installation permanente

L'architecture Unix pipeline (ADR-004) est préservée : le CLI expose les sous-commandes `collect`, `render`, et `metrics` (défaut) avec le même comportement de piping.

```bash
npx agentic-code-metrics              # collect | render (tout-en-un)
npx agentic-code-metrics collect      # JSON stdout
npx agentic-code-metrics render       # stdin JSON → dashboard.html
```

Le nom **agentic-code-metrics** a été choisi car :
- Il décrit ce qu'on mesure (l'usage d'agents de code), pas la techno sous-jacente (LLM)
- Il est pérenne face à l'ajout de nouveaux adapters
- Il est disponible sur npm

## Consequences

- Un utilisateur peut visualiser ses métriques en une seule commande, sans cloner le repo
- Le monorepo reste l'espace de développement, le package npm est l'artefact de distribution
- On a besoin d'un bundler (tsup ou similaire) pour produire un package auto-suffisant
- Le nom interne du repo peut rester `claude-code-metrics` (ou migrer plus tard), seul le package npm publié porte le nouveau nom
- L'acronyme `acm` ne peut pas être utilisé comme commande CLI (conflit npm + confusion avec Association for Computing Machinery)

## Alternatives rejetées

- **`llm-code-metrics` / `lcm`** — "LLM" décrit la technologie, pas l'usage. `lcm` est pris sur npm et signifie "least common multiple" en mathématiques
- **Script standalone téléchargeable** — Plus difficile à maintenir et à versionner qu'un package npm
- **Distribution uniquement via clone du repo** — Incompatible avec le principe Zero friction
- **Publier chaque package du monorepo séparément** — Complexité de publication accrue, l'utilisateur final n'a pas besoin de la granularité interne
