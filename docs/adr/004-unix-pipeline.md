# ADR-004: Unix pipeline architecture

## Status

Accepted

## Context

Le tool fait deux choses distinctes : collecter des données et les rendre visuellement. On doit décider comment ces deux étapes communiquent.

## Decision

Deux commandes séparées qui communiquent via stdout/stdin en JSON :

```bash
pnpm collect | pnpm render
```

- `collect` — Appelle l'adapter, écrit `CollectOutput` (JSON) sur stdout
- `render` — Lit `CollectOutput` sur stdin, génère `output/dashboard.html`
- `metrics` — Script root raccourci qui pipe les deux

## Consequences

- Composabilité Unix — on peut inspecter le JSON intermédiaire (`pnpm collect > data.json`)
- Re-render sans re-collecter (`cat data.json | pnpm render`)
- Pas de couplage entre collect et render — ils ne se connaissent pas
- Le format JSON (`CollectOutput`) devient un contrat stable entre les deux
- On peut brancher d'autres outils dans le pipe (jq, filtres custom)

## Alternatives rejetées

- **Commande monolithique** — Pas d'inspection intermédiaire, pas de recomposition
- **Fichier intermédiaire obligatoire** — Friction supplémentaire, le pipe est plus naturel
- **API programmatique (import)** — Couple les packages, empêche l'usage standalone
