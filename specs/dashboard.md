# Dashboard

## Format

HTML statique généré par un script. Pas de serveur, pas de build frontend. On ouvre le fichier dans le navigateur.

Les graphes utilisent Chart.js via CDN. Les données sont inlinées en JSON dans le HTML.

## Sections

### 1. Summary cards (haut de page)

Aperçu rapide des KPIs clés sur la période sélectionnée :

- Nombre de sessions
- Friction rate (% sessions avec friction)
- Médiane prompts/session
- Coût total estimé

### 2. Efficiency over time

Line chart par semaine :

- Prompts / session (médiane hebdo)
- Duration (médiane hebdo)
- Context peak (médiane hebdo)
- Tool calls / prompt (médiane hebdo)

### 3. Friction over time

- Friction rate par semaine (% sessions avec friction)
- Friction events par semaine (médiane par session, sur sessions touchées uniquement)
- Tool errors par semaine (médiane par session)
- Stacked bar chart du breakdown par type de friction

Friction rate et Friction events portent deux choses distinctes : le rate est la **prévalence** (combien de sessions sont touchées), les events/session sont l'**intensité** (à quel point ça galère quand c'est touché). La médiane des Friction events est calculée sur les sessions touchées uniquement (frictionTotal > 0) parce que la friction est zero-inflated : une médiane sur toutes les sessions s'effondrerait à 0 et produirait une ligne plate trompeuse, masquant une friction réelle mais concentrée.

Tool errors est affiché en médiane par session, au même titre que les tokens (voir section 5) : c'est un signal de qualité d'une session typique, comparable d'une semaine à l'autre. Un total hebdomadaire confondrait qualité et niveau d'activité. Friction rate reste une proportion de sessions touchées (% sessions avec friction), pas une agrégation par session.

### 4. Lead time

- Prompt → PR par session (scatter plot)
- Uniquement les sessions où une PR a été créée

### 5. Token consumption over time

Line chart par semaine, **médiane par session** (comme les autres graphes temporels) :

- Total = Tokens (input) + Tokens (output) (médiane hebdo)
- Tokens (input) (médiane hebdo)
- Tokens (output) (médiane hebdo)

La médiane par session répond à « combien de tokens consomme une session typique », signal d'efficacité comparable d'une semaine à l'autre et aligné sur l'objectif produit. Le volume total consommé n'est volontairement pas suivi ici (il relève de la facturation, déjà couverte par la summary card de coût) : un total hebdomadaire confondrait efficacité et niveau d'activité.

Le Total exclut volontairement les tokens de cache (read/write) : il représente l'effort réel envoyé au et produit par le modèle, qui est la grandeur actionnable par l'utilisateur. Le cache, faiblement piloté par l'utilisateur, n'est pas affiché.

### 6. Cost over time

- Coût par session (line chart)
- Coût cumulé (area chart optionnel)

## Filtres

### Filtre projet

Dropdown en haut du dashboard :

- "All projects" — vue agrégée
- Un choix par projet détecté dans les données

Un **projet** est un dépôt git : un seul choix dans le dropdown par dépôt, quel que soit le nombre de répertoires de travail (principal ou worktrees) d'où les sessions ont été lancées. Une session lancée depuis un git worktree est un **worktree rattaché** : elle est comptabilisée dans le projet du dépôt, pas dans un projet séparé. Le label affiché est stable et lisible, dérivé du dépôt, et identique quel que soit le worktree d'origine.

Chaque projet étant à un stade différent d'optimisation, ce filtre est essentiel pour ne pas mélanger un repo mature avec un repo où on débute.

### Filtre période

Deux date pickers (from / to) en haut du dashboard à côté du filtre projet. Toutes les données, summary cards et graphes se mettent à jour quand on change les dates.

- Par défaut : "All time" (pas de filtre)
- Shortcuts optionnels : Last 7 days / 30 days / 90 days
- Fonctionnement client-side pur : le JSON complet est dans le HTML, le filtre ne fait que filtrer + re-render

## Expérimentations sur les graphes

Les expérimentations déclarées dans `experiments.yaml` apparaissent comme des lignes verticales pointillées sur chaque graphe temporel, avec le nom en annotation.

Si une expérimentation est liée à des projets spécifiques, elle n'apparaît que quand ce projet est sélectionné (ou en vue "All").

## Design

Style **neobrutalism** :

- Bordures épaisses (2-3px solid black) sur les cards et les contrôles
- Box-shadow offset sans blur (ex: `4px 4px 0 black`)
- Fond clair, couleurs vives sur les accents (indicateurs, boutons actifs)
- Typographie bold, lisible
- Pas de framework UI — CSS pur, inline dans le HTML généré

## Documentation intégrée

### Besoin

L'utilisateur doit pouvoir comprendre ce que chaque métrique signifie et comment elle est calculée sans quitter le dashboard. L'aide doit être contextuelle (liée à l'élément qu'on regarde) et non intrusive (ne pas encombrer la lecture normale).

### Contenu exposé

Pour chaque métrique affichée (summary cards, axes de graphes), la documentation intégrée doit fournir :

- Le nom et la description de la métrique (tel que défini dans specs/metrics.md)
- L'unité
- La source de données (d'où vient le chiffre)

### Options de mise en forme (décision ouverte)

| Option | Description | Avantages | Inconvénients |
|--------|-------------|-----------|---------------|
| Tooltips contextuels | Icône "?" ou hover sur le label de la métrique, affichant un popover avec la description | Accès immédiat, zéro navigation | Espace limité, peut devenir verbeux |
| Page dédiée "Documentation" | Seconde page HTML (ou section ancrée) listant toutes les métriques avec leur définition complète | Exhaustif, bon pour l'onboarding | Nécessite de quitter la vue courante |
| Hybride (tooltips + page) | Tooltips courts sur le dashboard + lien "En savoir plus" vers la page complète | Meilleur des deux mondes | Plus de travail de rendu |

La décision d'implémentation sera prise lors du développement. Le choix n'impacte pas le besoin fondamental : l'information doit être accessible depuis le dashboard.

## Indicateur de completude des donnees

### Besoin

L'utilisateur doit savoir a quel point les metriques affichees sont representatives de son activite reelle. Sans cette information, le dashboard peut induire en erreur : une tendance apparente (hausse ou baisse) peut etre un artefact cause par des sessions manquantes plutot qu'un changement reel.

### Comportement attendu

- Le dashboard indique combien de sessions ont des donnees completes vs partielles sur la periode affichee
- Quand les donnees sont significativement incompletes, l'utilisateur en est averti de maniere visible (pas cachee dans un coin)
- L'indicateur aide l'utilisateur a decider s'il peut se fier aux tendances ou s'il doit activer la retention (voir `specs/data-retention.md`)

### Declenchement

L'indicateur est pertinent quand :
- Des sessions sont marquees `partial: true` (transcript ou facets manquants)
- Le ratio sessions completes / sessions totales est faible

La forme exacte (badge, banniere, annotation sur les graphes) est une decision d'implementation.

## Non-goals (v1)

- Pas de comparaison statistique avant/apres
- Pas de vue detaillee par experimentation
- Pas de persistance d'etat (pas de "derniere vue visitee")
- Pas de dark mode (on suit le systeme par defaut du navigateur si facile, sinon light)
