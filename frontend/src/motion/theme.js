// Thème (clair, sombre, système) et bascule animée en cercle (View Transition API).
import { flushSync } from 'react-dom';

export const THEMES = ['clair', 'sombre', 'systeme'];
export const THEME_PAR_DEFAUT = 'clair';

// Thème réellement affiché : 'systeme' suit la préférence du système
export function themeResolu(theme) {
  const choisi = THEMES.includes(theme) ? theme : THEME_PAR_DEFAUT;
  if (choisi !== 'systeme') return choisi;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'sombre' : 'clair';
}

// Pose l'attribut data-theme sur <html>
export function appliquerTheme(theme) {
  const resolu = themeResolu(theme);
  document.documentElement.setAttribute('data-theme', resolu);
  return resolu;
}

// Bascule animée : un cercle part de l'endroit cliqué et couvre l'écran.
// Sans View Transition API, ou si le système réduit les animations : bascule immédiate.
export function changerThemeAnime(theme, origine, mettreAJour) {
  const reduit = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduit || !origine) {
    appliquerTheme(theme);
    mettreAJour(theme);
    return;
  }
  const { x, y } = origine;
  const rayon = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const transition = document.startViewTransition(() => {
    // flushSync : le DOM est à jour avant que le navigateur photographie le nouvel état
    flushSync(() => {
      appliquerTheme(theme);
      mettreAJour(theme);
    });
  });
  transition.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rayon}px at ${x}px ${y}px)`] },
      { duration: 600, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' },
    );
  }).catch(() => {});
}
