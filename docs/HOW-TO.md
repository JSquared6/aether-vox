# How to change Aether Vox

Run `npm run dev` while you work and `npm run verify` when you are done.

## Common changes

| I want to...                                         | Change                                                                                       |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Change what the Spirit Box says                      | `src/content/spiritWords.js`                                                                 |
| Reword help or the walkthrough                       | `src/content/guide.js`, `src/content/tour.js`                                                |
| Add a riddle or a place to The Hunt                  | copy an entry in `src/content/hunt/places.js`                                                |
| Add a ghost                                          | `src/content/hunt/ghosts.js`; the name needs exactly six letters                             |
| Add an encounter or a choice                         | `src/content/hunt/encounters.js`                                                             |
| Change when hints appear or how much trust is needed | constants at the top of `src/hunt/engine.js`                                                 |
| Change the haunting's timing or strength             | constants at the top of `src/instrument/director.js`                                         |
| Change how nervous the needle is                     | constants at the top of `src/instrument/emf.js` and `sensors.js`                             |
| Change a sound                                       | `src/audio/sounds.js` (short) or `drones.js` (continuous)                                    |
| Change colours                                       | names at the top of `src/styles/base.css`; the dial in `Meter.jsx`, the reels in `Reels.jsx` |
| Change the browser bar and splash colour             | `index.html` and `vite.config.js` (`theme_color`)                                            |
| Change the layout                                    | `src/styles/layout.css`                                                                      |
| Add a tape category                                  | `TAPE_CATEGORIES` in `src/data/schema.js`                                                    |

Hunt places must be safe for a young teen alone: indoors, on the floor, nothing hot, high or wet. `npm test` checks that a
new entry is complete and that its answers do not also fit another place. A place inside another one, such as under the bed,
names it in `inside`.

### Add a control to the unit

1. Build it in `src/components/instrument/` and place it in `src/components/instrument/Unit.jsx`.
2. Give it `data-help="yourkey"` and add `yourkey` to `src/content/guide.js`. Help mode works from there.
3. Make it at least 48 pixels tall and wide.

### Add a screen

1. Write a component in `src/components/screens/` that uses `<Sheet title="..." onClose={onClose}>`.
2. Add a line to `screens` in `src/components/Screens.jsx`.
3. Add a way in. From the dock: a line in `items` in `src/components/instrument/Dock.jsx`, plus an entry with the same
   name in `src/content/guide.js`. The buttons share one row, so keep the label short and run `npm run test:e2e`. From the Menu: a button that calls `onOpen('yourname')`, as in `menu/HelpTab.jsx`.
   The Back button works by itself.

### Save something new

1. Add the field to `BLANK()` in `src/data/schema.js`.
2. Add it to `hydrate()` in the same file. Skip this and the value disappears on reload.
3. Add an operation such as `setYourThing` to `src/data/store.js`.
4. Add the operation to the list in `src/data/index.js`, so screens can use it.
   A new field inside a hunt goes into `begin()` in `src/hunt/engine.js` and `hydrateHunt()` in `schema.js` instead.
5. Should it be in backups? Add it to `buildBackup()` and `importBackup()` in `src/data/backup.js`. Both name their
   fields one by one. Mention it in the texts that list what is saved, in `BackupButtons.jsx` and `menu/SettingsTab.jsx`.
6. In `tests/unit/data.test.js`, add it to "everything survives a reload" and to "round-trips every field". Use a value
   that differs from the default, or the test proves nothing.

If you change the shape of existing data, also raise `SCHEMA_VERSION` and add a step to `MIGRATIONS`. That covers
the main record and backups. Tapes are stored apart and have no versions: give a new tape field a default in
`hydrateTape()`.

## Document a function

Every function at the top of a file has a comment saying what it does. Give types to its inputs and its result:

```js
/**
 * Reads a saved tape.
 *
 * @param {string} id
 * @param {number} [maxSeconds] square brackets mean optional
 * @returns {Promise<Tape>}
 */
```

Add words after a name only when the name does not say it all, such as the unit or what `null` means. In a `@typedef`, the description goes below the name; above it, the reference leaves it out.

Then run `npm run types` (do the types fit the code?), `npm run lint` (is anything undocumented?) and `npm run docs` (builds the reference).

## Release a new version

1. Raise `"version"` in `package.json`, for example `1.0.0` to `1.1.0`.
2. Add release notes at the top of `src/content/changelog.js`, with the same version. Write for players. To point at a
   new control, add `tour: [{ sel: '[data-help="yourkey"]', title: '...', text: '...' }]`: a "Show me" button appears.
3. Run `npm run verify`. It fails if the version and the notes do not match.
4. Commit, tag and push: `git tag v1.2.0` with your number, then `git push origin main --tags`. GitHub tests, builds and
   publishes it. The tags are what you need to undo a release, so never skip one.
   Not sure of a change? Push it to a branch and open a pull request: GitHub then runs the checks and publishes nothing.
5. Open the app on your phone. It should offer the update.

People keep the old version until they accept.

### Publish for the first time

1. Create a GitHub repository named `aether-vox` and push this folder to its `main` branch.
2. On GitHub open Settings, Pages, and set Source to "GitHub Actions".
3. The address will be `https://jsquared6.github.io/aether-vox/`.

Using another repository name? Change `/aether-vox/` in `public/404.html` too.

### Undo a bad release

Do not only re-publish old files: phones move forward, not back.

The example undoes 1.2.0, and the release before it was 1.0.0. Use your own two tags.

1. Undo every commit between the two tags: `git revert --no-commit v1.0.0..v1.2.0`. If you want to keep part of the release,
   fix that part instead.
2. **Keep the newer saved data, and these instructions**, which step 1 also turned back into older ones:
   `git checkout v1.2.0 -- docs src/data tests/unit/data.test.js`. Never skip this. Older code deletes the saved fields it does not
   know, for good, the first time people open the app.
3. The revert also brings back the old version number and notes. Set a number higher than the bad release (after a bad
   1.2.0, use 1.2.1) and add a note such as "Fixed a problem in 1.2.0".
4. Release as usual, from step 3 of "Release a new version". `npm run verify` must pass.

This works because `src/data/` depends on nothing else in the app. Keep it so: older screens must be able to use newer data
code, so add operations to it rather than changing what existing ones return.

Going back past 1.2.0 leads to 1.0.0: version 1.1.0 was never published on its own.

## When something is wrong

| Problem                             | Look here                                                                                                                                |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| My change does not show up          | You are seeing the installed version. Accept the update, or in Chrome's developer tools choose Application, Service workers, Unregister. |
| Works online, not offline           | `npm run check` lists files missing from the offline list.                                                                               |
| No sound                            | Sound starts after the first tap. On an iPhone, check the silent switch.                                                                 |
| Needle ignores movement             | The tag says SIM: permission was refused, or the page is not on `https://`.                                                              |
| Microphone does not work            | Needs `https://` or `localhost`, and permission in the browser's site settings.                                                          |
| I pushed, but nothing was published | On GitHub open the Actions tab and the newest run. A red step says which check failed. The old version stays online until it passes.     |
| Browser tests cannot find Chrome    | `CHROME=/path/to/chrome npm run test:e2e`                                                                                                |
| "Give this number a name"           | Move the number to a constant at the top of the file, with its unit in the name.                                                         |
