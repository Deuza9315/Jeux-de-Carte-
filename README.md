# Rami Tunisien

Jeu de cartes Rami Tunisien implémenté en Next.js 14 + TypeScript.

## Stack technique

- Next.js 14 (App Router)
- React 18
- TypeScript en mode strict
- Tailwind CSS pour le styling

## Commandes

```bash
npm run dev        # Démarre le serveur de dev
npm run build      # Build de production
npm run typecheck  # Vérification des types
npm run smoke      # Tests fumée
```

## Mode de jeu

- **Solo vs Bots** : 1 à 3 bots avec difficulté ajustable.
- **Hotseat** : 2 à 4 joueurs sur le même appareil.

## Composants principaux

- `Board` : disposition des combinaisons posées.
- `Hand` : main du joueur avec tri par couleur ou valeur.
- `BotArea` : affichage des adversaires bots.
- `RoundRecapModal` : récapitulatif de manche avec scores.

## Logique de jeu

- `lib/game.ts` : machine à états principale.
- `lib/combinations.ts` : détection séquences et groupes.
- `lib/validators.ts` : validation des coups.
- `lib/ai.ts` : moteur de décision des bots.

## Persistence

Les statistiques et préférences sont stockées dans `localStorage` via `lib/persistence.ts`.

## Système audio

Géré par `SoundProvider` (React context) avec un pool d'instances `<audio>`. Les réglages (volume, mute) sont stockés via `lib/audioSettings.ts`.

## Tests

```bash
npm run smoke
```

Lance les tests fumée définis dans `tests/smoke.ts` qui vérifient le bon fonctionnement de la logique de jeu.

## Roadmap

- [ ] Multijoueur en ligne
- [ ] Tournois
- [ ] Classement ELO
- [ ] Customisation des cartes

## Crédits

Conception et développement : Deuza9315.

## Licence

Projet personnel - tous droits réservés.

## Formatage

```bash
npm run format         # Formate le code
npm run format:check   # Vérifie le formatage
```

---

Version 1.0.0 - Avril 2026
