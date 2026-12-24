'use strict';
// NAIdo - controle d'acces par role (RBAC) : une seule politique (config/permissions.json), lue aussi par le serveur Python.
// RBAC_MODE=enforce (defaut) : refuse les actions interdites | audit : journalise sans bloquer (valve de secours).
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');

const FICHIER = process.env.RBAC_FILE || path.join(__dirname, '../config/permissions.json');
let POLITIQUE = JSON.parse(fs.readFileSync(FICHIER, 'utf-8'));
const db = require('../config/db');

// Politique lue dans la base (table politique_acces) ; si elle est absente ou invalide, la precedente reste active.
const politiqueValide = (p) => p && ['regles', 'publiques', 'super_admin_seulement', 'tous_connectes'].every((k) => Array.isArray(p[k]))
  && p.defaut && Array.isArray(p.defaut.lecture) && Array.isArray(p.defaut.ecriture);
async function chargerPolitiqueBase() {
  try {
    const { rows } = await db.query('SELECT contenu FROM politique_acces WHERE id = 1');
    if (!rows.length) return false;
    const p = typeof rows[0].contenu === 'string' ? JSON.parse(rows[0].contenu) : rows[0].contenu;
    if (!politiqueValide(p)) throw new Error('politique invalide : la precedente reste active');
    POLITIQUE = p;
    return true;
  } catch (e) {
    console.warn('[RBAC] politique non rechargee :', e.message);
    return false;
  }
}
chargerPolitiqueBase();
setInterval(chargerPolitiqueBase, 60 * 1000).unref();

const segs = (p) => String(p).split('?')[0].split('/').filter(Boolean);
const correspond = (motif, chemin) => {              // motif = debut du chemin, '*' = n'importe quel segment
  const m = segs(motif), c = segs(chemin);
  return m.length <= c.length && m.every((s, i) => s === '*' || s === c[i]);
};
// Fixe dans le code (ne depend pas de la base) : ouvert a tout utilisateur connecte
// L'assistant filtre lui-meme chaque sujet avec decider() : il est ouvert a tout connecte
const PERSONNELS = ['/api/notifications', '/api/profil', '/api/mail', '/api/assistant', '/api/preferences', '/api/suggestions', '/api/journal/moi'];
const estLecture = (m) => ['GET', 'HEAD', 'OPTIONS'].includes(String(m).toUpperCase());
const methodeOk = (regle, m) => !regle.methodes || regle.methodes.includes(String(m).toUpperCase());
// AT3 : le régleur et l'opérateur d'extrusion sont la même personne : les comptes régleur ont les droits de l'opérateur d'extrusion
const ALIAS_CODE = { regleur: 'operateur_ext', technicien_regleur: 'operateur_ext' };
const normaliserRole = (r) => { r = String(r || '').toLowerCase().trim(); return ALIAS_CODE[r] || (POLITIQUE.alias || {})[r] || r; };
// Réglage machine fait par l'opérateur d'extrusion : ticket de réglage, historique, reprise au changement de quart, signalement GMAO
const cheminReglage = (m, c) => /^\/api\/regleur(\/|$)/.test(c)
  || (m === 'PATCH' && /^\/api\/of\/[^/]+\/reglage$/.test(c))
  || (m === 'POST' && /^\/api\/sessions\/[^/]+\/(reglage-repris|valider-regleur)$/.test(c));

function estPublique(methode, chemin) {
  return POLITIQUE.publiques.some((r) => methodeOk(r, methode) && correspond(r.motif, chemin));
}

// Transitaire : seulement la liste des commandes export, leurs etapes et le lot du conteneur (pas de prix)
const cheminTransit = (m, c) => (m === 'GET' && c === '/api/achat/transit/commandes')
  || (['GET', 'POST'].includes(m) && /^\/api\/achat\/commandes\/[^/]+\/evolution$/.test(c))
  || (m === 'PUT' && /^\/api\/achat\/commandes\/[^/]+\/lot-conteneur$/.test(c));
// Magasin MP : receptionner une commande confirmee et ouvrir le bordereau (sans prix)
// Commercial : transformer un bon de commande client en demande de fabrication
// Non-conformites matieres : les roles du circuit (atelier, magasin, QHSE, achat) ; chaque action est ensuite controlee dans la route
const NC_ROLES = ['chef_atelier', 'magasinier', 'magasinier_at3', 'magasinier_central', 'magasinier_mp', 'qualite', 'qhse', 'responsable_qhse', 'achat'];
// Arrivages import (conteneurs) : etat, quarantaine et transfert vers le stock ; les droits fins sont controles dans la route
const ARRIVAGES_ROLES = ['magasinier', 'magasinier_at3', 'magasinier_central', 'magasinier_mp', 'achat'];
const cheminCommercial = (m, c) => m === 'POST' && /^\/api\/bc\/[^/]+\/transformer-df$/.test(c);
const cheminReception = (m, c) => (m === 'PUT' && /^\/api\/achat\/commandes\/[^/]+\/receptionner$/.test(c))
  || (m === 'GET' && (c === '/api/achat/commandes' || /^\/api\/achat\/commandes\/[^/]+(\/receptions)?$/.test(c) || /^\/api\/achat\/receptions\/[^/]+\/pdf$/.test(c)));
// Commercial AT3 : articles produits (lecture, creation, modification ; la route ne laisse passer que les produits finis)
// et alertes stock de l'AT3 (filtre dans la route). Le role commercial reste inchange.
const cheminCommercialAT3 = (m, c) => (m === 'GET' && /^\/api\/articles(\/[^/]+(\/composition)?)?$/.test(c))
  || (['POST', 'PUT'].includes(m) && /^\/api\/articles(\/[^/]+)?$/.test(c))
  || (m === 'GET' && (c === '/api/achat/articles-stock-bas' || c === '/api/ateliers' || c.startsWith('/api/referentiels')))
  || (m === 'GET' && (c === '/api/stock/inventaire' || c === '/api/at3/cessions' || c === '/api/vente/clients' || /^\/api\/vente\/ventes(\/[^/]+)?$/.test(c)))
  || (['GET', 'POST'].includes(m) && (c === '/api/nc' || c === '/api/non-conformites'))
  || (m === 'GET' && (c === '/api/of' || c === '/api/machines' || c === '/api/sessions/actives'));
// Ecrans commerciaux conserves pour commercial_at3 : memes droits que le role commercial sur ces chemins
const PREFIXES_COMMERCIAL_AT3 = ['/api/devis', '/api/bc', '/api/df', '/api/ol', '/api/vente/clients', '/api/composition'];
function decider(roleBrut, methode, chemin) {
  const role = normaliserRole(roleBrut);
  if (role === 'super_admin') return { autorise: true, raison: 'super_admin' };
  if (POLITIQUE.super_admin_seulement.some((r) => methodeOk(r, methode) && correspond(r.motif, chemin))) return { autorise: false, raison: 'reserve au super_admin' };
  // commercial_at3 : tableaux de bord (KPI, GMAO, RH, QHSE, stock global) et assistant IA fermes meme s'ils sont ouverts a tous
  if (role === 'commercial_at3' && /^\/api\/(kpi|gmao|rh|qhse|stock\/resume|ia|direction|couts-of|rapports|rapports-journaliers)(\/|$)/.test(chemin)) return { autorise: false, raison: 'hors perimetre commercial AT3' };
  if (POLITIQUE.tous_connectes.some((r) => methodeOk(r, methode) && correspond(r.motif, chemin))) return { autorise: true, raison: 'tous connectes' };
  // Espaces personnels : chaque utilisateur connecte ne voit que ses propres donnees (notifications de son role, photo, signature, compte mail)
  if (PERSONNELS.some((m) => correspond(m, chemin))) return { autorise: true, raison: 'espace personnel' };
  if (role === 'transitaire' && cheminTransit(String(methode).toUpperCase(), chemin)) return { autorise: true, raison: 'transitaire (export)' };
  if (role === 'commercial_at3' && cheminCommercialAT3(String(methode).toUpperCase(), chemin)) return { autorise: true, raison: 'commercial AT3 : articles produits et stock AT3' };
  if (role === 'magasinier_mp' && cheminReception(String(methode).toUpperCase(), chemin)) return { autorise: true, raison: 'magasin MP : reception' };
  if (role === 'commercial' && cheminCommercial(String(methode).toUpperCase(), chemin)) return { autorise: true, raison: 'commercial : demande de fabrication' };
  if (NC_ROLES.includes(role) && /^\/api\/nc-matiere(\/|$)/.test(chemin)) return { autorise: true, raison: 'non-conformites matieres' };
  if (ARRIVAGES_ROLES.includes(role) && /^\/api\/arrivages-import(\/|$)/.test(chemin)) return { autorise: true, raison: 'arrivages import' };
  // Poste impression : voir les bobines envoyées par le chef et marquer l'impression terminée (la route contrôle le reste)
  if (role === 'operateur_imp' && ((String(methode).toUpperCase() === 'GET' && chemin === '/api/at3/impression') || (String(methode).toUpperCase() === 'POST' && chemin === '/api/at3/impression/terminer'))) return { autorise: true, raison: 'poste impression AT3' };
  if (role === 'operateur_ext' && cheminReglage(String(methode).toUpperCase(), chemin)) return { autorise: true, raison: 'operateur extrusion : reglage' };
  if (role === 'commercial_at3' && PREFIXES_COMMERCIAL_AT3.some((p) => correspond(p, chemin))) return decider('commercial', methode, chemin);
  if (role === 'directeur') return { autorise: true, raison: 'directeur' };
  let meilleure = null;                                // regle la plus precise = celle qui a le plus de segments
  for (const r of POLITIQUE.regles) {
    if (correspond(r.motif, chemin) && (!meilleure || segs(r.motif).length > segs(meilleure.motif).length)) meilleure = r;
  }
  const lect = estLecture(methode);
  const liste = meilleure ? (lect ? meilleure.lecture : meilleure.ecriture) : (lect ? POLITIQUE.defaut.lecture : POLITIQUE.defaut.ecriture);
  const ok = liste.includes(role);
  return { autorise: ok, raison: ok ? (meilleure ? meilleure.motif : 'defaut') : `role '${role || '?'}' non autorise sur ${meilleure ? meilleure.motif : 'defaut'} (${lect ? 'lecture' : 'ecriture'})` };
}

// Ouverture d'un PDF protege depuis la barre d'adresse d'un navigateur (sans jeton) : page qui relit le jeton et redemande le PDF
const PAGE_PDF = "<!DOCTYPE html><html lang=\"fr\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>NAIdo - ouverture du document</title></head><body style=\"font-family:sans-serif;text-align:center;padding:40px;color:#374151\"><p id=\"m\">Ouverture du document...</p><script>\n(function () {\n  var m = document.getElementById('m');\n  function echec(texte) {\n    m.textContent = texte + ' ';\n    var a = document.createElement('a'); a.href = '/'; a.textContent = 'Ouvrir NAIdo';\n    m.appendChild(a);\n  }\n  var t = null;\n  try { t = localStorage.getItem('naido_token'); } catch (e) {}\n  if (!t) { echec('Connectez-vous d abord a NAIdo, puis rouvrez ce lien.'); return; }\n  fetch(location.pathname + location.search, { headers: { 'Authorization': 'Bearer ' + t, 'Accept': 'application/pdf' } })\n    .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.blob(); })\n    .then(function (b) { location.replace(URL.createObjectURL(b)); })\n    .catch(function (e) { echec('Impossible d ouvrir le document (' + (e && e.message ? e.message : 'erreur') + '). Votre session a peut-etre expire : reconnectez-vous, puis rouvrez ce lien.'); });\n})();\n</script></body></html>";
function estOuvertureNavigateurPdf(methode, chemin, accept) {
  return methode === 'GET' && chemin.endsWith('/pdf') && /text\/html/i.test(accept || '');
}

function middleware(req, res, next) {
  const chemin = req.originalUrl.split('?')[0];
  if (estPublique(req.method, chemin)) return next();
  const h = req.headers.authorization;
  if (!h && !/[?&]t=/.test(req.originalUrl) && estOuvertureNavigateurPdf(req.method, chemin, req.headers.accept)) return res.set('Cache-Control', 'no-store').type('html').send(PAGE_PDF);
  if (!h || !h.startsWith('Bearer ')) return next();   // sans jeton : la route repond 401
  let payload;
  try { payload = jwt.verify(h.split(' ')[1], process.env.JWT_SECRET); } catch { return next(); }
  const d = decider(payload.role, req.method, chemin);
  if (d.autorise) return next();
  console.warn(`[RBAC] REFUS ${payload.login || payload.id} role=${payload.role} ${req.method} ${chemin} : ${d.raison}`);
  if ((process.env.RBAC_MODE || 'enforce') === 'audit') return next();
  return res.status(403).json({ error: 'Acces refuse : votre role ne permet pas cette action' });
}

module.exports = middleware;
module.exports.decider = decider;
module.exports.estPublique = estPublique;
Object.defineProperty(module.exports, 'POLITIQUE', { get: () => POLITIQUE });
module.exports.chargerPolitiqueBase = chargerPolitiqueBase;
