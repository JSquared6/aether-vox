import { useEffect, useState } from 'react';

const ARMED_MS = 3000;

/**
 * For "tap again to delete" buttons: only a second tap within 3 seconds runs the action.
 *
 * @param {() => void} action
 * @returns {[armed: boolean, onTap: () => void]} `armed` is true between the two taps
 */
export function useArmed(action) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return undefined;
    const timer = setTimeout(setArmed, ARMED_MS, false);
    return () => clearTimeout(timer);
  }, [armed]);
  const onTap = () => {
    setArmed(!armed);
    if (armed) action();
  };
  return [armed, onTap];
}
