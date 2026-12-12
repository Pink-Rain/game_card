# game_card — copie de travail d'ERASER

Copie du projet ERASER de Julian ([Juliancoline/Eraser](https://github.com/Juliancoline/Eraser)), commit `79d49e9`, avec tout son historique. Elle sert à travailler les graphismes et la direction artistique et à faire des propositions, sans toucher au dépôt de Julian.

- Règles, décisions et architecture du jeu : [`CLAUDE.md`](CLAUDE.md).
- Direction artistique actuelle : [`docs/direction-artistique/`](docs/direction-artistique/) (charte, maquettes, couleurs, polices).
- Interface du jeu : [`src/interface/`](src/interface/) (`dessin.ts` pour les éléments graphiques, `style.css` pour les couleurs).

## Voir le site

Le workflow `.github/workflows/pages.yml` construit la page et la publie sur GitHub Pages à chaque push sur `main` ou `claude/nice-gauss-amfvjr`. Sur Pages, tout ce qui se passe dans le navigateur marche (menu, bibliothèque, règles, options, « Jouer seul (test) ») ; les parties en ligne, qui ont besoin du serveur Node, non.

En local :

```bash
npm install
npm run dev
```

## Récupérer les nouveautés de Julian

```bash
git fetch https://github.com/Juliancoline/Eraser claude/loving-cori-g1f42w
git merge FETCH_HEAD
```
