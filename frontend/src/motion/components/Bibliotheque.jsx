// Bibliothèque complémentaire : onglets, infobulle, liste déroulante, lignes de tableau, statut, icône,
// recherche, notification, état vide, squelette. Chaque composant se dégrade en rendu simple si l'effet est coupé.
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMotion } from '../MotionProvider.jsx';
import { notificationVariants } from '../variants.js';
import { ressort } from '../transitions.js';
import { COURBE, DUREES, DEPLACEMENT } from '../config.js';

export { BarreAnimee as AnimatedProgress, JaugeAnimee as AnimatedGauge, AnimatedCounter } from './Donnees.jsx';

// Onglets : le soulignement glisse jusqu'à l'onglet actif
export function AnimatedTabs({ onglets, actif, onChange }) {
  const { effets } = useMotion();
  return (
    <div role="tablist" style={{ display: 'flex', gap: 4, borderBottom: '1px solid #e5e7eb' }}>
      {onglets.map((o) => (
        <button key={o.id} role="tab" aria-selected={actif === o.id} onClick={() => onChange(o.id)}
          style={{ position: 'relative', padding: '8px 14px', border: 'none', background: 'none', cursor: 'pointer', fontWeight: actif === o.id ? 700 : 500, color: actif === o.id ? '#111827' : '#6b7280' }}>
          {o.label}
          {actif === o.id && (effets.survol
            ? <motion.span layoutId="soulignement-onglet" transition={ressort} style={{ position: 'absolute', left: 0, right: 0, bottom: -1, height: 2, background: '#1d4ed8' }} />
            : <span style={{ position: 'absolute', left: 0, right: 0, bottom: -1, height: 2, background: '#1d4ed8' }} />)}
        </button>
      ))}
    </div>
  );
}

// Infobulle : apparaît au survol ou au focus clavier
export function AnimatedTooltip({ texte, children }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <span style={{ position: 'relative', display: 'inline-flex' }} onMouseEnter={() => setOuvert(true)} onMouseLeave={() => setOuvert(false)}
      onFocus={() => setOuvert(true)} onBlur={() => setOuvert(false)}>
      {children}
      <AnimatePresence>
        {ouvert && (
          <motion.span role="tooltip" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: DUREES.rapide }}
            style={{ position: 'absolute', bottom: '120%', left: '50%', transform: 'translateX(-50%)', background: '#111827', color: '#fff', fontSize: 11, padding: '4px 8px', borderRadius: 6, whiteSpace: 'nowrap', pointerEvents: 'none', zIndex: 50 }}>
            {texte}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

// Liste déroulante : panneau qui s'ouvre en glissant
export function AnimatedDropdown({ libelle, children }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button onClick={() => setOuvert((o) => !o)} aria-expanded={ouvert}
        style={{ padding: '6px 12px', border: '1px solid #d1d5db', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: 13 }}>
        {libelle} {ouvert ? '▴' : '▾'}
      </button>
      <AnimatePresence>
        {ouvert && (
          <motion.div initial={{ opacity: 0, y: -DEPLACEMENT.petit }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -DEPLACEMENT.petit }}
            transition={{ duration: DUREES.normal, ease: COURBE }}
            style={{ position: 'absolute', top: '110%', left: 0, minWidth: 180, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, boxShadow: '0 8px 20px rgba(0,0,0,0.12)', padding: 6, zIndex: 40 }}
            onClick={() => setOuvert(false)}>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Ligne de tableau : apparition en cascade pour les 15 premières lignes seulement
export function AnimatedRow({ index = 0, children, ...props }) {
  const { effets } = useMotion();
  if (!effets.cartes || index >= 15) return <tr {...props}>{children}</tr>;
  return (
    <motion.tr initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUREES.normal, delay: index * 0.03, ease: COURBE }} {...props}>
      {children}
    </motion.tr>
  );
}

// Tableau : enveloppe qui sert de repère pour le style CSS des lignes
export function AnimatedTable({ children, style }) {
  return <div className="naido-tableau" style={style}>{children}</div>;
}

// Statut : pulsation légère à chaque changement de valeur
export function AnimatedStatus({ valeur, couleur = '#111827', children }) {
  const { effets } = useMotion();
  if (!effets.survol) return <span style={{ color: couleur, fontWeight: 600 }}>{children}</span>;
  return (
    <motion.span key={String(valeur)} initial={{ scale: 0.92, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} transition={ressort}
      style={{ color: couleur, fontWeight: 600, display: 'inline-block' }}>
      {children}
    </motion.span>
  );
}

// Icône : rotation douce au survol
export function AnimatedIcon({ children }) {
  const { effets } = useMotion();
  if (!effets.survol) return <span>{children}</span>;
  return <motion.span whileHover={{ rotate: 12, scale: 1.08 }} transition={ressort} style={{ display: 'inline-flex' }}>{children}</motion.span>;
}

// Recherche : le champ s'élargit au focus
export function AnimatedSearch(props) {
  const { effets } = useMotion();
  const [focus, setFocus] = useState(false);
  return (
    <motion.input {...props} onFocus={(e) => { setFocus(true); props.onFocus?.(e); }} onBlur={(e) => { setFocus(false); props.onBlur?.(e); }}
      animate={{ width: focus && effets.survol ? 260 : 200 }} transition={{ duration: DUREES.normal, ease: COURBE }}
      style={{ padding: '7px 10px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 13, ...props.style }} />
  );
}

// Notification : glissement et fondu à l'entrée et à la sortie
export function AnimatedNotification({ ouvert, children }) {
  const { effets } = useMotion();
  if (!effets.transitions) return ouvert ? <div>{children}</div> : null;
  return (
    <AnimatePresence>
      {ouvert && <motion.div variants={notificationVariants} initial="initial" animate="animate" exit="exit">{children}</motion.div>}
    </AnimatePresence>
  );
}

// État vide : message et icône qui apparaissent en fondu
export function AnimatedEmptyState({ icone = '📭', titre, texte }) {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUREES.normal, ease: COURBE }}
      style={{ textAlign: 'center', padding: '32px 16px', color: '#6b7280' }}>
      <div style={{ fontSize: 32, marginBottom: 8 }}>{icone}</div>
      <div style={{ fontWeight: 700, color: '#374151' }}>{titre}</div>
      {texte && <div style={{ fontSize: 12, marginTop: 4 }}>{texte}</div>}
    </motion.div>
  );
}

// Squelette : bloc de chargement avec reflet
export function AnimatedSkeleton({ hauteur = 16, largeur = '100%', style }) {
  return <div className="naido-squelette" style={{ height: hauteur, width: largeur, borderRadius: 6, ...style }} aria-hidden="true" />;
}

// Barre latérale : enveloppe qui garde la largeur animée
export function AnimatedSidebar({ ouverte, children, style }) {
  const { effets } = useMotion();
  if (!effets.pages) return <aside style={style}>{children}</aside>;
  return <motion.aside animate={{ width: ouverte ? 240 : 64 }} transition={{ duration: DUREES.normal, ease: COURBE }} style={style}>{children}</motion.aside>;
}
