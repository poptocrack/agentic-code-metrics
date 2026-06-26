# @ccm/core

## Rôle

Types partagés, calculs de pricing, statistiques et gestion des expérimentations. C'est le noyau sans dépendance externe.

## Structure

```
src/
├── types.ts            # Types partagés (SessionMetrics, CollectOutput, etc.)
├── pricing.ts          # Calcul des coûts par modèle
├── stats.ts            # Agrégations statistiques sur les sessions
├── experiments.ts      # Lecture et corrélation des expérimentations
└── index.ts            # Barrel export
```

## Commandes

```bash
pnpm test              # Lancer les tests de ce package
```
