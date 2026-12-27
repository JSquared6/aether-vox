const REEL = { leftX: 52, rightX: 148, y: 50, emptyRadius: 29, tapeThickness: 11 };
const SPOKE_ANGLES = [0, 120, 240];

/**
 * One reel, with as much tape on it as `fill` says.
 *
 * @param {object} props
 * @param {number} props.x
 * @param {number} props.fill 0 (empty) to 1
 * @param {string} props.motion
 */
function Reel({ x, fill, motion }) {
  return (
    <>
      <circle
        cx={x}
        cy={REEL.y}
        r={REEL.emptyRadius + fill * REEL.tapeThickness}
        fill="#1a1410"
        stroke="#3a2e22"
      />
      <g className={`reel ${motion}`}>
        <circle cx={x} cy={REEL.y} r="22" fill="none" stroke="#b08a32" strokeWidth="3" />
        {SPOKE_ANGLES.map((angle) => (
          <path
            key={angle}
            d={`M${x} ${REEL.y}v-20`}
            stroke="#d9b45a"
            strokeWidth="6"
            strokeLinecap="round"
            transform={`rotate(${angle} ${x} ${REEL.y})`}
          />
        ))}
        <circle cx={x} cy={REEL.y} r="6" fill="#d9b45a" stroke="#3d2c0a" strokeWidth="2" />
      </g>
    </>
  );
}

/**
 * Two tape reels.
 *
 * @param {object} props
 * @param {string} props.motion '' (still) or CSS classes: 'run', plus 'rev' or 'slow'
 * @param {number} props.progress 0 to 1
 */
export default function Reels({ motion, progress }) {
  return (
    <svg
      viewBox="0 0 200 100"
      className="reels"
      role="img"
      aria-label={motion ? 'Tape reels turning' : 'Tape reels'}
    >
      <rect x="2" y="6" width="196" height="88" rx="8" fill="#0f0b08" stroke="#4a3a28" />
      <Reel x={REEL.leftX} fill={1 - progress} motion={motion} />
      <Reel x={REEL.rightX} fill={progress} motion={motion} />
      <path d="M52 78Q100 98 148 78" stroke="#5a3a1c" strokeWidth="3" fill="none" />
      <rect x="88" y="62" width="24" height="12" rx="2" fill="#b08a32" />
    </svg>
  );
}
