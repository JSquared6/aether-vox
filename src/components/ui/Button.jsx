const LOOKS = { plain: 'keycap', primary: 'keycap sel', danger: 'keycap rec active', brass: 'brass stamped' };

/** The standard push button: at least 48 x 48 px. `look` is plain, primary, danger or brass. */
export default function Button({ look = 'plain', className = '', ...props }) {
  return <button type="button" className={`pbtn ${LOOKS[look]} ${className}`} {...props} />;
}
