# ADR-003: Dashboard HTML statique

## Status

Accepted

## Context

On veut visualiser les métriques dans le temps avec des graphes interactifs (filtres projet, dates). Les options : CLI seule, web app avec serveur, HTML statique.

## Decision

Générer un fichier HTML self-contained avec :

- Chart.js via CDN pour les graphes
- Données JSON inlinées dans une balise `<script>`
- CSS inline, style neobrutalism (bordures épaisses, box-shadow offset, couleurs vives)
- Filtres client-side (projet, date range) qui re-render les graphes sans serveur

## Consequences

- Pas de serveur à maintenir, pas de build frontend
- Ouvrable directement dans le navigateur (`open output/dashboard.html`)
- Le fichier est autonome — partageable tel quel
- Les données sont figées au moment de la génération (re-run `pnpm metrics` pour rafraîchir)
- Pas de framework React/Vue — le rendering est un string template TypeScript

## Alternatives rejetées

- **CLI seule** — Pas de graphes, difficile de voir les tendances sur plusieurs semaines
- **Web app locale (Express/Vite)** — Nécessite de lancer un serveur, overhead inutile
- **Grafana/Superset** — Infra externe, contraire au principe local-first
