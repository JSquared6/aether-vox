# About this program

**Aether Vox: 1974 Field Unit** is a pretend ghost-hunting kit for phones, styled like a heavy 1970s instrument. It runs
in the browser, installs to the home screen, and works with no internet at all.

- Try it: <https://jsquared6.github.io/aether-vox/>
- Code: <https://github.com/JSquared6/aether-vox>

This page is for two readers. If you are **learning**, read it top to bottom: it explains the ideas, then how to build
something like it. If you are **preparing for an interview**, read "In one minute", "Six decisions worth talking about"
and "Interview questions".

## In one minute

> Aether Vox is an offline-first progressive web app made with React and Vite. It has no server: saved data, sound,
> recording and the needle simulation all run on the phone. The interesting parts are the data layer, which is built so
> that a bad save, a damaged backup or a half-loaded page cannot destroy someone's data; sound that is generated in code
> instead of played from files; and updates that wait politely until the user says yes. It is covered by unit tests and
> by tests that use the app in a real browser, and every push to main is tested and published automatically.

|                              |                                                                                                             |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Built with                   | React 19, Vite 8, Tailwind CSS 3, Workbox, plain JavaScript                                                 |
| Libraries that ship to users | React, a small QR code generator, and Workbox for offline support                                           |
| Size                         | about 11,000 lines of code, styles and comments in about 100 small files; about 120 KB of compressed script |
| Tests                        | Vitest and fast-check for units, Playwright for a real Chrome                                               |
| Hosting                      | GitHub Pages, published by GitHub Actions                                                                   |

## What it does

- **EMF meter:** a needle that reacts to the phone's movement, or to a simulation when there are no sensors.
- **Tape recorder:** 5-second recordings, played normally, slowly, backwards or in an echoing hall, with a spectrogram.
- **Spirit Box:** radio static that now and then speaks, using the phone's own voice.
- **The Hunt:** a choose-your-own-adventure scavenger hunt. Riddles lead to places in the player's home, a ghost turns up, and
  choices change the story. Eight ghosts, eight endings and dozens of places and encounters give more than 10,000 routes.
- **Case files:** written reports, with backup and restore.
- **Two secrets** that the app hints at but never explains. The README gives them away.

It is a game. Nothing in it detects ghosts, and the app says so on its first page.

## How it was built

The project was built with an AI coding assistant (Claude Code), directed and reviewed by its owner. The commit history
says so too. The process is worth copying whoever writes the code:

1. **Plan first.** The features, the screen layout and the risky parts were agreed before any code.
2. **Build it working, then restructure.** The first version had a few large files. Once tests protected its behaviour, it
   was split into the folders you see now.
3. **Audit it with fresh eyes.** Separate reviews of the code and of the user experience found real problems: flashing that
   was too fast to be safe, typed text lost by the Back button, a rare way to lose saved cases.
4. **Fix the cause and add a test.** Several tests in this project exist because something once went wrong.
5. **Break it on purpose.** Safety rules were removed in a copy to prove that the tests notice.

## The ideas behind it

Each idea comes with the file to open.

**Offline first.** A _service worker_ is a script the browser keeps running beside the page. Ours stores every file of the
app on the first visit, then answers from that store. → [src/sw.js](src/sw.js)

**One source of truth.** All saved data lives in one object. Screens never change it directly; they call an operation such
as `addCase()`, and React redraws through `useSyncExternalStore`. → [src/data/store.js](src/data/store.js)

**Distrust everything you read.** Saved data and backup files pass through `hydrate()`, which builds a clean record and
copies only fields that pass a check. Damaged or hostile input becomes safe defaults. → [src/data/schema.js](src/data/schema.js)

**Sound without files.** Oscillators, noise and filters from the Web Audio API make every click, buzz and rumble.
→ [src/audio/sounds.js](src/audio/sounds.js), [src/audio/drones.js](src/audio/drones.js)

**Simulation apart from drawing.** The needle is a mass on a spring, calculated about 60 times a second. The meter draws the
result straight to the page, skipping React, because re-rendering that often would waste battery.
→ [src/instrument/emf.js](src/instrument/emf.js), [Meter.jsx](src/components/instrument/Meter.jsx)

**Rules apart from story.** The Hunt is a small state machine: a function takes the hunt and an action and returns the next
hunt. It knows nothing about screens, so a test can play 3,000 whole games in a second. The riddles and choices are plain
data that anyone can edit. → [src/hunt/engine.js](src/hunt/engine.js), [src/content/hunt/encounters.js](src/content/hunt/encounters.js)

**Ask the device, then cope.** Sensors, vibration, the camera light and install prompts differ between phones. Each one is
checked for, and the app carries on without it. → [src/device/platform.js](src/device/platform.js)

## Six decisions worth talking about

Every decision has a price. Being able to name it is what makes this section useful in an interview.

| Decision                                                   | Why                                                                                                | What it costs                                                             |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| **No server**                                              | Works in a cellar with no signal, costs nothing to run, keeps young users' data private            | No sync between devices. Users must make their own backups.               |
| **Save twice**: localStorage at once, IndexedDB just after | IndexedDB may not finish while a page is closing; localStorage does. The newer copy wins on start. | More code, and a rule for choosing between copies                         |
| **Updates wait for a yes**                                 | A page that reloads by itself can ruin a recording                                                 | Some people stay on old versions, so old saved data must keep working     |
| **Folders depend one way**, enforced by the linter         | Data, sound and simulation can be tested without a screen                                          | Some wiring has to happen higher up, in hooks                             |
| **Strict content security policy**                         | Even a crafted backup cannot run code or contact another site                                      | No inline scripts, and no outside fonts or analytics                      |
| **Flashing capped at 2.5 a second**                        | More than 3 a second can trigger seizures                                                          | A tamer effect. A test guards the limit, and users can turn flashing off. |

## Build something like it yourself

To run this project, follow the [README](README.md). To learn from it, build your own small version in this order. Each step
works before you start the next.

1. **Start.** Run `npm create vite@latest my-unit -- --template react`. Show one switch and one number.
2. **Move the needle.** Write a plain JavaScript module that calculates a value with `requestAnimationFrame` and passes it
   to listeners. Draw it as an SVG line. Keep React out of the module.
3. **Make a sound.** Create an `AudioContext` inside a tap, because browsers block sound before one. Play a short burst of
   noise through a filter: that is a Geiger click.
4. **Save something.** Start with localStorage and one `hydrate()` function. Move to IndexedDB when you store recordings.
5. **Record.** Use `getUserMedia` and `MediaRecorder`. Plan for "no": what does the user see if they refuse?
6. **Go offline.** Add `vite-plugin-pwa`. Build, open the preview, turn the network off in the developer tools and reload.
7. **Publish.** Set `base: './'` in the Vite config, because GitHub Pages serves projects from a subfolder. Copy the idea of
   [deploy.yml](.github/workflows/deploy.yml).
8. **Release version 2.** This is the step people skip. Check that a phone with version 1 is offered the update and keeps
   its data.

Then test it on real phones. Desktop Chrome can imitate a screen size, but not an iPhone's sound and permission rules.

## What developers usually want to know

- **Where do I start reading?** [src/App.jsx](src/App.jsx), then [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the folder map.
- **How do I change something?** [docs/HOW-TO.md](docs/HOW-TO.md) has recipes, the release steps and how to undo a release.
- **How do I know I broke nothing?** `npm run verify` runs the linter, the type check, unit tests, the code reference build, build checks and browser tests.
- **Why JavaScript and not TypeScript?** To keep the entry bar low. Checks at the edges (`hydrate()`) and tests cover part
  of what types would. For a larger team, TypeScript would be the first thing to add.
- **What must never change?** The storage names in [src/data/database.js](src/data/database.js). Renaming them would strand
  everyone's data.

### Known limits

- Automated tests run in Chrome only. Safari and real phones have to be checked by hand.
- Most browsers hide the real magnetic sensor, so the needle usually follows movement. The temperature is always simulated.
- iPhones offer web apps no vibration and no control of the camera light.
- The Spirit Box needs a voice installed on the phone to speak offline.

## Interview questions

Try to answer before you read on, and open the file so that you can explain the code itself.

**How does it work with no internet?**
The service worker stores all files on the first visit and answers requests from that store. `npm run check` fails if a
built file is missing from the list, because that mistake is invisible while you are online.

**How do you avoid losing user data?**
Two copies, checked input, and all-or-nothing writes. Nothing is saved until the old data has been read. If saved data
cannot be read, saving stops instead of overwriting it. See [tests/unit/data.test.js](tests/unit/data.test.js).

**Tell me about a bug you learned from.**
The unit could be used before its saved data had loaded. Flipping a switch in that moment saved a blank record with a newer
date, so the blank one won on the next start. It needed a slow phone and a quick finger, so ordinary testing never showed it.
The fix was a `loaded` flag plus a test that taps too early. The lesson: check what happens _between_ "started" and "ready".

**How is a new version delivered?**
The browser sees that `sw.js` changed and downloads the new version in the background. It waits until the user accepts, then
the app restarts and shows the release notes that person has not seen. See [src/hooks/useAppUpdate.js](src/hooks/useAppUpdate.js).

**Why does the needle bypass React?**
It changes about 60 times a second and affects one SVG attribute. React still owns everything that changes at human speed.

**How do you test something random, like a ghost?**
Test the rules, not the exact values: stages come in order, the needle stays on the dial, flashes stay under the limit. Fake
timers run ten seconds in an instant. `fast-check` throws random input at the data checks.

**How do you know every ending can be reached?**
A test plays 3,000 random hunts through the same rules the app uses and collects the endings. Another checks that every
riddle's answers fit only their own place. See [tests/unit/hunt.test.js](tests/unit/hunt.test.js).

**What would you do next?**
Add TypeScript, run the browser tests in Safari's engine too, and test on a set of real phones. If people asked for sync, that
would need a server, accounts and a privacy review, so it is a product decision before it is a coding one.

### If you show this in an interview

- **Be straight about your part.** Say that it was built with an AI assistant, and which decisions, reviews and changes were
  yours. Interviewers will ask, and a clear answer counts in your favour.
- **Make one change of your own first.** Add a tape category or a playback mode, with a test. Then you have something real to
  walk through.
- **Demo in three minutes:** power on, record and play a tape backwards, switch to airplane mode and reload, then open
  `store.js` and explain why data is saved twice.
