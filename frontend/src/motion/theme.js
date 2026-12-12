// Thème (clair, sombre, système). Phase 1 : seulement la structure, aucune bascule visible encore.
export const THEMES = ['clair', 'sombre', 'systeme'];
export const THEME_PAR_DEFAUT = 'clair';

// Pose l'attribut data-theme sur <html> ; 'systeme' suit la préférence du système.
export function appliquerTheme(theme) {
  const choisi = THEMES.includes(theme) ? theme : THEME_PAR_DEFAUT;
  const resolu = choisi === 'systeme'
    ? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'sombre' : 'clair')
    : choisi;
  document.documentElement.setAttribute('data-theme', resolu);
  return resolu;
}
