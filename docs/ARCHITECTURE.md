# Architecture

## Build

`build.mjs` joins the files of `src/` in a fixed order, bundles them with the libraries through esbuild, embeds every asset as base64, and writes `dist/the-run.html`. The files share **one scope**: they are not ES modules, and order matters.

| Order | File         | Role                                                                  |
| ----- | ------------ | --------------------------------------------------------------------- |
| 1     | `i18n.js`    | Languages, translations and page texts                                |
| 2     | `world.js`   | Maths, stages, road path, relief of the original route, shape builder |
| 3     | `render.js`  | Three.js renderer, sky, clouds, shared shader patch, image effects    |
| 4     | `scenery.js` | Trees, terrain materials, road ribbon, placement                      |
| 5     | `regions.js` | The four real regions, tunnels, houses, landmarks                     |
| 6     | `weather.js` | Weather states, rain, snow, particles, lightning                      |
| 7     | `cars.js`    | The two player cars                                                   |
| 8     | `people.js`  | Driver, passenger and hair simulation                                 |
| 9     | `sound.js`   | Engine and music                                                      |
| 10    | `traffic.js` | Traffic models, planes, comets                                        |
| 11    | `physics.js` | Car physics, collisions, damage, traffic behaviour, police            |
| 12    | `offroad.js` | Leaving the road, rolling, slow-motion camera                         |
| 13    | `game.js`    | Game loop, timer, menus, camera, debug API                            |

`src/index.html` holds the page, the menus and the styles.

## Coordinates

Physics works in the frame of the road: `s` is the distance along the road, `x` the offset to the right, and yaw `psi` is positive to the right. The scene uses the Three.js frame, in metres.

## Debug API

`window.theRun` is available in the browser console. For example:

```js
theRun.meteo('pluie', 1); // rain, immediately
theRun.go(4700, 25); // jump to 4,700 m at 25 m/s
theRun.auto(true); // autopilot
theRun.sim(10); // simulate 10 seconds without drawing
theRun.vide(); // remove the traffic
```

Weather names are `soleil`, `nuages`, `brume`, `pluie`, `tempete`, `neige` and `blizzard`.

## Region data

`assets/regions/` is generated. You do not need to rebuild it to work on the game. To regenerate it you need `ffmpeg`, `cwebp` and about 220 MB for the downloads:

```bash
node tools/download-regions.mjs ../geodata
node tools/prepare-regions.mjs ../geodata
```

`download-regions.mjs` fetches the surveys. `prepare-regions.mjs` finds a drivable road on the real terrain, then crops and compresses the relief, trees, buildings and photos around it. To add a region, start with `REG` in both scripts, `STAGES` in `world.js`, `LIEUX` in `regions.js`, and the `photo` list in `build.mjs`.

`tools/build-people.mjs` regenerates `assets/people/` from the data folder of [HumanGenWeb](https://github.com/NastyFFM/HumanGenWeb), and `tools/convert-textures.mjs` converts KTX2 textures to JPEG.

## Glossary

The game was first written in French, and many identifiers still are.

| French        | English        | French            | English        |
| ------------- | -------------- | ----------------- | -------------- |
| `abimer`      | damage         | `monde`           | world          |
| `arbre`       | tree           | `neige`           | snow           |
| `brume`       | fog            | `nuages`          | clouds         |
| `choc`        | impact         | `tempete`         | storm          |
| `ciel`        | sky            | `pluie`           | rain           |
| `lieux`       | places         | `ralenti` (`Ral`) | slow motion    |
| `lancerAvion` | launch a plane | `reparer`         | repair         |
| `limite`      | limit          | `seuil`           | threshold      |
| `maisons`     | houses         | `soleil`          | sun            |
| `meteo`       | weather        | `sortir`          | leave the road |
| `vide`        | empty          | `voies`           | lanes          |
