import { STAGE } from '../../instrument/director.js';

/**
 * Stage 3's red edges and flashes, over everything. The timing comes from instrument/director.js.
 *
 * @param {{ haunt: import('../../instrument/director.js').HauntState }} props
 */
export default function HauntEffects({ haunt }) {
  return (
    <>
      {haunt.stage === STAGE.manifestation && <div className="red-vignette" />}
      <div className={`flash-overlay ${haunt.flash ? 'on' : ''}`} />
    </>
  );
}
