# game_card — copie de travail d'ERASER

Copie du projet ERASER de Julian ([Juliancoline/Eraser](https://github.com/Juliancoline/Eraser)), avec tout son historique, à jour du commit `bda9bf9` de Julian (13/12/2026 : un deck par joueur, comptes, Collection, « Mes decks »). Elle sert à travailler les graphismes et la direction artistique et à faire des propositions, sans toucher au dépôt de Julian.

- Règles, décisions et architecture du jeu : [`CLAUDE.md`](CLAUDE.md).
- Direction artistique actuelle : [`docs/direction-artistique/`](docs/direction-artistique/) (charte, maquettes, couleurs, polices).
- Interface du jeu : [`src/interface/`](src/interface/) (`dessin.ts` pour les éléments graphiques, `style.css` pour les couleurs).

## Voir le site

Adresse : https://pink-rain.github.io/game_card/

Le workflow `.github/workflows/pages.yml` construit la page et la publie sur GitHub Pages à chaque push sur `main`, `claude/nice-gauss-amfvjr` ou `claude/gracious-ramanujan-dr670l`.

Pages ne sert que des fichiers, alors que le jeu de Julian passe tout par son serveur (compte, collection, decks, parties). La page publiée est donc une **version de démonstration** (`npm run build:demo`, `src/demo/`) : le vrai serveur du jeu tourne dans le navigateur, avec sa base (PGlite, gardée dans le navigateur). Tout est accessible sans rien créer :

- La page s'ouvre directement sur le menu, connectée en « Invité », avec toutes les cartes.
- Le bouton « Démo » en bas à gauche : changer de joueur (Invité, Invité 2), se déconnecter pour voir les écrans de compte, ouvrir le siège adverse dans un nouvel onglet (une partie en ligne à deux onglets), la boîte aux lettres (les e-mails d'inscription et de mot de passe oublié y arrivent, avec leur lien), et la remise à zéro.
- Comptes : Invité et Invité 2, mot de passe `invite123`. Code des testeurs : `demo-eraser`.
- Le premier chargement pèse environ 16 Mo (la base) et prend une dizaine de secondes.

Rien ne part sur Internet : tout reste dans le navigateur de la personne qui teste.

Le jeu complet de Julian est sur https://jouer.erarer.fr.

En local (deux terminaux) : le serveur, avec une base en mémoire, un code de testeur qui ouvre toutes les cartes, et les e-mails de confirmation écrits dans le terminal ; puis la page.

```bash
DOSSIER_BASE=memoire CODE_TESTEUR=essai npm start
```

```bash
npm run dev
```

## Le visuel des cartes « Application »

Les cartes ont le visuel retenu sur la planche « ERASER · cartes, visuel Application » (artefact claude.ai, slug `18743d83-b577-414b-a069-2f644f0ecb62`, version `1797170379-01c5` du 13/12/2026). Il remplace le dessin « encre et parchemin » des cartes et de leurs dos, partout où le jeu en dessine : partie, Collection, « Mes decks », loupe, atelier. Les pions, les bâtiments sur le plateau et les écrans ne changent pas.

- Le code vient tel quel du fichier `visuels/application/modifs.diff` de la planche : `src/interface/theme.ts` (le dessin), le thème branché dans `carte.ts`, ses règles à la fin de `style.css`, le logo (`logo-eraser.ts`) et la police Barlow Semi Condensed (`polices/`).
- L'ancien dessin reste dans `carte.ts` (`dessinCarteBase`) : sans thème, le jeu le reprend.
- Ajouté pour le jeu : une carte ne bouge que lue en grand. La carte de gauche, en partie, s'incline vers le pointeur avec son reflet, comme sur la planche (`suivrePointeur` dans `carte.ts`) ; dans la loupe, qui tourne déjà la carte en 3D, elle garde seulement le reflet. Dans la main, la Collection et l'éditeur de decks, ni inclinaison ni reflet. Animations coupées : rien ne s'incline. Seul écart avec la planche : les règles `:hover` du thème, à la fin de `style.css`, sont limitées à `.fente` (carte de gauche) et `#loupe` ; à refaire si on applique une nouvelle version de la planche.
- Pas encore branché : les versions full art et holographiques (classes `full-art` et `holo-trio`, prêtes dans le thème) ne s'affichent pas encore pour les exemplaires foil et full art de la collection.

Pour reprendre une nouvelle version de la planche : télécharger son `modifs.diff`, revenir au dessin d'avant (`git checkout` des fichiers du thème) et l'appliquer avec `git apply`.

## Récupérer les nouveautés de Julian

```bash
git fetch https://github.com/Juliancoline/Eraser claude/loving-cori-g1f42w
git merge FETCH_HEAD
```

## Ce qui a changé ici : le jeu va plus vite

Ces changements n'existent que dans ce dépôt. Le dépôt de Julian n'a pas bougé. Les cartes, les règles et le dessin sont les mêmes au pixel près : on a seulement changé la manière dont l'écran se fabrique.

### 1. On ne jette plus tout l'écran à chaque clic

**Avant.** Imagine un grand tableau avec plein de dessins dessus : le plateau, les pions, tes cartes. Chaque fois que tu faisais quelque chose, même tout petit comme bouger un pion d'une case, le jeu effaçait **tout** le tableau et redessinait **tout**, même ce qui n'avait pas bougé. C'est comme ranger ta chambre en jetant tous tes jouets par la fenêtre, puis en les remettant un par un à leur place.

Ça posait trois soucis :

- c'était du travail pour rien, donc l'ordinateur se fatiguait ;
- une carte que tu regardais (levée sous ta souris) était jetée et remplacée par une autre toute neuve, posée au même endroit ;
- un pion en train de glisser pouvait être remplacé en plein mouvement.

**Maintenant.** Le jeu regarde ce qui a changé et ne touche **qu'à ça**. Le pion qui bouge, bouge ; tout le reste ne bouge pas. Chaque carte de ta main et chaque pion a une **étiquette avec son nom**. Le jeu s'en sert pour reconnaître « c'est la même carte qu'avant, je la garde ». Seules les nouvelles cartes sont fabriquées.

Pourquoi : c'est plus doux pour l'ordinateur. Les cartes ne clignotent plus et ne « sautent » plus. Une carte levée sous la souris reste levée, et les animations ne sont plus coupées.

Fichiers :

- `src/interface/morph.ts` (nouveau) : le « comparateur », qui met l'ancien écran à jour pour qu'il ressemble au nouveau en changeant le moins de choses possible ;
- `src/interface/main.ts` : l'écran de partie se sert du comparateur, les cartes de la main portent leur étiquette (`data-morph`), et les animations d'entrée ne se rejouent que pour ce qui est vraiment nouveau.

### 2. Le fond des cartes est dessiné une seule fois

**Avant.** Chaque carte se dessinait entière, toute seule : le cadre, le parchemin, les bordures, les ornements, la gemme de rareté. Si tu avais trois cartes de Khim Tay, le même cadre violet était dessiné trois fois, trait par trait. C'est comme recopier trois fois le même coloriage à la main.

**Maintenant.** Le jeu dessine le fond une seule fois pour chaque sorte de carte (par exemple « cadre Khim Tay, sort, commun »), le range dans un tiroir, puis le **tamponne** sur chaque carte qui en a besoin. Il fait pareil pour les petites grilles « Déplacement » et « Portée ». Seul ce qui change d'une carte à l'autre se dessine à chaque fois : le nom, le texte, les coûts, l'attaque et les PV.

Pourquoi : une carte compte maintenant beaucoup moins de petits morceaux. Le navigateur a moins à construire et moins à comparer.

Fichiers :

- `src/interface/carte.ts` : le fond de chaque carte et les grilles deviennent des « tampons » (`<use href="#…">` en SVG) ;
- `src/interface/dessin.ts` : la fonction `ajouterDecor` range un tampon dans le tiroir, et les dessins reçoivent un nom fixe. Avant, ils recevaient un numéro qui changeait à chaque fois, et le jeu les croyait nouveaux.

### Ce qu'on a mesuré

On a fait jouer au jeu la même partie de 150 actions, avec le même hasard, une fois avec l'ancien code et une fois avec le nouveau (3 essais chacun) :

| | Avant | Après |
| --- | --- | --- |
| Temps total des clics | ≈ 4,5 s | ≈ 3,9 s (−15 %) |
| Éléments fabriqués | 258 167 | 44 958 (−83 %) |
| Morceaux dans une carte | 52 | 14 |
| Cartes de la main refaites à neuf | 516 | 100 |

Honnêtement, les clics sont un peu plus rapides, sans miracle. Le vrai gain est ailleurs : l'écran reste calme, ce que tu regardes n'est plus remplacé, et l'ordinateur fabrique cinq fois moins de choses.

Vérifié aussi :

- les 226 cartes ont été dessinées avec l'ancien et le nouveau code et comparées image par image : elles sont identiques ;
- les 681 tests du jeu passent (`npm run verifier`) ;
- les gestes à la souris ont été rejoués et marchent : soulever une carte, la poser sur le plateau, glisser un pion ;
- une partie en ligne à deux navigateurs a duré 24 tours, sans erreur.

Seul l'écran de partie utilise le comparateur. Le menu, le salon et les autres écrans se fabriquent encore d'un coup, car ils changent rarement.
