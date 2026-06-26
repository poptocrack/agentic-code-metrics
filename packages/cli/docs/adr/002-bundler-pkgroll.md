# ADR-002: pkgroll comme bundler pour la distribution npm

## Status

Accepted

## Context

Le package CLI doit être publié sur npm comme un fichier JavaScript auto-suffisant. On a besoin d'un bundler qui :
- Compile TypeScript → JavaScript
- Inline les dépendances internes du monorepo (core, adapter-claude, render) dans un seul fichier
- Produit un fichier exécutable avec hashbang (`#!/usr/bin/env node`)
- Soit simple à configurer pour un CLI

tsup, qui était le standard pour ce use-case, est archivé et ses mainteneurs recommandent de migrer.

## Decision

Utiliser **pkgroll** comme bundler.

pkgroll lit directement le champ `bin` du `package.json` pour déterminer les entry points, ajoute automatiquement le hashbang pour les CLI, et produit un bundle optimisé (Rollup tree-shaking + esbuild minify). La configuration est le `package.json` lui-même — pas de fichier de config supplémentaire.

## Consequences

- Zero fichier de config dédié : pkgroll se base sur `package.json` (champs `bin`, `exports`, `type`)
- Hashbang ajouté automatiquement pour les entrées `bin`
- Les packages workspace sont inlinés dans le bundle final
- Une seule dépendance de dev ajoutée
- L'utilisateur final reçoit un seul fichier JS exécutable

## Alternatives évaluées

| Bundler | Verdict | Raison du rejet |
|---------|---------|-----------------|
| **tsup** | Rejeté | Archivé, plus maintenu. Ses mainteneurs recommandent tsdown |
| **tsdown** | Considéré | Successeur de tsup, Rolldown-powered. ~1 an d'existence, écosystème encore jeune. Bon candidat futur mais moins éprouvé que pkgroll pour les CLI |
| **obuild** | Considéré | Next-gen unjs, zero-config. Trop jeune (v0.4.x), API pas encore stabilisée |
| **unbuild** | Considéré | Mature et stable. Mais ses mainteneurs poussent la migration vers obuild, ce qui crée une incertitude |
| **bun build** | Rejeté | Impose le runtime Bun aux contributeurs. Incompatible avec le principe d'utiliser mise + Node.js (ADR-005) |
| **esbuild direct** | Rejeté | Pas de hashbang auto, pas de lecture du package.json, config manuelle trop verbeuse pour le gain |
| **rollup + plugins** | Rejeté | Trop de boilerplate (plugins TypeScript, node-resolve, hashbang) pour un CLI simple |
