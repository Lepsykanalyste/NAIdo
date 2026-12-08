'use strict';
// Suggestions : chaque utilisateur connecte peut en envoyer une ; seuls les administrateurs les lisent
const express = require('express');
const db = require('../config/db');
const { auth } = require('../middleware/auth');
const router = express.Router();

const ROLES_VOIR = ['super_admin', 'directeur', 'chef_atelier'];

db.query(`CREATE TABLE IF NOT EXISTS suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id TEXT,
  role VARCHAR(50),
  texte TEXT NOT NULL,
  page VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW()
)`).catch(e => console.error('[SUGGESTIONS] table :', e.message));

// POST /api/suggestions : envoyer une suggestion (tout utilisateur connecte)
router.post('/', auth, async (req, res) => {
  const texte = String(req.body?.texte || '').trim().slice(0, 4000);
  if (!texte) return res.status(400).json({ error: 'Écrivez votre suggestion' });
  try {
    await db.query(
      'INSERT INTO suggestions (utilisateur_id, role, texte, page) VALUES ($1, $2, $3, $4)',
      [String(req.user?.id || ''), String(req.user?.role || ''), texte, String(req.body?.page || '').slice(0, 255)]
    );
    res.status(201).json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/suggestions : lecture reservee aux administrateurs
router.get('/', auth, async (req, res) => {
  if (!ROLES_VOIR.includes(String(req.user?.role || ''))) {
    return res.status(403).json({ error: 'Réservé aux administrateurs' });
  }
  try {
    const { rows } = await db.query(`
      SELECT s.id, s.role, s.texte, s.page, s.created_at, u.prenom, u.nom
      FROM suggestions s
      LEFT JOIN utilisateurs u ON u.id::text = s.utilisateur_id
      ORDER BY s.created_at DESC
      LIMIT 500`);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
