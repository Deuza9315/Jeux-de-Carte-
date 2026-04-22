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
