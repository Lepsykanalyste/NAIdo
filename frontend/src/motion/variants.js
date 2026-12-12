// Variants centralisés (Framer Motion). Ne déplacer que transform et opacity : c'est ce qui reste fluide sur les anciens postes.
import { DUREES, COURBE, DEPLACEMENT, DELAI_CASCADE } from './config.js';

export const pageVariants = {
  initial: { opacity: 0, y: DEPLACEMENT.petit },
  animate: { opacity: 1, y: 0, transition: { duration: DUREES.normal, ease: COURBE } },
  exit: { opacity: 0, transition: { duration: DUREES.rapide } },
};

// Carte : apparition avec décalage ; le délai dépend de l'index et du niveau
export const carteVariants = (index = 0, niveau = 'standard') => ({
  initial: { opacity: 0, y: DEPLACEMENT.moyen },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: DUREES.normal, ease: COURBE, delay: index * (DELAI_CASCADE[niveau] ?? 0) },
  },
});

export const modalVariants = {
  initial: { opacity: 0, scale: 0.96, y: DEPLACEMENT.petit },
  animate: { opacity: 1, scale: 1, y: 0, transition: { duration: DUREES.normal, ease: COURBE } },
  exit: { opacity: 0, scale: 0.98, transition: { duration: DUREES.rapide } },
};

export const fondVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: DUREES.rapide } },
  exit: { opacity: 0, transition: { duration: DUREES.rapide } },
};

export const notificationVariants = {
  initial: { opacity: 0, y: -DEPLACEMENT.moyen },
  animate: { opacity: 1, y: 0, transition: { duration: DUREES.normal, ease: COURBE } },
  exit: { opacity: 0, y: -DEPLACEMENT.petit, transition: { duration: DUREES.rapide } },
};
