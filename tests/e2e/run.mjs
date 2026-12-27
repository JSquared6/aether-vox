/** Real-browser tests of the built app. Run with: npm run test:e2e. The tests themselves are in scenarios/. */
import { runTests } from './harness.mjs';
import { firstOpen, offline, update } from './scenarios/launch.mjs';
import { tapes, cases, everydayUse, refusedMicrophone, backup } from './scenarios/records.mjs';
import { backButton, menu, haunting } from './scenarios/navigation.mjs';
import { hunt, huntTasks } from './scenarios/hunt.mjs';
import { tourFits, layouts } from './scenarios/layout.mjs';

await runTests(
  [
    ['Tapes', tapes],
    ['First open', firstOpen],
    ['Offline', offline],
    ['Case files', cases],
    ['Back button', backButton],
    ['Menu', menu],
    ['Everyday use', everydayUse],
    ['Refused microphone', refusedMicrophone],
    ['Backup', backup],
    ['Haunting', haunting],
    ['The Hunt', hunt],
    ['Tasks in The Hunt', huntTasks],
    ['Walkthrough on every screen', tourFits],
    ['Screen sizes', layouts],
  ],
  [['Update and "What\'s new"', update]],
);
