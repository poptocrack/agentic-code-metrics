# Metrics Definition

## Efficiency

| Metric            | Description                                                  | Source                          | Unité   |
| ----------------- | ------------------------------------------------------------ | ------------------------------- | ------- |
| Prompts / session | Nombre de messages utilisateur par session                   | session-meta.user_message_count | count   |
| Tokens (input)    | Total tokens envoyés au modèle                               | transcript usage.input_tokens   | count   |
| Tokens (output)   | Total tokens générés par le modèle                           | transcript usage.output_tokens  | count   |
| Context peak      | Plus grand contexte atteint dans une session (input + cache) | transcript calculé              | tokens  |
| Duration          | Durée totale de la session                                   | session-meta.duration_minutes   | minutes |

## Friction

| Metric              | Description                                                      | Source                          | Unité |
| ------------------- | ---------------------------------------------------------------- | ------------------------------- | ----- |
| Friction rate       | % de sessions avec au moins un événement de friction             | facets.friction_counts          | %     |
| Friction events     | Nombre total d'événements de friction par session (dashboard : médiane par session, sur sessions touchées uniquement — frictionTotal > 0) | facets.friction_counts          | count |
| Friction breakdown  | Détail par type (wrong_approach, buggy_code, excessive_changes…) | facets.friction_counts          | count |
| Tool errors         | Nombre d'appels d'outils qui échouent (dashboard : médiane par session) | transcript tool_result.is_error | count |
| Tool calls / prompt | Ratio autonomie — combien d'actions l'assistant prend par prompt | calculé                         | ratio |

## Lead Time

| Metric      | Description                                           | Source                              | Unité   |
| ----------- | ----------------------------------------------------- | ----------------------------------- | ------- |
| Prompt → PR | Temps entre le premier prompt et la création de la PR | evenement `pr-created` ou transcript (fallback) | minutes |

### Détection de la création de PR

#### Source principale : evenement temps reel

Quand la retention est active (voir `specs/data-retention.md`), un evenement `pr-created` est capture avec son timestamp exact au moment ou `gh pr create` est execute. C'est la source de verite pour le lead time.

#### Source fallback : analyse du transcript

Pour les sessions historiques (pre-setup) ou sans retention active, le lead time est deduit du transcript :

1. **Bash tool call** contenant `gh pr create` (commande CLI GitHub)
2. **MCP tool call** de type `mcp__github__create_pull_request` (ou variante MCP GitHub)

Le timestamp utilise est celui du message contenant le signal.

#### Priorite des sources

Evenement temps reel > transcript. Si les deux existent pour une meme session, l'evenement temps reel prevaut (timestamp plus precis).

#### Calcul

Le début est `firstPromptAt` (premier message utilisateur de la session). La fin est le timestamp de l'evenement `pr-created` (ou du signal transcript en fallback).

### Filtrage des outliers

Les sessions avec un lead time supérieur à **480 minutes (8h)** sont exclues du calcul des agrégats (médiane, scatter plot). Elles restent visibles dans les données brutes mais sont marquées comme outliers.

Raison : une session reprise après plusieurs jours donne un lead time aberrant qui ne reflète pas le temps de travail réel.

### Limites connues

- Sessions reprises : `firstPromptAt` peut ne pas correspondre au debut du travail effectif sur la PR
- PRs creees hors session (manuellement par l'utilisateur apres la session) : non detectees
- Transcripts tronques par Claude Code : signal potentiellement perdu (attenue par l'evenement temps reel qui ne depend pas du transcript)

### Évolutions envisagées

| Évolution | Description | Bénéfice attendu |
| --------- | ----------- | ----------------- |
| Corrélation git | Si un commit de la session match une PR GitHub (via l'historique git local ou l'API GitHub), déduire le lead time même sans signal dans le transcript | Couvrir les PRs créées hors session ou avec transcript tronqué |
| Annotation manuelle | L'utilisateur peut taguer une session comme "PR created" avec un timestamp | Filet de sécurité quand aucune détection automatique ne fonctionne |

Ces évolutions ne sont pas spécifiées en détail. Elles seront formalisées quand elles passeront en développement.

## Cost

| Metric         | Description                                         | Source             | Unité |
| -------------- | --------------------------------------------------- | ------------------ | ----- |
| Cost / session | Coût estimé basé sur les tokens × pricing du modèle | transcript calculé | USD   |

## Disponibilité selon le chemin de capture

Toutes les métriques ne sont pas disponibles dans tous les cas. Cela dépend de la source Claude Code qui les alimente et du chemin par lequel la session entre dans la DB (voir `specs/adapters.md` → « Les deux chemins de lecture »).

- **Métriques toujours disponibles** (issues du transcript, garanti présent en fin de session) : tokens, context peak, tool errors, coût, lead time prompt→PR.
- **Métriques qualitatives, disponibles uniquement après `/insights` + backfill** (issues des facets / session-meta) : friction rate, friction events, friction breakdown, duration, et l'outcome de session. Une session capturée en live mais jamais passée par `/insights` n'a aucune de ces valeurs.

Conséquence : `Prompts / session`, `Duration` et les métriques de `Friction` peuvent être absentes ou neutres (`0` / vide) pour les sessions capturées en live tant qu'un `/insights` suivi d'un backfill n'a pas enrichi la session. La même session peut aussi voir certains champs (prompts, date) recalculés différemment selon le chemin — détail dans `specs/adapters.md`.

## Notes

- Les métriques de friction viennent des "facets". Les facets ne sont PAS produites automatiquement en fin de session : elles ne sont générées que par un run manuel de la commande `/insights` (analyse LLM postérieure). Tant que `/insights` n'a pas été lancé pour une session, ses métriques de friction sont indisponibles (voir `specs/adapters.md`).
- Le lead time prompt→PR n'est disponible que pour les sessions où une création de PR est détectée (voir section "Détection de la création de PR")
- Le coût est une estimation (ne prend pas en compte les éventuelles réductions enterprise)
- Le graphe « Token consumption over time » du dashboard affiche un Total = Tokens (input) + Tokens (output). Il exclut volontairement les tokens de cache (read/write) pour ne montrer que l'effort actionnable par l'utilisateur (voir `specs/dashboard.md`).
