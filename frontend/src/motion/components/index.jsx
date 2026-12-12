// Bibliothèque de composants animés (phase 1). Chacun se dégrade en simple rendu statique si le niveau le demande.
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMotion } from '../MotionProvider.jsx';
import { pageVariants, carteVariants, modalVariants, fondVariants } from '../variants.js';
import { ressort } from '../transitions.js';

// Page : fondu et léger décalage à l'entrée
export function AnimatedPage({ children, className, style }) {
  const { effets } = useMotion();
  if (!effets.pages || !effets.transitions) return <div className={className} style={style}>{children}</div>;
  return (
    <motion.div className={className} style={style} variants={pageVariants} initial="initial" animate="animate" exit="exit">
      {children}
    </motion.div>
  );
}

// Carte : apparition en cascade ; soulèvement au survol seulement en « standard » et plus
export function AnimatedCard({ children, index = 0, className, style, onClick }) {
  const { effets, niveauEffectif } = useMotion();
  if (!effets.cartes) return <div className={className} style={style} onClick={onClick}>{children}</div>;
  return (
    <motion.div
      className={className}
      style={style}
      onClick={onClick}
      variants={carteVariants(index, niveauEffectif)}
      initial="initial"
      animate="animate"
      whileHover={effets.survol ? { y: effets.verre ? -5 : -3 } : undefined}
      transition={ressort}
    >
      {children}
    </motion.div>
  );
}

// Bouton : légère pression au clic, sans effet de survol sur les postes terrain
export function AnimatedButton({ children, className, style, onClick, disabled, type = 'button', title }) {
  const { effets } = useMotion();
  if (!effets.survol) return <button type={type} className={className} style={style} onClick={onClick} disabled={disabled} title={title}>{children}</button>;
  return (
    <motion.button
      type={type}
      className={className}
      style={style}
      onClick={onClick}
      disabled={disabled}
      title={title}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={ressort}
    >
      {children}
    </motion.button>
  );
}

// Fenêtre modale : fond et panneau animés, sortie possible grâce à AnimatePresence
export function AnimatedModal({ ouvert, children, onFermer }) {
  const { effets } = useMotion();
  if (!effets.pages) return ouvert ? <div onClick={onFermer}>{children}</div> : null;
  return (
    <AnimatePresence>
      {ouvert && (
        <motion.div key="fond" variants={fondVariants} initial="initial" animate="animate" exit="exit" onClick={onFermer}>
          <motion.div variants={modalVariants} initial="initial" animate="animate" exit="exit" onClick={(e) => e.stopPropagation()}>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
