import { useRef } from 'react';
import { useDialog } from '../../hooks/useDialog.js';
import Button from '../ui/Button.jsx';
import { InstallGuide } from './InstallGuide.jsx';

/**
 * The first page people see: what this is and how to keep it.
 *
 * @param {{ onEnter: () => void, onInstall: (() => void) | null }} props `onInstall` is null where the browser has
 *   no install button
 */
export default function Landing({ onEnter, onInstall }) {
  const page = useRef(/** @type {any} */ (null));
  useDialog(page);
  return (
    <div ref={page} tabIndex={-1} className="landing walnut">
      <main className="leather">
        <header className="flex items-center gap-3">
          <img src="icon.svg" alt="" width="72" height="72" className="rounded-xl" />
          <div className="nameplate brushed stamped flex-1">
            <h1 className="text-lg tracking-[.18em]">AETHER VOX</h1>
            <p className="text-xs tracking-[.2em]">1974 FIELD UNIT</p>
          </div>
        </header>
        <section className="panel p-3 flex flex-col gap-2">
          <h2 className="paper-label title">What is this?</h2>
          <p className="text-sm">
            A pretend 1970s ghost-hunting kit for your phone. Watch the needle, record strange sounds, listen
            to the Spirit Box, and go on The Hunt: a ghost story round your own home, where you choose what
            happens. It is a game: nothing here detects real ghosts.
          </p>
          <p className="text-sm">Everything stays on your phone. No account, no ads, no tracking.</p>
        </section>
        <p className="notice">
          <b>Warning:</b> flashing lights and sudden loud sounds can happen. You can turn flashing off on the
          next page.
        </p>
        <Button look="brass" className="text-base shrink-0" onClick={onEnter}>
          ENTER THE UNIT
        </Button>
        <section className="panel p-3 flex flex-col gap-3">
          <h2 className="paper-label title">Keep it on your home screen</h2>
          <InstallGuide onInstall={onInstall} />
        </section>
        <section className="panel p-3 flex flex-col gap-2">
          <h2 className="paper-label title">Good to know</h2>
          <p className="text-sm">On an iPhone, turn off the silent switch or you will hear nothing.</p>
        </section>
      </main>
    </div>
  );
}
