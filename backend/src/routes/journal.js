'use strict';
// NAIdo - consultation du journal d'activite, reservee aux administrateurs.
// Les actions du super administrateur n'apparaissent jamais.
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { auth, role } = require('../middleware/auth');

// GET /api/journal?login=&du=AAAA-MM-JJ&au=AAAA-MM-JJ&limit=&offset=
router.get('/', auth, role('chef_atelier', 'directeur', 'super_admin'), async (req, res) => {
  try {
    const cond = ["COALESCE(details->>'role', '') <> 'super_admin'"];
    const p = [];
    if (req.query.login) { p.push(`%${req.query.login}%`); cond.push(`details->>'login' ILIKE $${p.length}`); }
    if (req.query.du) { p.push(req.query.du); cond.push(`created_at >= $${p.length}::date`); }
    if (req.query.au) { p.push(req.query.au); cond.push(`created_at < ($${p.length}::date + INTERVAL '1 day')`); }
    const where = cond.join(' AND ');
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 500);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const { rows: [tot] } = await db.query(`SELECT COUNT(*)::int AS n FROM logs_activite WHERE ${where}`, p);
    const { rows } = await db.query(
      `SELECT id, created_at, action, module, ressource_id AS cible, ip_address AS ip, details
       FROM logs_activite WHERE ${where}
       ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`, p);
    res.json({ total: tot.n, items: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET /api/journal/moi : mon journal (tout utilisateur connecte, uniquement mes actions)
router.get('/moi', auth, async (req, res) => {
  try {
    const cond = ['utilisateur_id::text = $1', "COALESCE(details->>'role', '') <> 'super_admin'"];
    const p = [String(req.user?.id || '')];
    if (req.query.du) { p.push(req.query.du); cond.push(`created_at >= $${p.length}::date`); }
    if (req.query.au) { p.push(req.query.au); cond.push(`created_at < ($${p.length}::date + INTERVAL '1 day')`); }
    const where = cond.join(' AND ');
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 500);
    const { rows: [tot] } = await db.query(`SELECT COUNT(*)::int AS n FROM logs_activite WHERE ${where}`, p);
    const { rows } = await db.query(
      `SELECT id, created_at, action, module, ressource_id AS cible, ip_address AS ip, details
       FROM logs_activite WHERE ${where}
       ORDER BY created_at DESC LIMIT ${limit}`, p);
    res.json({ total: tot.n, items: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
