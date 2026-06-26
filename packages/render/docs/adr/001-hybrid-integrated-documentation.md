# ADR-001: Documentation intégrée hybride (tooltips + section dédiée)

## Status

Accepted

## Context

Le dashboard affiche des métriques (summary cards, graphes) dont la signification n'est pas toujours évidente pour l'utilisateur. Aujourd'hui, pour comprendre ce que mesure "Turn Efficiency" ou d'où vient le coût affiché, il faut consulter `specs/metrics.md` — un fichier source inaccessible à l'utilisateur final qui utilise le dashboard via `npx agentic-code-metrics`.

La spec (`specs/dashboard.md`, section "Documentation intégrée") identifie le besoin et propose trois options de mise en forme. Il faut trancher l'approche pour pouvoir implémenter.

Contraintes :
- Le dashboard est un fichier HTML statique unique (ADR-003)
- Tout doit être inline, pas d'appel réseau (principe local-first)
- Le design neobrutalism impose des choix visuels cohérents (bordures épaisses, typo bold)
- Le contenu documentaire existe déjà dans `specs/metrics.md` (nom, description, unité, source)

## Decision

Adopter l'approche **hybride** : tooltips contextuels courts sur chaque métrique + section "Documentation" ancrée en bas du dashboard avec les définitions complètes.

### Tooltips contextuels

- Chaque summary card et label d'axe de graphe porte une icône "?" discrète
- Au clic (mobile-friendly), un popover affiche : nom, description courte (1 ligne), unité
- Le popover inclut un lien ancré "Détails →" vers la section complète

### Section documentation

- Section `<section id="documentation">` en fin de dashboard, accessible via un lien dans la navigation
- Liste toutes les métriques avec : nom, description complète, unité, source de données, formule de calcul si applicable
- Organisée par catégorie (même structure que `specs/metrics.md`)

### Implémentation dans le pipeline

- Le contenu documentaire est encodé comme constantes dans `@ccm/core` (source unique de vérité runtime)
- `@ccm/render` consomme ces constantes pour générer les tooltips et la section documentation
- Pas de modification du flow `collect | render` — c'est purement du rendu
- Le HTML reste un fichier unique (la section est dans le même fichier, pas une page séparée)

## Consequences

- L'utilisateur accède à l'aide de deux façons complémentaires : rapide (tooltip) et exhaustive (section)
- Le contenu documentaire doit être maintenu dans `@ccm/core` en cohérence avec `specs/metrics.md`
- Le poids du HTML augmente légèrement (textes d'aide inline) — négligeable face aux scripts Chart.js
- Les tooltips nécessitent du CSS/JS inline supplémentaire pour le comportement popover
- L'ajout d'une nouvelle métrique implique d'ajouter sa documentation dans les constantes `@ccm/core`

## Alternatives rejetées

- **Tooltips seuls** — Espace trop limité pour des descriptions complètes. L'onboarding initial souffre car l'utilisateur doit survoler chaque élément un par un pour comprendre le dashboard
- **Page dédiée seule** — Oblige à quitter la vue courante pour comprendre un chiffre. Rompt le flow de lecture. L'information n'est pas contextuelle
- **Documentation externe (site, README)** — Viole le principe local-first et zero friction. L'utilisateur qui ouvre son dashboard HTML hors-ligne n'aurait pas accès à l'aide
- **Fichier JSON de documentation chargé séparément** — Ajoute une dépendance réseau ou un second fichier à distribuer, incompatible avec le dashboard fichier unique (ADR-003)
