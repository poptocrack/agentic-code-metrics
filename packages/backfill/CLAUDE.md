# @ccm/backfill

## Rôle

Rattrapage **générique** de l'historique : lit toutes les sessions d'une source via son adapter et les pousse en base. Voir [ADR-010](../../docs/adr/010-generic-backfill.md).

Ne connaît **aucun format d'outil** — le décodage (facets, transcripts…) vit dans l'adapter (ADR-002), l'écriture dans `@ccm/db` (ADR-009).

## Structure

```
src/
├── backfill.ts     # backfill(options) — orchestration pure (deps injectées)
├── sources.ts      # resolveSource(name) — registre nom → adapter (claude, …)
└── index.ts        # Barrel export
```

## Ajouter une source

1. Créer l'adapter `@ccm/adapter-<outil>` (implémente `Adapter`, ADR-002).
2. L'enregistrer dans `SOURCES` (`sources.ts`).

Le backfill lui-même ne change pas : `backfill --source <outil>` réutilise la même mécanique.

## Commandes

```bash
pnpm test              # Lancer les tests de ce package
# Depuis la racine : pnpm backfill (via @ccm/cli)
```
