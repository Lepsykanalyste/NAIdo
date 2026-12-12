// Transitions réutilisables (ressorts et tweens), choisies selon le niveau.
import { DUREES, COURBE, EFFETS } from './config.js';

export const ressort = { type: 'spring', stiffness: 380, damping: 30 };

export const tween = { duration: DUREES.normal, ease: COURBE };

// Durée de base selon le niveau : rien pour « Désactivé », sinon le tween standard
export function transitionPour(niveau) {
  return EFFETS[niveau]?.transitions ? tween : { duration: 0 };
}
