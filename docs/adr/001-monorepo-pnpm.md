# ADR-001: Monorepo pnpm workspaces

## Status

Accepted

## Context

On a besoin de structurer le projet en plusieurs modules (core, adapters, render) tout en gardant la simplicité d'un projet personnel. Les options étaient : polyrepo, monorepo npm workspaces, monorepo pnpm workspaces.

## Decision

Monorepo avec pnpm workspaces.

## Consequences

- Un seul repo Git, un `pnpm-workspace.yaml`, packages sous `packages/`
- Un seul `pnpm install` installe tout
- Les packages se référencent via `workspace:*`
- Pas de publication npm — tous les packages sont `private: true`
- pnpm pour la rapidité, le strict mode (pas de phantom deps), et le support natif des workspaces

## Alternatives rejetées

- **Polyrepo** — Overhead git/npm pour un seul dev, pas de release indépendante nécessaire
- **npm workspaces** — Fonctionnel mais pnpm est plus rapide et strict par défaut
- **Flat (un seul package)** — Ne donne pas de frontière claire pour les adapters futurs
