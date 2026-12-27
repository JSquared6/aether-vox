# How Aether Vox is built

React draws the screen, Tailwind and `src/index.css` style it, Vite builds it. There is no server: everything runs and
is saved on the phone.

## Folder map

```
src/
  main.jsx            starts the app
  App.jsx             puts the unit together and decides which screen is open
  index.css           lists the style files; styles/ holds them, one per area
  sw.js               service worker: makes the app open offline

  content/            WORDS. Edit these without knowing the code
    guide.js            what each control does (help mode, field guide, walkthrough)
    tour.js             steps of the first-run walkthrough
    install.js          how to install, per device
    spiritWords.js      what the Spirit Box can say
    playback.js         the four tape playback modes
    changelog.js        release notes shown after an update

  components/
    ui/                 reusable pieces: Button, Sheet (drawer), Tabs, Field
    instrument/         the unit itself: Header, Meter, Controls, TapeDeck, Reels, LiveWaterfall, Dock
    screens/            everything that opens over the unit; menu/ holds the four menu tabs
    notices/            update offer, storage warning, help card, recorder problems
    format.js           dates, sizes and plurals as text
    exportBackup.js     hands the backup file to the user

  hooks/              React glue: open screens, saved data, app updates, install button, gestures
  instrument/         the simulation: emf.js (field strength), sensors.js (phone sensors), director.js (haunting)
  audio/              all sound, made in code: effects, drones, Spirit Box, recording, spectrogram
  data/               everything saved: shape and checks, storage, tapes, backups, tabs in step
  device/             phone features: vibration, screen lock, torch, which phone this is

public/               files copied as they are: icons, 404.html, .nojekyll
scripts/              make-icons.mjs, check-dist.mjs
tests/unit/           fast tests without a browser
tests/e2e/            tests in real Chrome; harness.mjs is the setup, run.mjs the tests
```

## Which part may use which

| Folder                      | May use                                            |
| --------------------------- | -------------------------------------------------- |
| `components`                | everything below                                   |
| `hooks`                     | `instrument`, `audio`, `data`, `device`, `content` |
| `instrument`                | `audio`, `device`                                  |
| `audio`                     | `content`                                          |
| `data`, `device`, `content` | nothing else in the app                            |

Nothing uses a folder above it. `data`, `device`, `audio` and `instrument` know nothing about React or the screen, so
they can be tested and changed alone. Import saved data only through `src/data/index.js`.

## How things flow

**The needle.** `sensors.js` reads the phone's movement. About 60 times a second `emf.js` mixes that with drift and the
haunting, then hands a reading to its listeners. `Meter.jsx` moves the needle directly, without React, to stay smooth.

**Saving.** A screen calls an operation such as `addCase()`. `store.js` changes the state, tells the screens, and saves
150 ms later. It saves twice: a small copy in localStorage, written at once even while the page is closing, and the main
copy in IndexedDB. On start the newer one wins. Whatever is read back goes through `hydrate()` in `schema.js`, which
throws away anything it does not recognise.

**Opening a screen.** `useLayer.js` keeps the name of the open screen (`'menu'`, `'tapes'`, ...). Opening one adds a
browser-history entry, so the phone's Back button returns to whatever was there before. `App.jsx` has the list of names in `screens`.

**The Spirit Box.** Before each word it asks for the next Séance Script line, which is part of the saved data. With no
lines left it picks a random word. Every word also appears on the status line.

**The haunting.** `director.js` runs a 10-second timeline and tells the meter, the sounds and the screen what to do.

**Updating.** When the app opens, the browser compares `sw.js` with the published one. If it changed, the new version
downloads quietly and waits. `useAppUpdate.js` then shows "A new version is ready". After the user taps Update, the app
restarts and shows the release notes newer than the version that phone last used.

## Browser differences worth knowing

- iPhones ask for motion-sensor permission, and only directly after a tap. That is why Power calls
  `startSensors()` inside the tap, without waiting for anything.
- iPhones have no vibration, no torch control and no install button for web apps. The code checks and carries on.
- Chrome hides the real magnetic sensor, so most phones show MOTION. The cold-spot temperature is always simulated.
- Sound, microphone, sensors and offline support need `https://` or `localhost`.
