// Quantite propre d'une demande de fabrication (pieces et kg). Le BC garde sa quantite ;
// la DF et l'OF portent celle que le commercial a demandee.
const n = v => parseFloat(v) || 0;
const arrondi = v => Math.round(v * 1000) / 1000;

// Poids d'une piece : celui de la ligne du BC, sinon le poids theorique de l'article
function poidsPiece(ligne, poidsArticle) {
  if (ligne && n(ligne.quantite_pieces) > 0 && n(ligne.quantite_kg) > 0) return n(ligne.quantite_kg) / n(ligne.quantite_pieces);
  return n(poidsArticle);
}

// Quantite saisie par le commercial : en pieces si la ligne du BC est en pieces, sinon en kg
function depuisSaisie(saisie, ligne, poidsArticle) {
  if (n(ligne && ligne.quantite_pieces) > 0) {
    const pcs = Math.round(saisie);
    return { pcs, kg: arrondi(pcs * poidsPiece(ligne, poidsArticle)) };
  }
  return { pcs: 0, kg: arrondi(saisie) };
}

// Quantites d'une DF enregistree. Les anciennes DF n'ont pas les pieces : le chiffre stocke est alors
// soit le poids de la ligne du BC (quantite reprise telle quelle), soit un nombre de pieces saisi.
function quantitesDf(df, ligne, poidsArticle) {
  const qte = n(df.quantite_demandee);
  if (n(df.quantite_pieces) > 0) {
    const pcs = n(df.quantite_pieces);
    return { pcs, kg: qte || arrondi(pcs * poidsPiece(ligne, poidsArticle)) };
  }
  if (!ligne || !(n(ligne.quantite_pieces) > 0)) return { pcs: 0, kg: qte };
  if (n(ligne.quantite_kg) > 0 && Math.abs(qte - n(ligne.quantite_kg)) < 0.01) return { pcs: n(ligne.quantite_pieces), kg: qte };
  return depuisSaisie(qte, ligne, poidsArticle);
}

module.exports = { depuisSaisie, quantitesDf };
