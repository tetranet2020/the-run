# The Run

[English](README.md) | **Français**

Un jeu de conduite en 3D, libre et jouable dans le navigateur : une seule route à travers la Côte d’Azur, la Normandie, les Alpes et les Rocheuses canadiennes, construite sur leur vrai relief.

**[▶ Jouer maintenant dans le navigateur](https://tetranet2020.github.io/the-run/)** (environ 14 Mo, plutôt sur un ordinateur avec un clavier)

[![Écran titre de The Run](docs/images/title-fr.jpg)](https://tetranet2020.github.io/the-run/)

| Côte d’Azur                             | Normandie                              |
| --------------------------------------- | -------------------------------------- |
| ![Côte d’Azur](docs/images/riviera.jpg) | ![Normandie](docs/images/normandy.jpg) |

| Les Alpes                          | Canada                            |
| ---------------------------------- | --------------------------------- |
| ![Les Alpes](docs/images/alps.jpg) | ![Canada](docs/images/canada.jpg) |

## Ce qu’il y a dans le jeu

- **Deux parcours** : le Grand Tour (quatre vraies régions, environ 13 km) et la route d’origine (cinq étapes imaginaires).
- **Deux voitures** : Tramontane, un roadster à propulsion avec un conducteur et une passagère, et Embrun, un SUV électrique à quatre roues motrices.
- **La météo** : soleil, nuages, brouillard, pluie, tempête, neige et blizzard. Elle change l’adhérence autant que l’image.
- **La conduite** : adhérence des pneus, transfert de charge, dérapages, dégâts visibles, accidents au ralenti et sorties de route.
- **La circulation et la police** : routes à double sens, radars, poursuites et barrages.
- Des avions, des comètes, et un moteur et une musique entièrement fabriqués par le code.
- **Deux langues** : français et anglais, au choix sur l’écran titre.
- Le tout tient dans **un seul fichier HTML d’environ 14 Mo**, qui marche sans internet.

## Construire le jeu soi-même

Il faut [Node.js](https://nodejs.org) 20 ou plus récent.

```bash
npm ci
npm run build
```

Ouvrez ensuite `dist/the-run.html` dans un navigateur. Il faut WebGL 2 et une puce graphique assez récente.

Sur un Mac avec les outils en ligne de commande de Xcode, `npm run build:mac` fabrique aussi `dist/The Run.app`.

## Commandes

| Touche  | Action                                      |
| ------- | ------------------------------------------- |
| Flèches | Conduire (bas : frein, puis marche arrière) |
| Maj     | Frein à main, dérapage                      |
| Espace  | Lâcher le souffle (accélération)            |
| C       | Changer de vue                              |
| V       | Changer la météo                            |
| T       | Se remettre sur la route                    |
| P, M, F | Pause, musique, plein écran                 |

Des boutons apparaissent sur les écrans tactiles.

## Ce qui est vrai, ce qui ne l’est pas

Le relief, les photos du sol, l’emplacement des forêts et, en France, l’emprise et la hauteur des bâtiments viennent de relevés publics. Les façades, les arbres eux-mêmes, les cabanes du Canada, l’arche et l’aiguille d’Étretat sont modélisés pour le jeu. La route suit le vrai terrain, mais pas toujours la vraie route.

## Limites connues

- Sous la neige, le roadster peut manquer de temps dès la première étape du Grand Tour.
- Le jeu a été essayé sur macOS, avec WebKit et un navigateur Chromium. Windows, Linux, les vrais téléphones et les manettes n’ont pas encore été testés : vos retours sont les bienvenus.
- Beaucoup de noms de variables sont encore en français. Un lexique se trouve dans [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (en anglais).

## Participer

Les signalements de bugs, les idées et les propositions de code sont les bienvenus, **en français ou en anglais**. Commencez par [CONTRIBUTING.md](CONTRIBUTING.md) (en anglais).

## Licence

Le code est sous [licence MIT](LICENSE). Les textures, les personnages et les données de carte gardent leurs propres licences et crédits : voir [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Données de carte : © IGN (France) ; Terrain Tiles, Mapzen/AWS et Sentinel-2 cloudless 2016 par EOX, CC BY 4.0 (Canada).

Ce projet a été réalisé avec l’aide de Claude Code.
