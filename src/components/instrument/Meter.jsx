import { useEffect, useRef } from 'react';
import { GAUGE_MAX_MG, RED_ZONE_MG, subscribe } from '../../instrument/emf.js';
import SpiritWord from './SpiritWord.jsx';

/** The dial's geometry, in SVG units and degrees from straight up. */
const DIAL = {
  x: 160,
  y: 188,
  sweepDeg: 52,
  scale: 132,
  redBand: 126,
  numbers: 96,
  needleTip: 138,
  needleTail: 14,
};
const TICK = {
  major: { inner: 112, width: 3 },
  whole: { inner: 118, width: 1.8 },
  half: { inner: 123, width: 1 },
};
const MAJOR_EVERY_MG = 5;
const INK = '#2a1604';
const RED_INK = '#7a0f08';
const READOUT_EVERY_MS = 90; // faster than this the digits are unreadable
const READOUT_DIGITS = 4; // "03.2"

/**
 * Which way the needle points for a reading.
 *
 * @param {number} mg
 * @returns {number} degrees from straight up
 */
const angleOf = (mg) => (mg / GAUGE_MAX_MG) * 2 * DIAL.sweepDeg - DIAL.sweepDeg;
/**
 * The colour of the scale at a reading: red in the red zone.
 *
 * @param {number} mg
 * @returns {string}
 */
const inkFor = (mg) => (mg >= RED_ZONE_MG ? RED_INK : INK);

/**
 * The point at `radius` along the direction the needle takes for `mg`.
 *
 * @param {number} mg
 * @param {number} radius
 * @returns {{ x: number, y: number }}
 */
function pointAt(mg, radius) {
  const radians = (angleOf(mg) * Math.PI) / 180;
  return { x: DIAL.x + radius * Math.sin(radians), y: DIAL.y - radius * Math.cos(radians) };
}

/**
 * An SVG path along the dial, from one reading to another.
 *
 * @param {number} fromMg
 * @param {number} toMg
 * @param {number} radius
 * @returns {string}
 */
function arc(fromMg, toMg, radius) {
  const start = pointAt(fromMg, radius);
  const end = pointAt(toMg, radius);
  return `M${start.x} ${start.y} A${radius} ${radius} 0 0 1 ${end.x} ${end.y}`;
}

/**
 * How long and thick a tick on the scale is.
 *
 * @param {number} mg
 * @returns {{ inner: number, width: number }}
 */
function tickStyle(mg) {
  if (mg % MAJOR_EVERY_MG === 0) return TICK.major;
  return Number.isInteger(mg) ? TICK.whole : TICK.half;
}

const TICKS = Array.from({ length: GAUGE_MAX_MG * 2 + 1 }, (_, i) => i / 2);
const NUMBERS = TICKS.filter((mg) => mg % MAJOR_EVERY_MG === 0);

/** The printed part of the dial. */
function Scale() {
  return (
    <>
      <path d={arc(0, GAUGE_MAX_MG, DIAL.scale)} fill="none" stroke={INK} strokeWidth="2.5" />
      <path d={arc(RED_ZONE_MG, GAUGE_MAX_MG, DIAL.redBand)} fill="none" stroke="#a81d12" strokeWidth="9" />
      {TICKS.map((mg) => {
        const { inner, width } = tickStyle(mg);
        const from = pointAt(mg, inner);
        const to = pointAt(mg, DIAL.scale);
        return (
          <line
            key={mg}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke={inkFor(mg)}
            strokeWidth={width}
          />
        );
      })}
      {NUMBERS.map((mg) => (
        <text key={mg} {...pointAt(mg, DIAL.numbers)} className="dial-number" fill={inkFor(mg)}>
          {mg}
        </text>
      ))}
      <text x={DIAL.x} y="132" className="dial-title" fill={INK}>
        MILLIGAUSS
      </text>
    </>
  );
}

/**
 * The backlit analog meter with its digital readout. It updates the page directly, 60 times a second.
 *
 * @param {object} props
 * @param {boolean} props.live lit up and working
 * @param {boolean} props.haunted glows red
 * @param {string | null} props.word see SpiritWord
 */
export default function Meter({ live, haunted, word }) {
  const needle = useRef(/** @type {any} */ (null));
  const field = useRef(/** @type {any} */ (null));
  const peak = useRef(/** @type {any} */ (null));
  const temperature = useRef(/** @type {any} */ (null));
  const source = useRef(/** @type {any} */ (null));

  useEffect(() => {
    let lastReadout = 0;
    return subscribe((reading) => {
      needle.current.setAttribute('transform', `rotate(${angleOf(reading.fieldMg)} ${DIAL.x} ${DIAL.y})`);
      const now = performance.now();
      if (now - lastReadout < READOUT_EVERY_MS) return;
      lastReadout = now;
      field.current.textContent = reading.fieldMg.toFixed(1).padStart(READOUT_DIGITS, '0');
      peak.current.textContent = reading.peakMg.toFixed(1);
      temperature.current.textContent = reading.temperatureF.toFixed(1);
      source.current.textContent = reading.source;
    });
  }, []);

  return (
    <div className="meter" data-help="meter">
      <div className="bezel brass">
        <div className={`gauge-face glass ${live ? '' : 'off'} ${haunted ? 'haunted' : ''}`}>
          <svg
            viewBox="0 36 320 168"
            className="block w-full h-full"
            role="img"
            aria-label="Analog EMF meter in milligauss"
          >
            <Scale />
            <g ref={needle} transform={`rotate(${-DIAL.sweepDeg} ${DIAL.x} ${DIAL.y})`}>
              <line
                x1={DIAL.x + 2}
                y1={DIAL.y}
                x2={DIAL.x + 2}
                y2={DIAL.y - DIAL.needleTip}
                stroke="#000"
                strokeOpacity=".3"
                strokeWidth="3"
              />
              <line
                x1={DIAL.x}
                y1={DIAL.y + DIAL.needleTail}
                x2={DIAL.x}
                y2={DIAL.y - DIAL.needleTip}
                stroke="#b3200f"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </g>
            <circle cx={DIAL.x} cy={DIAL.y} r="13" fill="#2a1d08" stroke="#d9b45a" strokeWidth="3" />
          </svg>
          <SpiritWord text={word} />
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className={`readout ${live ? 'on' : ''}`}>
          <span ref={field} className="text-2xl font-bold">
            00.0
          </span>{' '}
          mG
        </div>
        <div className="flex flex-col items-end gap-0.5">
          <span className="paper-label">
            PEAK <span ref={peak}>0.0</span> <span className="normal-case">mG</span>
          </span>
          <span className="paper-label">
            COLD SPOT <span ref={temperature}>68.0</span>°F
          </span>
        </div>
        <span ref={source} className="dymo">
          SIM
        </span>
      </div>
    </div>
  );
}
