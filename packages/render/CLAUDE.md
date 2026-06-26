# @ccm/render

## Rôle

Génère le dashboard HTML statique à partir d'un `CollectOutput` (JSON). Lit sur stdin, écrit `output/dashboard.html`.

## ADRs

- [ADR-001](docs/adr/001-hybrid-integrated-documentation.md) — Documentation intégrée hybride (tooltips + section dédiée)

## Structure

```
src/
├── render.ts           # Logique de génération HTML
├── templates/          # Templates HTML avec placeholders Chart.js
└── index.ts            # CLI render (stdin → fichier)
```

## Commandes

```bash
pnpm test              # Lancer les tests de ce package
pnpm render            # Depuis la racine : stdin JSON → output/dashboard.html
```
