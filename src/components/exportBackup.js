import { buildBackup, markBackedUp } from '../data/index.js';

const FREE_LINK_AFTER_MS = 10000; // long enough for the browser to have started the download
const ISO_DATE_CHARS = 'YYYY-MM-DD'.length;

/**
 * Saves a file the way a tapped download link would.
 *
 * @param {File} file
 */
function download(file) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), FREE_LINK_AFTER_MS);
}

/**
 * Hands the user a backup file: the share sheet on phones, a download elsewhere.
 *
 * @returns {Promise<string>} a short message to show
 */
export async function exportBackup() {
  const date = new Date().toISOString().slice(0, ISO_DATE_CHARS);
  /** @type {string} */
  let text;
  try {
    text = await buildBackup();
  } catch {
    return 'BACKUP FAILED · YOUR SAVED DATA COULD NOT BE READ';
  }
  const file = new File([text], `aether-vox-${date}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (error.name === 'AbortError') return 'BACKUP CANCELLED';
      download(file); // sharing refused: fall back to a plain download
    }
  } else download(file);
  markBackedUp();
  return 'BACKUP SAVED';
}
