// NAIdo Motion System — paramètres centralisés : niveaux, durées, courbes, déplacements.
// Aucune valeur d'animation ne doit être écrite en dur dans les écrans : elle vient d'ici.

export const NIVEAUX = ['desactive', 'leger', 'standard', 'immersif'];
export const NIVEAU_PAR_DEFAUT = 'standard';
export const CLE_STOCKAGE = 'naido_apparence';

// Durées en secondes
export const DUREES = { rapide: 0.15, normal: 0.3, lent: 0.5 };

// Courbe d'accélération (ease-out expressive)
export const COURBE = [0.16, 1, 0.3, 1];

// Déplacements en pixels
export const DEPLACEMENT = { petit: 8, moyen: 16 };

// Délai entre deux cartes d'une même grille (cascade), selon le niveau
export const DELAI_CASCADE = { desactive: 0, leger: 0, standard: 0.04, immersif: 0.07 };

// Options réglables par l'utilisateur (vraies par défaut ; chacune peut couper l'effet du niveau)
export const OPTIONS_PAR_DEFAUT = { verre: true, compteurs: true, transitions: true, graphiques: true, microInteractions: true };

// Ce que chaque niveau autorise
// themeCirculaire : bascule clair/sombre en cercle depuis le bouton (Immersif uniquement)
// pages / transitions : fondu au changement de module (Standard et Immersif uniquement)
export const EFFETS = {
  desactive: { pages: false, cartes: false, compteurs: false, cascade: false, survol: false, graphiques: false, transitions: false, verre: false, themeCirculaire: false },
  leger:     { pages: false, cartes: false, compteurs: false, cascade: false, survol: false, graphiques: false, transitions: false, verre: false, themeCirculaire: false },
  standard:  { pages: true,  cartes: true,  compteurs: true,  cascade: true,  survol: true,  graphiques: true,  transitions: true,  verre: false, themeCirculaire: false },
  immersif:  { pages: true,  cartes: true,  compteurs: true,  cascade: true,  survol: true,  graphiques: true,  transitions: true,  verre: true,  themeCirculaire: true  },
};
