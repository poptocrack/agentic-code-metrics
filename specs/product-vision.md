# Product Vision

## Problem

On utilise des LLMs (Claude Code, bientôt Codex, Mistral…) au quotidien mais on n'a aucune visibilité sur l'impact réel de nos optimisations. Quand on ajoute un skill, un workflow, un hook ou un CLAUDE.md, on "sent" que ça va mieux mais on ne peut pas le prouver.

## Solution

Un dashboard de métriques qui agrège les données de sessions LLM pour visualiser l'évolution dans le temps, corrélée aux expérimentations en cours.

## Utilisateur cible

Développeur individuel qui utilise un ou plusieurs assistants IA au quotidien et veut mesurer/optimiser sa productivité avec ces outils.

## Objectif principal

Répondre à la question : **"Est-ce que mes dernières optimisations (skills, workflows, hooks, config) améliorent réellement mes sessions ?"**

## Principes

- **Local-first** — Tout tourne sur la machine du dev, pas de backend, pas de compte
- **Adapter pattern** — Un adapter par outil (Claude, Codex, Mistral…), interface commune
- **Séparation par projet** — Chaque repo est à un stade différent d'optimisation, on doit pouvoir les comparer indépendamment. L'unité « projet » est le **dépôt git**, pas le chemin du répertoire de travail : toutes les copies d'un même dépôt (répertoire principal, worktrees, clones à des emplacements différents) sont regroupées sous un seul projet.
- **Expérimentations explicites** — On déclare manuellement ce qu'on teste et quand, le dashboard corrèle visuellement
- **Simple first** — HTML statique qu'on ouvre dans le navigateur, pas d'infra
- **Zero friction** — `pnpm metrics` doit fonctionner sans configuration préalable. Toute feature qui impose un setup manuel à l'utilisateur est un bug.
