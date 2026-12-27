/**
 * A ghost that fades in and drifts over the glass. It never flashes.
 *
 * @param {{ near?: boolean }} props `near` makes it larger
 */
export default function Apparition({ near = false }) {
  return (
    <div className="apparition" aria-hidden="true">
      <svg viewBox="0 0 200 120" className={near ? 'ghost near' : 'ghost'}>
        <path
          d="M100 14c-19 0-30 15-30 36 0 22-8 38-16 58 9-6 15-6 21 2 6-8 13-8 19 0 5-8 12-8 18 0 6-8 12-8 21-2-8-20-3-36-3-58 0-21-11-36-30-36z"
          fill="currentColor"
        />
        <ellipse cx="89" cy="46" rx="6" ry="9" fill="#120d06" />
        <ellipse cx="111" cy="46" rx="6" ry="9" fill="#120d06" />
        <ellipse cx="100" cy="70" rx="6" ry="11" fill="#120d06" />
      </svg>
    </div>
  );
}
