# @ccm/render

## Rôle

**Librairie pure** : expose `renderHtml(data)` qui génère le dashboard HTML statique à partir d'un `CollectOutput` (sessions + experiments). Aucune I/O, aucun CLI.

L'orchestration (lire la DB via `@ccm/db`, charger les expérimentations YAML, écrire `output/dashboard.html`) vit dans la commande `render` du package `@ccm/cli` (ADR-009 ; render lit la DB directement, cf. ADR-007).

## ADRs

- [ADR-001](docs/adr/001-hybrid-integrated-documentation.md) — Documentation intégrée hybride (tooltips + section dédiée)

## Structure

```
src/
├── template.ts         # renderHtml(data) — génération HTML (export public)
└── charts.ts           # Configs Chart.js + agrégations hebdomadaires
```

## Commandes

```bash
pnpm test              # Lancer les tests de ce package
# Le rendu se lance depuis la racine : pnpm render (via @ccm/cli)
```
