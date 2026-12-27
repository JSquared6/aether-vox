import { useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import Button from '../../ui/Button.jsx';

const QUIET_ZONE = 4; // empty squares scanners need around the code
const ANY_SIZE = 0; // lets the library pick the smallest QR version that fits
const ERROR_CORRECTION = 'M'; // still scans with about 15% of the code hidden

/**
 * The app's own address, wherever it is hosted.
 *
 * @returns {string}
 */
const appUrl = () => new URL('./', location.href).href;
/**
 * Whether friends could not open this address, because it is on the developer's own computer or network.
 *
 * @returns {boolean}
 */
const isPrivateAddress = () => /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);

/**
 * Draws a QR code without any network or image file.
 *
 * @param {{ text: string }} props
 */
function QrCode({ text }) {
  const { size, path } = useMemo(() => {
    const code = qrcode(ANY_SIZE, ERROR_CORRECTION);
    code.addData(text);
    code.make();
    const count = code.getModuleCount();
    /** @type {string[]} */
    const squares = [];
    for (let row = 0; row < count; row += 1) {
      for (let column = 0; column < count; column += 1) {
        if (code.isDark(row, column)) squares.push(`M${column + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`);
      }
    }
    return { size: count + 2 * QUIET_ZONE, path: squares.join('') };
  }, [text]);
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="qr"
      role="img"
      aria-label={`QR code for ${text}`}
      shapeRendering="crispEdges"
    >
      <path d={path} />
    </svg>
  );
}

/** Ways to send the app to a friend: text message, link or QR code. */
export default function ShareTab() {
  const url = appUrl();
  const [copyLabel, setCopyLabel] = useState('COPY LINK');
  const message = `Aether Vox, a pretend 1970s ghost-hunting kit for your phone: ${url}`;
  const copy = () =>
    navigator.clipboard.writeText(url).then(
      () => setCopyLabel('COPIED ✓'),
      () => setCopyLabel('COULD NOT COPY'),
    );
  const share = () => navigator.share({ title: 'Aether Vox', url }).catch(() => {}); // rejects when the user cancels
  return (
    <>
      {isPrivateAddress() && (
        <p className="notice">This is a test address. Friends can open it only after the app is published.</p>
      )}
      <a
        className="pbtn keycap sel flex items-center justify-center"
        href={`sms:?&body=${encodeURIComponent(message)}`}
      >
        TEXT THE LINK
      </a>
      <div className="flex gap-2">
        {'share' in navigator && (
          <Button className="text-xs flex-1" onClick={share}>
            MORE WAYS…
          </Button>
        )}
        <Button className="text-xs flex-1" onClick={copy}>
          {copyLabel}
        </Button>
      </div>
      <p className="text-sm text-center">Or let a friend scan this:</p>
      <QrCode text={url} />
      <p className="text-xs text-center break-all select-text">{url}</p>
    </>
  );
}
