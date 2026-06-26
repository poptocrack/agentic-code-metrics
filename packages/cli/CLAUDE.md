# @ccm/cli

## Rôle

Package de distribution publié sur npm sous le nom `agentic-code-metrics`. Point d'entrée utilisateur via `npx agentic-code-metrics`.

## Structure

```
src/
├── cli.ts              # Couche mince cac : parse args → appelle commands
├── commands/
│   ├── collect.ts      # collect(options) → logique pure
│   ├── render.ts       # render(options) → logique pure
│   └── metrics.ts      # metrics(options) → pipe collect | render
```

## ADRs

- [ADR-001](docs/adr/001-cac-separation.md) — cac pour le parsing, logique découplée → quand on modifie la structure CLI ou qu'on ajoute une sous-commande

## Principes

- `cli.ts` est le seul fichier qui importe cac
- Les commandes reçoivent des options typées, jamais argv brut
- Les commandes sont testables sans simuler un CLI

## Commandes

```bash
npx agentic-code-metrics              # collect | render (tout-en-un)
npx agentic-code-metrics collect      # JSON stdout
npx agentic-code-metrics render       # stdin JSON → dashboard.html
```
