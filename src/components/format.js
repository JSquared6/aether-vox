/** Text formatting shared by several screens. */
const MS_PER_MINUTE = 60 * 1000;
const BYTES_PER_MB = 1024 * 1024;
const DATE_INPUT_CHARS = 'YYYY-MM-DDTHH:MM'.length;

/**
 * "Dec 27, 2026, 5:12 PM", in the way the phone's language writes it.
 *
 * @param {number} ts
 * @returns {string}
 */
export const formatDate = (ts) =>
  new Date(ts).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

/**
 * Local time in the form a datetime-local input needs. toISOString() alone would give UTC.
 *
 * @param {Date} date
 * @returns {string}
 */
export const forDateInput = (date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * MS_PER_MINUTE)
    .toISOString()
    .slice(0, DATE_INPUT_CHARS);

/**
 * "1 case", "2 cases".
 *
 * @param {number} number
 * @param {string} noun
 * @returns {string}
 */
export const count = (number, noun) => `${number} ${noun}${number === 1 ? '' : 's'}`;

/**
 * "1.4 MB", or "?" where the browser does not say.
 *
 * @param {number | undefined} bytes
 * @returns {string}
 */
export const formatMegabytes = (bytes) =>
  bytes !== undefined && Number.isFinite(bytes) ? `${(bytes / BYTES_PER_MB).toFixed(1)} MB` : '?';
