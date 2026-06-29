# Data Retention

## Probleme

Claude Code ne garantit pas la persistance de ses fichiers de session, et toutes ses sources ne sont pas produites au meme moment. Deux phenomenes distincts se combinent (verifie empiriquement le 2026-06-29, detail dans `specs/adapters.md`) :

1. **Retention limitee du transcript.** Le transcript (`projects/*/<session-id>.jsonl`) est ecrit en direct pendant la session mais purge au-dela de la retention par defaut (`cleanupPeriodDays`, 30 jours). Au-dela, il n'est plus recuperable.
2. **Production differee et manuelle du qualitatif.** Les facets (`usage-data/facets/*.json`) et les session-meta (`usage-data/session-meta/*.json`) ne sont PAS produits en fin de session : ils n'apparaissent qu'apres un run manuel de la commande `/insights`. Une session jamais passee par `/insights` n'a donc ni facets ni meta, independamment de toute purge.

Observation terrain : sur 25 sessions d'un projet, seules 4 avaient toutes les donnees completes (transcript + facets + session-meta).

## Impact

- Les metriques du dashboard sont calculees sur un echantillon partiel et potentiellement biaise
- Les tendances affichees peuvent etre trompeuses (ex: une baisse de cout apparente causee par la perte des sessions les plus longues)
- L'historique est troue de maniere irreversible — les donnees perdues ne sont pas recuperables apres coup
- L'utilisateur ne peut pas se fier aux graphes pour evaluer l'impact de ses optimisations

## Besoin

Les donnees de chaque session doivent etre capturees de maniere persistante, independamment du cycle de vie des fichiers Claude Code. L'utilisateur doit pouvoir consulter l'integralite de son historique de sessions sans perte.

### Capture en fin de session

Le transcript complet doit etre persiste a la fin de chaque session : c'est la seule source produite automatiquement, sans action de l'utilisateur.

Les facets et les session-meta, eux, ne sont pas generes en fin de session : ils n'existent que lorsque l'utilisateur lance la commande `/insights` dans Claude Code. Ils ne peuvent donc etre persistes que s'ils sont presents au moment de la capture. Sans `/insights`, les metriques qui en dependent (Prompts/session, Duration, friction) restent vides.

### Capture d'evenements en temps reel

Certaines metriques necessitent un timestamp precis au moment ou l'evenement se produit (pas une deduction apres coup depuis le transcript). Le mecanisme de retention doit pouvoir capturer des **evenements dates pendant la session**, avant meme que la session ne se termine.

#### Concept : evenement de session

Un evenement de session est un fait date, rattache a une session, capture au moment ou il se produit. Structure generique :

| Champ | Description |
| ----- | ----------- |
| type | Identifiant du type d'evenement (ex: `pr-created`, `git-push`) |
| timestamp | Moment exact ou l'evenement s'est produit |
| session_id | Session dans laquelle l'evenement a eu lieu |
| metadata | Donnees contextuelles specifiques au type (ex: nom de branche, URL de PR) |

Ce modele est extensible : de nouveaux types d'evenements peuvent etre ajoutes sans changer la structure.

#### Exigence de fiabilite

Les evenements captures doivent etre fiables. Le principe directeur est **precision > rappel** :

- Un faux positif (evenement capture alors qu'il ne s'est pas reellement produit) est plus grave qu'un faux negatif (evenement reel non capture). Une donnee fausse induit l'utilisateur en erreur ; une donnee manquante est simplement absente.
- Le dashboard prend sa valeur dans la confiance que l'utilisateur accorde aux metriques. Des evenements parasites detruisent cette confiance.
- Le mecanisme de validation (comment garantir qu'un evenement capture est reel) est une decision d'implementation.

#### Evenements definis

| Type | Declencheur | Metrique alimentee | Statut |
| ---- | ----------- | ------------------ | ------ |
| `pr-created` | Execution de `gh pr create` | Lead time (Prompt -> PR) | Actif |
| `git-push` | Execution de `git push` | Iterations post-PR (futur) | Futur — voir section dediee |

#### Futur : iterations post-PR (git-push)

L'evenement `git-push` permettrait de mesurer la qualite de la premiere livraison : combien de pushes ont lieu apres la creation d'une PR (CI cassee, retours de review, fixes).

- 0 push post-PR = livraison propre du premier coup
- N pushes post-PR = retravail significatif

**Difficulte identifiee :** les pushes post-PR se font souvent dans des sessions differentes de celle qui a cree la PR. Il faudrait relier plusieurs sessions a une meme PR/branche. Ce probleme de correlation cross-session est trop complexe pour l'instant.

Ce besoin sera formalise quand une solution au probleme de correlation cross-session sera trouvee.

## Contraintes

| Contrainte | Description |
| ---------- | ----------- |
| Setup minimal | Une commande maximum pour activer la retention |
| Zero maintenance | Apres le setup initial, aucune action recurrente de l'utilisateur (pas de cron a surveiller, pas de commande a relancer manuellement) |
| Lecture seule sur la source | Pas de modification des fichiers source Claude Code — l'adapter reste en lecture seule |
| Degradation gracieuse | Sans le setup, le comportement actuel est preserve (lecture directe de ce qui est disponible dans `~/.claude/`) |
| Pas de dependance externe | Pas de service distant, pas de base de donnees, pas de compte — local-first |

## Criteres d'acceptation

1. **Completude post-setup** — Apres activation, 100% des sessions futures ont leur transcript persiste en fin de session. Les facets et session-meta ne sont persistes que s'ils existent au moment de la capture ; comme ils dependent d'un `/insights` manuel posterieur, le qualitatif (outcome, friction, duration) n'est PAS garanti par la seule capture en fin de session — il requiert un `/insights` suivi d'un nouvel enrichissement
2. **Evenements temps reel** — Les evenements definis (ex: `pr-created`) sont captures avec leur timestamp exact au moment ou ils se produisent, sans attendre la fin de la session
3. **Transparence** — L'utilisateur sait quand ses donnees sont incompletes (voir indicateur de completude dans `specs/dashboard.md`)
4. **Retrocompatibilite** — Sans setup, `pnpm metrics` continue de fonctionner exactement comme avant
5. **Pas de duplication visible** — Si une session existe a la fois dans la source live et dans le stockage persistant, elle n'apparait qu'une fois dans le dashboard
6. **Autonomie** — Une fois active, la retention fonctionne sans intervention humaine, meme si l'utilisateur ne lance jamais `collect` manuellement
