# How to change Aether Vox

Run `npm run dev` while you work and `npm run verify` when you are done.

## Common changes

| I want to...                             | Change                                                           |
| ---------------------------------------- | ---------------------------------------------------------------- |
| Change what the Spirit Box says          | `src/content/spiritWords.js`                                     |
| Reword help or the walkthrough           | `src/content/guide.js`, `src/content/tour.js`                    |
| Change the haunting's timing or strength | constants at the top of `src/instrument/director.js`             |
| Change how nervous the needle is         | constants at the top of `src/instrument/emf.js` and `sensors.js` |
| Change a sound                           | `src/audio/sounds.js` (short) or `drones.js` (continuous)        |
| Change colours or layout                 | `src/index.css`                                                  |
| Add a tape category                      | `TAPE_CATEGORIES` in `src/data/schema.js`                        |

### Add a control to the unit

1. Build it in `src/components/instrument/` and place it in `src/App.jsx`.
2. Give it `data-help="yourkey"` and add `yourkey` to `src/content/guide.js`. Help mode works from there.
3. Make it at least 48 pixels tall and wide.

### Add a screen

1. Write a component in `src/components/screens/` that uses `<Sheet title="..." onClose={onClose}>`.
2. Add a line to `screens` in `src/App.jsx`.
3. Open it with `open('yourname')`. The Back button works by itself.

### Save something new

1. Add the field to `BLANK()` in `src/data/schema.js`.
2. Add it to `hydrate()` in the same file. Skip this and the value disappears on reload.
3. Add an operation such as `setYourThing` to `src/data/store.js`.
4. Add the operation to the list in `src/data/index.js`, so screens can use it.
5. Should it be in backups? Add it to `buildBackup()` and `importBackup()` in `src/data/backup.js`. Both name their
   fields one by one.
6. In `tests/unit/data.test.js`, add it to "everything survives a reload" and to "round-trips every field". Use a value
   that differs from the default, or the test proves nothing.

If you change the shape of existing data, also raise `SCHEMA_VERSION` and add a step to `MIGRATIONS`. That covers
the main record and backups. Tapes are stored apart and have no versions: give a new tape field a default in
`hydrateTape()`.

## Release a new version

1. Raise `"version"` in `package.json`, for example `1.0.0` to `1.1.0`.
2. Add release notes at the top of `src/content/changelog.js`, with the same version. Write for players. To point at a
   new control, add `tour: [{ sel: '[data-help="yourkey"]', title: '...', text: '...' }]`: a "Show me" button appears.
3. Run `npm run verify`. It fails if the version and the notes do not match.
4. Commit and push to `main`. GitHub tests, builds and publishes it.
5. Open the app on your phone. It should offer the update.

People keep the old version until they accept.

### Publish for the first time

1. Create a GitHub repository named `aether-vox` and push this folder to its `main` branch.
2. On GitHub open Settings, Pages, and set Source to "GitHub Actions".
3. The address will be `https://jsquared6.github.io/aether-vox/`.

Using another repository name? Change `/aether-vox/` in `public/404.html` too.

### Undo a bad release

Do not only re-publish old files: phones move forward, not back.

1. Run `git revert <commit>` for the bad change.
2. Raise the version again and add a release note, for example "Fixed a problem in 1.1.0".
3. Release as usual. Nobody's saved data is touched.

If the bad release raised `SCHEMA_VERSION`, keep the new version number and its migration.

## When something is wrong

| Problem                          | Look here                                                                                                                                |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| My change does not show up       | You are seeing the installed version. Accept the update, or in Chrome's developer tools choose Application, Service workers, Unregister. |
| Works online, not offline        | `npm run check` lists files missing from the offline list.                                                                               |
| No sound                         | Sound starts after the first tap. On an iPhone, check the silent switch.                                                                 |
| Needle ignores movement          | The tag says SIM: permission was refused, or the page is not on `https://`.                                                              |
| Microphone does not work         | Needs `https://` or `localhost`, and permission in the browser's site settings.                                                          |
| Browser tests cannot find Chrome | `CHROME=/path/to/chrome npm run test:e2e`                                                                                                |
| "Give this number a name"        | Move the number to a constant at the top of the file, with its unit in the name.                                                         |
