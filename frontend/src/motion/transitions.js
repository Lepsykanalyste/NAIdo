// Transitions réutilisables (ressorts et tweens), choisies selon le niveau.
import { flushSync } from 'react-dom';
import { DUREES, COURBE, EFFETS } from './config.js';

export const ressort = { type: 'spring', stiffness: 380, damping: 30 };

export const tween = { duration: DUREES.normal, ease: COURBE };

// Durée de base selon le niveau : rien pour « Désactivé », sinon le tween standard
export function transitionPour(niveau) {
  return EFFETS[niveau]?.transitions ? tween : { duration: 0 };
}

// Changement de module en View Transition (fondu natif du navigateur).
// Sans API, sans transitions activées, ou si le système réduit les animations : changement direct.
export function changerVueAnime(mettreAJour, active = true) {
  const reduit = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!active || reduit || !document.startViewTransition) { mettreAJour(); return; }
  document.startViewTransition(() => flushSync(() => mettreAJour()));
}
