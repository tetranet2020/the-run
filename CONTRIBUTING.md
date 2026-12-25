# Contributing

Thank you for helping to improve The Run. You can write issues and pull requests in English or in French.

## Getting started

```bash
npm ci
npm run build:readable
```

Open `dist/the-run.html`, change a file in `src/`, build again and reload. `build:readable` skips minification, so browser errors point at readable code.

## Before you open a pull request

1. Run `npm run format`, then `npm run build`.
2. Drive the part of the game you changed, with both cars if it touches physics.
3. Check that the browser console shows no errors.
4. Say what you tested, and add a screenshot if the picture changes.

If you add or change a text shown in the game, wrap it in `tr('...')`, add its translation to `src/i18n.js` and run `npm run check:translations`.

Keep one topic per pull request. For a large change, open an issue first.

## Good places to start

- Give the roadster a fairer timer in snow (`tNeige` in `src/game.js`).
- Test on Windows, Linux, phones and gamepads, and report what you find.
- Rename French identifiers to English, one file at a time, without changing behaviour.
- Turn the concatenated source files into real ES modules.
- Add automated tests, using the debug API in `docs/ARCHITECTURE.md`.
- Translate the game: add a language to `LANGS` and `TEXTS` in `src/i18n.js`.
- Add a new region (see `docs/ARCHITECTURE.md`).

## Assets and data

- Only add files whose licence allows redistribution (CC0, CC BY, open government data). Add them to `THIRD_PARTY_NOTICES.md` in the same pull request.
- Do not add real car brands, logos, or music and models taken from other games.
- Keep the game playable offline: no request to a server while playing.

By contributing, you agree that your code is released under the MIT licence.
