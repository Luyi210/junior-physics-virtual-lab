import { useEffect, useState } from 'react';

// A coarse pointer still needs touch-safe navigation in phone landscape/tablet
// widths. The width branch also makes a compact desktop preview usable.
export const MOBILE_SCENE_QUERY = '(pointer: coarse), (max-width: 760px)';

function matchesMobileScene(query: string) {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(query).matches : false;
}

export function useMobileSceneMode(query = MOBILE_SCENE_QUERY) {
  const [mobile, setMobile] = useState(() => matchesMobileScene(query));
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(query);
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return mobile;
}
