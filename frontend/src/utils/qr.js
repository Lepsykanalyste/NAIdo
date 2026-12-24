// Génère l'image QR (data URL) d'un texte. Renvoie '' si la génération échoue.
// Utilisée au moment d'imprimer : le QR est prêt même si l'aperçu n'a pas fini de le calculer.
export function qrImage(texte, options) {
  return import('qrcode')
    .then(Q => Q.default.toDataURL(texte, options))
    .catch(() => '');
}

// Encode un objet dans le fragment d'une URL (base64url UTF-8) : le contenu n'est jamais envoyé au serveur.
export function encoderFragment(obj) {
  const octets = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  octets.forEach(o => { bin += String.fromCharCode(o); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Image de la signature de l'utilisateur connecté (data URL), ou null s'il n'en a pas.
export function chargerSignatureMoi(axios, api) {
  return axios.get(`${api}/profil/signature/image`).then(r => r.data?.signature || null).catch(() => null);
}
