// Génère l'image QR (data URL) d'un texte. Renvoie '' si la génération échoue.
// Utilisée au moment d'imprimer : le QR est prêt même si l'aperçu n'a pas fini de le calculer.
export function qrImage(texte, options) {
  return import('qrcode')
    .then(Q => Q.default.toDataURL(texte, options))
    .catch(() => '');
}
