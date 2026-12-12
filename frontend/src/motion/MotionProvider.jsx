// Fournisseur central : niveau d'animation, thème et préférence « réduire les animations ».
// Le niveau est lu dans localStorage (clé naido_apparence) ; sans réglage, c'est « léger ».
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { CLE_STOCKAGE, NIVEAUX, NIVEAU_PAR_DEFAUT, EFFETS } from './config.js';
import { THEME_PAR_DEFAUT, THEMES, appliquerTheme, changerThemeAnime } from './theme.js';
import { useMouvementReduit } from './accessibility.js';

const MotionContext = createContext(null);

function lireReglages() {
  try {
    const brut = JSON.parse(localStorage.getItem(CLE_STOCKAGE) || '{}');
    return {
      niveau: NIVEAUX.includes(brut.niveau) ? brut.niveau : NIVEAU_PAR_DEFAUT,
      theme: THEMES.includes(brut.theme) ? brut.theme : THEME_PAR_DEFAUT,
    };
  } catch {
    return { niveau: NIVEAU_PAR_DEFAUT, theme: THEME_PAR_DEFAUT };
  }
}

export function MotionProvider({ children }) {
  const [reglages, setReglages] = useState(lireReglages);
  const reduit = useMouvementReduit();

  // Si le système demande moins d'animations, on passe au niveau « léger » sans écraser le choix
  const niveauEffectif = reduit && reglages.niveau !== 'desactive' ? 'leger' : reglages.niveau;
  const effets = EFFETS[niveauEffectif];

  // Thème appliqué dès le chargement, et enregistré
  useEffect(() => {
    appliquerTheme(reglages.theme);
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify(reglages));
  }, [reglages]);

  // Le niveau effectif est lu par les animations CSS (motion/styles/motion.css)
  useEffect(() => {
    document.documentElement.setAttribute('data-motion', niveauEffectif);
  }, [niveauEffectif]);

  const changerNiveau = useCallback((niveau) => {
    if (NIVEAUX.includes(niveau)) setReglages((r) => ({ ...r, niveau }));
  }, []);

  // origine = position du clic (cercle animé) ; sans elle, bascule simple
  const changerTheme = useCallback((theme, origine) => {
    if (!THEMES.includes(theme)) return;
    changerThemeAnime(theme, origine, (t) => setReglages((r) => ({ ...r, theme: t })));
  }, []);

  const valeur = useMemo(
    () => ({ niveau: reglages.niveau, niveauEffectif, theme: reglages.theme, reduit, effets, changerNiveau, changerTheme }),
    [reglages, niveauEffectif, reduit, effets, changerNiveau, changerTheme],
  );

  return (
    <MotionContext.Provider value={valeur}>
      <MotionConfig reducedMotion={niveauEffectif === 'desactive' ? 'always' : 'user'}>{children}</MotionConfig>
    </MotionContext.Provider>
  );
}

export function useMotion() {
  const ctx = useContext(MotionContext);
  if (!ctx) throw new Error('useMotion doit être utilisé dans MotionProvider');
  return ctx;
}
