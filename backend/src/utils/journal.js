'use strict';
// NAIdo - journal d'activite (table logs_activite).
// Regle : les actions du super administrateur ne sont jamais enregistrees, ni affichees.
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Modules sans interet pour l'administration (mises a jour automatiques, messages, preferences)
const IGNORES = ['/api/notifications', '/api/assistant', '/api/preferences', '/api/alertes', '/api/ia', '/api/profil', '/api/mail'];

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
function middleware(req, res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  const chemin = req.originalUrl.split('?')[0];
  if (IGNORES.some((p) => chemin === p || chemin.startsWith(p + '/'))) return next();
  const h = req.headers.authorization;
  if (!h || !h.startsWith('Bearer ')) return next();
  let user;
  try { user = jwt.verify(h.split(' ')[1], process.env.JWT_SECRET); } catch { return next(); }
  if (user.role === 'super_admin') return next();
  res.on('finish', () => {
    if (res.statusCode >= 400) return;   // seules les actions abouties sont journalisees
    enregistrer({
      user,
      action: `${req.method} ${chemin}`,
      module: chemin.split('/')[2] || null,
      ip: req.ip,
      details: { statut: res.statusCode },
    });
  });
  next();
}

module.exports = { enregistrer, middleware };
