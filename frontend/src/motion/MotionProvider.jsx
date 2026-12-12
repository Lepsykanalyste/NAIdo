// Fournisseur central : niveau d'animation, options, thème et préférence « réduire les animations ».
// Les réglages sont lus dans localStorage (clé naido_apparence) ; sans réglage : niveau Standard.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { MotionConfig } from 'framer-motion';
import { CLE_STOCKAGE, NIVEAUX, NIVEAU_PAR_DEFAUT, EFFETS, OPTIONS_PAR_DEFAUT } from './config.js';
import { THEME_PAR_DEFAUT, THEMES, appliquerTheme, changerThemeAnime } from './theme.js';
import { useMouvementReduit } from './accessibility.js';
import { useAuth } from '../hooks/useAuth.jsx';

const MotionContext = createContext(null);

// Une clé de stockage par utilisateur : deux personnes sur le même poste ne partagent pas leur niveau
function cleStockage(user) {
  return `${CLE_STOCKAGE}:${user?.id ?? user?.login ?? 'anonyme'}`;
}

function lireReglages(cle) {
  try {
    const brut = JSON.parse(localStorage.getItem(cle) || '{}');
    const options = { ...OPTIONS_PAR_DEFAUT };
    Object.keys(OPTIONS_PAR_DEFAUT).forEach((k) => { if (typeof brut.options?.[k] === 'boolean') options[k] = brut.options[k]; });
    return {
      niveau: NIVEAUX.includes(brut.niveau) ? brut.niveau : NIVEAU_PAR_DEFAUT,
      theme: THEMES.includes(brut.theme) ? brut.theme : THEME_PAR_DEFAUT,
      options,
    };
  } catch {
    return { niveau: NIVEAU_PAR_DEFAUT, theme: THEME_PAR_DEFAUT, options: { ...OPTIONS_PAR_DEFAUT } };
  }
}

export function MotionProvider({ children }) {
  const { user } = useAuth();
  const cle = cleStockage(user);
  const [cleCourante, setCleCourante] = useState(cle);
  const [reglages, setReglages] = useState(() => lireReglages(cle));
  // Changement d'utilisateur (connexion / déconnexion) : on relit ses propres réglages
  if (cleCourante !== cle) {
    setCleCourante(cle);
    setReglages(lireReglages(cle));
  }
  const reduit = useMouvementReduit();

  // Réglages de l'entreprise (administrateur) et réglages personnels synchronisés depuis le serveur
  const [admin, setAdmin] = useState(null);
  const serveurPret = useRef(false);   // true quand le chargement serveur est terminé : seule alors on écrit
  const venantServeur = useRef(false); // évite de renvoyer au serveur ce qu'on vient de lire

  useEffect(() => {
    serveurPret.current = false;
    if (!user) return undefined;
    let actif = true;
    axios.get('/api/preferences/apparence/admin').then((r) => { if (actif) setAdmin(r.data); }).catch(() => {});
    axios.get('/api/preferences/apparence')
      .then((r) => {
        const d = r.data || {};
        if (actif && Object.keys(d).length > 0) {
          venantServeur.current = true;
          setReglages((prev) => ({ ...prev, ...d, options: { ...prev.options, ...(d.options || {}) } }));
        }
      })
      .catch(() => {})
      .finally(() => { if (actif) serveurPret.current = true; });
    return () => { actif = false; };
  }, [cle, user]);

  // Le niveau de l'entreprise prime : désactivation globale, personnalisation interdite, plafond
  const niveauAdmin = (() => {
    if (!admin) return reglages.niveau;
    if (admin.desactivation_globale) return 'desactive';
    let n = admin.personnalisation_autorisee ? reglages.niveau : admin.niveau_defaut;
    const max = NIVEAUX.indexOf(admin.niveau_max);
    if (max >= 0 && NIVEAUX.indexOf(n) > max) n = admin.niveau_max;
    return NIVEAUX.includes(n) ? n : reglages.niveau;
  })();
  const personnalisationBloquee = !!admin && admin.personnalisation_autorisee === false;

  // Si le système demande moins d'animations, on passe au niveau « léger » sans écraser le choix
  const niveauEffectif = reduit && niveauAdmin !== 'desactive' ? 'leger' : niveauAdmin;
  // Les options désactivées par l'utilisateur coupent l'effet correspondant, même au niveau Immersif
  const effets = useMemo(() => {
    const base = EFFETS[niveauEffectif];
    const o = reglages.options;
    return {
      ...base,
      verre: base.verre && o.verre,
      compteurs: base.compteurs && o.compteurs,
      transitions: base.transitions && o.transitions,
      graphiques: base.graphiques && o.graphiques,
      survol: base.survol && o.microInteractions,
    };
  }, [niveauEffectif, reglages.options]);

  // Thème appliqué dès le chargement, et enregistré
  useEffect(() => {
    appliquerTheme(reglages.theme);
    localStorage.setItem(cle, JSON.stringify(reglages));
    if (!user || !serveurPret.current) return;
    if (venantServeur.current) { venantServeur.current = false; return; }
    axios.put('/api/preferences/apparence', reglages).catch(() => {});
  }, [reglages, cle, user]);

  const sauverAdmin = useCallback(async (nouveau) => {
    const { data } = await axios.put('/api/preferences/apparence/admin', nouveau);
    setAdmin(data);
    return data;
  }, []);

  // Niveau effectif et options lus par les animations CSS (motion/styles/motion.css)
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-motion', niveauEffectif);
    html.setAttribute('data-verre', effets.verre ? 'on' : 'off');
    html.setAttribute('data-survol', effets.survol ? 'on' : 'off');
  }, [niveauEffectif, effets.verre, effets.survol]);

  const changerNiveau = useCallback((niveau) => {
    if (NIVEAUX.includes(niveau)) setReglages((r) => ({ ...r, niveau }));
  }, []);

  const changerOption = useCallback((cle, valeur) => {
    setReglages((r) => ({ ...r, options: { ...r.options, [cle]: !!valeur } }));
  }, []);

  // origine = position du clic (cercle animé), réservée au niveau Immersif ; sinon bascule immédiate
  const changerTheme = useCallback((theme, origine) => {
    if (!THEMES.includes(theme)) return;
    changerThemeAnime(theme, effets.themeCirculaire ? origine : null, (t) => setReglages((r) => ({ ...r, theme: t })));
  }, [effets.themeCirculaire]);

  const valeur = useMemo(
    () => ({
      niveau: reglages.niveau, niveauEffectif, theme: reglages.theme, options: reglages.options,
      reduit, effets, changerNiveau, changerOption, changerTheme,
      admin, sauverAdmin, personnalisationBloquee,
    }),
    [reglages, niveauEffectif, reduit, effets, changerNiveau, changerOption, changerTheme, admin, sauverAdmin, personnalisationBloquee],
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
