# The Run

**English** | [Français](README.fr.md)

An open source 3D driving game in the browser: one road through the French Riviera, Normandy, the Alps and the Canadian Rockies, built on their real relief.

**[▶ Play now in your browser](https://tetranet2020.github.io/the-run/)** (about 14 MB, best on a computer with a keyboard)

[![Title screen of The Run](docs/images/title.jpg)](https://tetranet2020.github.io/the-run/)

| French Riviera                             | Normandy                              |
| ------------------------------------------ | ------------------------------------- |
| ![French Riviera](docs/images/riviera.jpg) | ![Normandy](docs/images/normandy.jpg) |

| The Alps                          | Canada                            |
| --------------------------------- | --------------------------------- |
| ![The Alps](docs/images/alps.jpg) | ![Canada](docs/images/canada.jpg) |

## Features

- **Two routes**: the Grand Tour (four real regions, about 13 km) and the original route (five imaginary stages).
- **Two cars**: Tramontane, a rear-wheel-drive roadster with a driver and a passenger, and Embrun, a four-wheel-drive electric SUV.
- **Weather**: sun, clouds, fog, rain, storm, snow and blizzard. It changes the grip as well as the picture.
- **Physics**: tyre grip, load transfer, drifts, damage you can see, slow-motion crashes, and driving off the road.
- **Traffic and police**: two-way traffic, speed cameras, chases and roadblocks.
- Planes, comets, and an engine sound and soundtrack synthesised in code.
- **Two languages**: English and French, chosen on the title screen.
- Everything ends up in **one HTML file of about 14 MB** that runs offline.

## Build it yourself

You need [Node.js](https://nodejs.org) 20 or later.

```bash
npm ci
npm run build
```

Then open `dist/the-run.html` in your browser. WebGL 2 and a reasonably recent graphics chip are required.

On a Mac with the Xcode command line tools, `npm run build:mac` also makes `dist/The Run.app`.

## Controls

| Key        | Action                            |
| ---------- | --------------------------------- |
| Arrow keys | Drive (down: brake, then reverse) |
| Shift      | Handbrake, drift                  |
| Space      | Boost                             |
| C          | Change view                       |
| V          | Change weather                    |
| T          | Back on the road                  |
| P, M, F    | Pause, music, full screen         |

Touch buttons appear on touch screens.

## What is real and what is not

The relief, the ground photos, the forest locations and, in France, the footprint and height of the buildings come from open survey data. The facades, the trees themselves, the Canadian cabins, and the Étretat arch and needle are modelled for the game. The road follows the real terrain, but not always the real road.

## Known limits

- The roadster can run out of time in snow on the first stage of the Grand Tour.
- Tested on macOS in WebKit and in a Chromium browser. Windows, Linux, real phones and gamepads have not been tested yet: reports are welcome.
- Many variable names are still in French. See the glossary in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Contributing

Bug reports, ideas and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md); [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how the code fits together.

## Licence

The code is under the [MIT licence](LICENSE). Textures, people and map data keep their own licences and credits: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Map data: © IGN (France); Terrain Tiles, Mapzen/AWS and Sentinel-2 cloudless 2016 by EOX, CC BY 4.0 (Canada).

This project was built with the help of Claude Code.
