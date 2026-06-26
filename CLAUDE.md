# CLAUDE.md

## Project Overview

Dashboard de métriques pour mesurer l'efficacité des sessions LLM (Claude Code pour l'instant). Génère un HTML statique avec des graphes d'évolution.

## Knowledge Base

Les specs produit dans `specs/` sont la source de vérité pour le vocabulaire et les concepts du projet :

- [specs/product-vision.md](specs/product-vision.md) — Problème, solution, principes
- [specs/metrics.md](specs/metrics.md) — Définition de chaque métrique et sa source de données
- [specs/experiments.md](specs/experiments.md) — Concept d'expérimentation et son affichage
- [specs/adapters.md](specs/adapters.md) — Pattern adapter et sources de données par outil
- [specs/dashboard.md](specs/dashboard.md) — Sections, filtres, comportement du dashboard

Toujours se référer à ces specs avant d'implémenter ou de nommer quelque chose.

**Ne JAMAIS modifier les fichiers dans `specs/` directement.** Passer par l'agent PO (`po`) pour toute question produit ou modification de spec.

## Architecture

Monorepo pnpm workspaces. Voir `docs/adr/` pour les décisions techniques.

```
packages/
├── core/             # @ccm/core — Types, pricing, stats, experiments
├── adapter-claude/   # @ccm/adapter-claude — Lecture des données Claude Code
└── render/           # @ccm/render — Génération du dashboard HTML
```

## ADRs (Architecture Decision Records)

Consulter l'ADR pertinent avant de modifier une décision structurante :

- [ADR-001](docs/adr/001-monorepo-pnpm.md) — Monorepo pnpm workspaces → quand on touche à la structure des packages ou aux dépendances
- [ADR-002](docs/adr/002-adapter-pattern.md) — Adapter pattern → quand on ajoute un outil LLM ou modifie l'interface de collecte
- [ADR-003](docs/adr/003-static-html-dashboard.md) — Dashboard HTML statique → quand on modifie le rendu ou envisage un framework frontend
- [ADR-004](docs/adr/004-unix-pipeline.md) — Unix pipeline (collect | render) → quand on modifie le flow de données entre commandes
- [ADR-005](docs/adr/005-mise-tool-management.md) — Mise pour Node/pnpm → quand on change les versions d'outils ou le setup développeur
- [ADR-006](docs/adr/006-npx-cli-distribution.md) — Distribution via npx `agentic-code-metrics` → quand on touche à la distribution ou au nommage
- [ADR-007](docs/adr/007-sqlite-storage.md) — SQLite (sql.js) comme stockage → quand on touche au format de persistance ou au schéma de données
- [ADR-008](docs/adr/008-hook-post-session.md) — Hook post-session pour la capture → quand on modifie le mécanisme d'ingestion ou le setup

### Convention ADR

- **ADRs monorepo** (`docs/adr/`) — Décisions structurantes pour l'ensemble du projet (architecture, tooling, distribution)
- **ADRs package** (`packages/<nom>/docs/adr/`) — Décisions internes à un package (stratégie de test, choix de lib, structure interne)

Chaque package a son propre CLAUDE.md qui référence ses ADRs locaux.

## Commands

```bash
pnpm collect                              # Collecte → JSON stdout
pnpm collect --project <filter>           # Filtré par projet
pnpm render                               # stdin JSON → output/dashboard.html
pnpm metrics                              # collect | render (tout-en-un)
pnpm collect > data.json                  # Sauvegarder le JSON intermédiaire
cat data.json | pnpm render               # Re-render sans re-collecter
```

## Tech Stack

- TypeScript (ESM) with pnpm workspaces
- Node.js (runtime via tsx)
- Chart.js via CDN (dashboard HTML)
- Zero backend, local-first
