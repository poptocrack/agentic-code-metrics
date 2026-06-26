# ADR-007: cac pour le parsing CLI, logique découplée

## Status

Accepted

## Context

Le package CLI (ADR-006) a besoin de parser des arguments et router vers des sous-commandes. On doit choisir un outil pour ça, et décider comment structurer le code pour que la logique métier reste testable indépendamment du framework CLI.

## Decision

Utiliser **cac** comme framework CLI, avec une séparation stricte entre le parsing et la logique :

- `cli.ts` — Couche mince qui configure cac, parse les arguments, et appelle les fonctions de commande. C'est le seul fichier qui importe cac.
- `commands/*.ts` — Fonctions pures qui reçoivent des options typées et exécutent la logique. Elles n'ont aucune connaissance de cac.

```
packages/cli/src/
├── cli.ts              # cac: parse args → appelle commands
├── commands/
│   ├── collect.ts      # collect(options) → logique pure
│   ├── render.ts       # render(options) → logique pure
│   └── metrics.ts      # metrics(options) → pipe collect | render
```

**cac** a été choisi car :
- ~3kb, ratio poids/fonctionnalité optimal pour 3 sous-commandes
- ESM natif, compatible avec le bundling (ADR-006)
- Génère le `--help` automatiquement
- API minimaliste, pas d'abstraction superflue

## Consequences

- Les commandes sont testables unitairement sans simuler un CLI
- Si cac est remplacé un jour, seul `cli.ts` change
- Les commandes reçoivent des options typées, pas des strings brutes argv
- cac est la seule dépendance runtime ajoutée pour le CLI

## Alternatives rejetées

- **Pas de framework (process.argv manuel)** — Viable pour 3 commandes mais on perd le `--help` auto et la validation des flags. Coût trop élevé à maintenir si les commandes évoluent.
- **Commander.js** — Mature mais ~50kb, API plus lourde. Surdimensionné pour le besoin actuel.
- **citty (unjs)** — ESM natif et léger, mais écosystème plus jeune et moins adopté que cac.
