# Experiments

## Concept

Une expérimentation est un changement intentionnel dans la façon d'utiliser un LLM sur un ou plusieurs projets. On la déclare manuellement pour pouvoir corréler visuellement son impact sur les métriques.

## Structure d'une expérimentation

| Champ       | Obligatoire | Description                                               |
| ----------- | ----------- | --------------------------------------------------------- |
| name        | oui         | Nom court et descriptif                                   |
| date        | oui         | Date de début (YYYY-MM-DD)                                |
| projects    | non         | Liste des projets concernés. Si absent = tous les projets |
| description | non         | Détail de ce qui a été changé                             |

## Exemples

- "Ajout CLAUDE.md avec règles d'architecture" — 2026-05-15 — projet backend
- "Skills: implement-feature + tdd" — 2026-06-01 — backend + frontend
- "Hook: auto-format on Write" — 2026-06-10 — tous les projets
- "Passage Opus → Sonnet pour les tâches simples" — 2026-06-20

## Affichage sur le dashboard

- Chaque expérimentation apparaît comme une ligne verticale annotée sur les graphes temporels
- Permet de voir "avant/après" visuellement
- Nice-to-have (plus tard) : calcul automatique du delta avant/après sur chaque métrique

## Mécanisme de déclaration

Fichier YAML édité manuellement à la racine du projet (`experiments.yaml`). Simple, versionnable, pas d'interface nécessaire.

## Questions ouvertes (à trancher)

- **Comment l'utilisateur définit-il ses expérimentations ?** État actuel : un fichier YAML édité manuellement, lu au moment du rendu. Le principe directeur est que la déclaration doit être facile et sans friction — éditer un YAML à la main n'est peut-être pas l'expérience la plus simple. À trancher : quelle modalité de déclaration minimise l'effort utilisateur tout en gardant la simplicité du concept.

## Évolutions futures (hors scope initial)

- Détection automatique des changements de config (nouveaux skills, hooks ajoutés) depuis les transcripts
- Comparaison statistique avant/après avec intervalle de confiance
- Tagging des sessions par expérimentation active
