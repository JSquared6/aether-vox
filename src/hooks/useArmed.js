import { useEffect, useState } from 'react';

const ARMED_MS = 3000;

/** For "tap again to delete" buttons. Returns [armed, onTap]: the second tap within 3 s runs `action`. */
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
