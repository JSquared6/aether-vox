// Aether Vox service worker: precache everything, open offline, never interrupt the user with updates.
import { precacheAndRoute, cleanupOutdatedCaches, matchPrecache } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { setCacheNameDetails } from 'workbox-core';

// The host is shared with other apps, so every cache we own carries our prefix.
setCacheNameDetails({ prefix: 'aethervox' });
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

const TEMPORARY_REDIRECT = 302;
const SCOPE = self.registration.scope;
/** The code reference sits beside the app on the website. It is not part of the app, so it is left to the network. */
const CODE_REFERENCE = `${SCOPE}api-docs/`;

// A page request with no file behind it (a mistyped or stale address): the app's relative paths only work from
// its own folder, so send the browser there instead of serving index.html at the wrong depth.
registerRoute(
  ({ request, url }) => request.mode === 'navigate' && !url.href.startsWith(CODE_REFERENCE),
  async ({ url }) => {
    if (url.href === SCOPE || url.href === `${SCOPE}index.html`)
      return (await matchPrecache('index.html')) || Response.error();
    return Response.redirect(SCOPE, TEMPORARY_REDIRECT);
  },
);

// A new version installs in the background and waits; the page asks for it when the user taps "Update".
self.addEventListener('message', (e) => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
