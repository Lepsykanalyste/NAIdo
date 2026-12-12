// Préférence système « réduire les animations » (prefers-reduced-motion).
import { useEffect, useState } from 'react';

const REQUETE = '(prefers-reduced-motion: reduce)';

export function mouvementReduitSysteme() {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(REQUETE).matches;
}

export function useMouvementReduit() {
  const [reduit, setReduit] = useState(mouvementReduitSysteme);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const media = window.matchMedia(REQUETE);
    const changer = () => setReduit(media.matches);
    media.addEventListener('change', changer);
    return () => media.removeEventListener('change', changer);
  }, []);
  return reduit;
}
