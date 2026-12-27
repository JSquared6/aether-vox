# Aether Vox: 1974 Field Unit

A pretend 1970s ghost-hunting kit for phones: EMF meter, tape recorder, Spirit Box, case files and
The Hunt, a choose-your-own-adventure scavenger hunt round the player's home.
It is a game, made for young teens. It installs from the browser and works with no internet at all.

## Start here

You need [Node.js](https://nodejs.org) 22.22, 24.15 or 26 (or a later release of those). For the browser tests you also need Google Chrome.

```
npm install        # once
npm run dev        # work on the app; the page refreshes as you save
npm run verify     # run every check before you publish
```

| Command            | What it does                                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`      | Development server. No offline support here.                                                                                 |
| `npm run build`    | Builds the real app into `dist/`.                                                                                            |
| `npm run preview`  | Serves `dist/`, with offline support.                                                                                        |
| `npm test`         | Unit tests: saved data, backups, needle, sensors, tape playback, haunting, The Hunt, Spirit Box, spectrogram, release notes. |
| `npm run check`    | Builds, then checks the offline file list, security policy and release notes.                                                |
| `npm run test:e2e` | Builds, then uses the app in Chrome like a person would.                                                                     |
| `npm run lint`     | Finds likely mistakes, unnamed numbers and untidy formatting.                                                                |
| `npm run types`    | Checks that the code agrees with the types in its comments.                                                                  |
| `npm run docs`     | Builds the code reference into `api-docs/`. Open `api-docs/index.html` in a browser.                                         |
| `npm run format`   | Fixes the formatting.                                                                                                        |
| `npm run icons`    | Redraws the PNG icons from `public/icon.svg`.                                                                                |

## Where to read next

- [ABOUT_THIS_PROGRAM.md](ABOUT_THIS_PROGRAM.md): what this is, how it was built, how to build your own, interview notes
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): folder map and how the parts work together
- [docs/HOW-TO.md](docs/HOW-TO.md): recipes for common changes, releasing, undoing a release, and fixing problems

## The secrets

They have no label in the app, on purpose.

- Hold the brass nameplate for 0.7 seconds: the Séance Script, where you type what the Spirit Box says next.
- Double-tap the top-right brass screw: a 10-second haunting in three stages. Double-tap again to stop it.

## Three rules

1. **No outside requests.** No web fonts, no libraries from a CDN, no analytics. The app must open with no signal.
2. **Never flash more than 3 times a second.** Faster flashing can cause seizures. A test guards this.
3. **Never rename the storage names** in `src/data/database.js`. That would strand everyone's saved data.
