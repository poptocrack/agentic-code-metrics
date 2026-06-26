# ADR-005: Mise pour la gestion des outils (Node.js, pnpm)

## Status

Accepted

## Context

Le projet nécessite des versions spécifiques de Node.js et pnpm. Sans outil de gestion, chaque contributeur doit installer manuellement les bonnes versions, ce qui crée des divergences d'environnement et des bugs difficiles à reproduire.

## Decision

Utiliser [mise](https://mise.jdx.dev/) comme gestionnaire de versions d'outils pour ce repo. Le fichier `.mise.toml` à la racine déclare les versions requises :

```toml
[tools]
node = "24"
pnpm = "11"
```

Un `mise install` suffit pour obtenir l'environnement correct.

## Consequences

- Environnement reproductible en une commande (`mise install`)
- Pas de conflit avec d'autres projets qui utilisent d'autres versions de Node/pnpm
- Les versions sont déclaratives et versionnées dans le repo
- Mise doit être installé sur la machine du développeur (seul prérequis externe)

## Alternatives rejetées

- **nvm + corepack** — Deux outils à configurer séparément, pas de fichier unique
- **Volta** — Moins polyvalent que mise, communauté plus petite
- **Docker / devcontainer** — Trop lourd pour un outil CLI local-first
