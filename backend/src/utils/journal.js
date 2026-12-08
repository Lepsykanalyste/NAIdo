'use strict';
// NAIdo - journal d'activite (table logs_activite).
// Regle : les actions du super administrateur ne sont jamais enregistrees, ni affichees.
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Modules sans interet pour l'administration (mises a jour automatiques, messages, preferences)
const IGNORES = ['/api/notifications', '/api/assistant', '/api/preferences', '/api/alertes', '/api/ia', '/api/profil', '/api/mail',
  '/api/auth/login', '/api/suggestions/mes'];   // login : deja journalise (Connexion) ; marquage des reponses vues : sans interet

// Objets dont on affiche le numero ou le nom dans la colonne Cible (module -> table et libelle)
const TABLES_CIBLE = {
  articles: { table: 'articles', expr: "COALESCE(code || ' — ', '') || COALESCE(designation, '')" },
  devis: { table: 'devis', expr: 'numero_devis' },
  bc: { table: 'bons_commande', expr: 'numero_bc' },
  df: { table: 'demandes_fabrication', expr: 'numero_df' },
  of: { table: 'ordres_fabrication', expr: 'numero_of' },
  suggestions: { table: 'suggestions', expr: 'LEFT(texte, 60)' },
  utilisateurs: { table: 'utilisateurs', expr: "TRIM(COALESCE(prenom, '') || ' ' || COALESCE(nom, ''))" },
};
// Champs du corps (requete ou reponse) qui portent un numero lisible, pour une creation
const CHAMPS_LIBELLE = ['numero_devis', 'numero_bc', 'numero_df', 'numero_of', 'numero_commande', 'numero_demande', 'designation', 'numero', 'texte'];

// Libelle de l'objet d'une URL du type /api/<module>/<id>, ou null
async function libelleCible(chemin) {
  const segs = chemin.split('/');   // ['', 'api', module, id, ...]
  const cfg = TABLES_CIBLE[segs[2]];
  const id = segs[3];
  if (!cfg || !id || !/^[0-9a-f-]{8,}$/i.test(id)) return null;
  try {
    const { rows } = await db.query(`SELECT ${cfg.expr} AS l FROM ${cfg.table} WHERE id::text = $1`, [id]);
    return rows[0] && rows[0].l ? String(rows[0].l).slice(0, 100) : null;
  } catch {
    return null;
  }
}

function libelleDepuis(objet) {
  if (!objet || typeof objet !== 'object') return null;
  for (const c of CHAMPS_LIBELLE) {
    if (objet[c]) return String(objet[c]).slice(0, 100);
  }
  return null;
}

async function enregistrer({ user, action, module = null, cible = null, details = {}, ip = null }) {
  if (!user || user.role === 'super_admin') return;
  try {
    await db.query(
      `INSERT INTO logs_activite (utilisateur_id, action, module, ressource_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [user.id || null, action, module, cible, JSON.stringify({ ...details, login: user.login || null, role: user.role || null }), ip]);
  } catch (e) {
    console.error('[JOURNAL] enregistrement impossible :', e.message);
  }
}

// Middleware : journalise les modifications (POST, PUT, PATCH, DELETE) faites par un utilisateur connecte
async function middleware(req, res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  const chemin = req.originalUrl.split('?')[0];
  if (IGNORES.some((p) => chemin === p || chemin.startsWith(p + '/'))) return next();
  const h = req.headers.authorization;
  if (!h || !h.startsWith('Bearer ')) return next();
  let user;
  try { user = jwt.verify(h.split(' ')[1], process.env.JWT_SECRET); } catch { return next(); }
  if (user.role === 'super_admin') return next();
  // Une suppression efface l'objet : son libelle est note avant
  const cibleAvant = req.method === 'DELETE' ? await libelleCible(chemin) : null;
  let reponse = null;
  const envoyerJson = res.json.bind(res);
  res.json = (corps) => { reponse = corps; return envoyerJson(corps); };
  res.on('finish', async () => {
    if (res.statusCode >= 400) return;   // seules les actions abouties sont journalisees
    let apres = req.method === 'DELETE' ? null : await libelleCible(chemin);
    // Creation : l'objet cree est designe par l'identifiant renvoye dans la reponse
    if (!apres && req.method === 'POST' && reponse && reponse.id) {
      apres = await libelleCible(`/api/${chemin.split('/')[2]}/${reponse.id}`);
    }
    enregistrer({
      user,
      action: `${req.method} ${chemin}`,
      module: chemin.split('/')[2] || null,
      cible: cibleAvant || apres || libelleDepuis(reponse) || libelleDepuis(req.body),
      ip: req.ip,
      details: { statut: res.statusCode },
    });
  });
  next();
}

module.exports = { enregistrer, middleware };
