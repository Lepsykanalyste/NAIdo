// Affichages animés de données réelles : compteur, barre de progression, jauge circulaire.
// Règle : la valeur finale est toujours la valeur réelle. L'animation part de l'ancienne valeur réelle
// vers la nouvelle, sans jamais afficher de chiffre inventé ; l'accessibilité lit la valeur finale.
import React, { useEffect, useRef, useState } from 'react';
import { useMotion } from '../MotionProvider.jsx';

function formater(v, decimales) {
  return Number(v).toLocaleString('fr-FR', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
}

// Compteur : passe de la valeur précédente à la nouvelle en 600 ms (niveaux Standard et Immersif)
export function AnimatedCounter({ valeur, decimales = 0, suffixe = '', style }) {
  const { effets } = useMotion();
  const nombre = Number(valeur);
  const valide = Number.isFinite(nombre);
  const [affiche, setAffiche] = useState(valide ? nombre : 0);
  const precedent = useRef(valide ? nombre : 0);

  useEffect(() => {
    if (!valide) return undefined;
    if (!effets.compteurs) { setAffiche(nombre); precedent.current = nombre; return undefined; }
    const depart = precedent.current;
    const debut = performance.now();
    let frame;
    const pas = (t) => {
      const p = Math.min(1, (t - debut) / 600);
      const ease = 1 - Math.pow(1 - p, 3);
      setAffiche(depart + (nombre - depart) * ease);
      if (p < 1) frame = requestAnimationFrame(pas);
      else precedent.current = nombre;
    };
    frame = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(frame);
  }, [nombre, valide, effets.compteurs]);

  if (!valide) return <span style={style}>{valeur}</span>;
  return <span style={style} aria-label={`${formater(nombre, decimales)}${suffixe}`}>{formater(affiche, decimales)}{suffixe}</span>;
}

// Barre de progression : se remplit depuis la gauche (transform, donc fluide)
export function BarreAnimee({ pourcent, couleur = '#15803d', hauteur = 6 }) {
  const { effets } = useMotion();
  const p = Math.max(0, Math.min(100, Number(pourcent) || 0));
  return (
    <div style={{ height: hauteur, background: '#e5e7eb', borderRadius: hauteur, overflow: 'hidden', marginTop: 6 }} role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
      <div style={{
        height: '100%', width: '100%', background: couleur, borderRadius: hauteur,
        transform: `scaleX(${p / 100})`, transformOrigin: 'left',
        transition: effets.compteurs ? 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
      }} />
    </div>
  );
}

// Jauge circulaire : l'arc se dessine jusqu'à la valeur réelle
export function JaugeAnimee({ pourcent, couleur = '#15803d', taille = 72 }) {
  const { effets } = useMotion();
  const p = Math.max(0, Math.min(100, Number(pourcent) || 0));
  const rayon = (taille - 10) / 2;
  const perimetre = 2 * Math.PI * rayon;
  return (
    <svg width={taille} height={taille} viewBox={`0 0 ${taille} ${taille}`} role="img" aria-label={`${Math.round(p)} %`}>
      <circle cx={taille / 2} cy={taille / 2} r={rayon} fill="none" stroke="#e5e7eb" strokeWidth="6" />
      <circle cx={taille / 2} cy={taille / 2} r={rayon} fill="none" stroke={couleur} strokeWidth="6" strokeLinecap="round"
        strokeDasharray={perimetre} strokeDashoffset={perimetre * (1 - p / 100)}
        transform={`rotate(-90 ${taille / 2} ${taille / 2})`}
        style={{ transition: effets.compteurs ? 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1)' : 'none' }} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fontSize={taille / 4.2} fontWeight="800" fill={couleur}>
        {Math.round(p)}%
      </text>
    </svg>
  );
}
