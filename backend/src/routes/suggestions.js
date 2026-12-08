'use strict';
// Suggestions : chaque utilisateur connecte peut en envoyer une ; seuls les administrateurs les lisent et les traitent
const express = require('express');
const db = require('../config/db');
const { auth } = require('../middleware/auth');
const router = express.Router();

const ROLES_VOIR = ['super_admin', 'directeur', 'chef_atelier'];
const estAdmin = (req) => ROLES_VOIR.includes(String(req.user?.role || ''));
const STATUTS = ['nouvelle', 'acceptee', 'refusee'];

(async () => {
  await db.query(`CREATE TABLE IF NOT EXISTS suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    utilisateur_id TEXT,
    role VARCHAR(50),
    texte TEXT NOT NULL,
    page VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`);
  await db.query(`ALTER TABLE suggestions ADD COLUMN IF NOT EXISTS statut VARCHAR(20) NOT NULL DEFAULT 'nouvelle'`);
  await db.query(`ALTER TABLE suggestions ADD COLUMN IF NOT EXISTS traite_par TEXT`);
  await db.query(`ALTER TABLE suggestions ADD COLUMN IF NOT EXISTS traite_at TIMESTAMPTZ`);
  await db.query(`ALTER TABLE suggestions ADD COLUMN IF NOT EXISTS vue_demandeur BOOLEAN NOT NULL DEFAULT FALSE`);
})().catch(e => console.error('[SUGGESTIONS] table :', e.message));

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

// GET /api/suggestions : lecture reservee aux administrateurs (nouvelles d'abord)
router.get('/', auth, async (req, res) => {
  if (!estAdmin(req)) return res.status(403).json({ error: 'Réservé aux administrateurs' });
  try {
    const { rows } = await db.query(`
      SELECT s.id, s.role, s.texte, s.page, s.statut, s.created_at, s.traite_at,
             u.prenom, u.nom,
             TRIM(COALESCE(tu.prenom, '') || ' ' || COALESCE(tu.nom, '')) AS traite_par_nom
      FROM suggestions s
      LEFT JOIN utilisateurs u ON u.id::text = s.utilisateur_id
      LEFT JOIN utilisateurs tu ON tu.id::text = s.traite_par
      ORDER BY (s.statut = 'nouvelle') DESC, s.created_at DESC
      LIMIT 500`);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/suggestions/compteur : nombre de suggestions non traitees (pastille Alertes)
router.get('/compteur', auth, async (req, res) => {
  if (!estAdmin(req)) return res.json({ count: 0 });
  try {
    const { rows } = await db.query(`SELECT COUNT(*)::int AS count FROM suggestions WHERE statut = 'nouvelle'`);
    res.json({ count: rows[0].count });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PATCH /api/suggestions/:id : accepter, refuser ou remettre en attente (admin)
router.patch('/:id', auth, async (req, res) => {
  if (!estAdmin(req)) return res.status(403).json({ error: 'Réservé aux administrateurs' });
  const statut = String(req.body?.statut || '');
  if (!STATUTS.includes(statut)) return res.status(400).json({ error: 'Statut invalide' });
  try {
    const { rowCount } = await db.query(
      `UPDATE suggestions
         SET statut = $1,
             traite_par = $2,
             traite_at = CASE WHEN $4::boolean THEN NULL ELSE NOW() END,
             vue_demandeur = FALSE
       WHERE id = $3`,
      [statut, statut === 'nouvelle' ? null : String(req.user?.id || ''), req.params.id, statut === 'nouvelle']
    );
    if (!rowCount) return res.status(404).json({ error: 'Suggestion introuvable' });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/suggestions/mes : mes suggestions et la reponse de l'administration (tout utilisateur connecte)
router.get('/mes', auth, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT s.id, s.texte, s.page, s.statut, s.created_at, s.traite_at, s.vue_demandeur,
             TRIM(COALESCE(tu.prenom, '') || ' ' || COALESCE(tu.nom, '')) AS traite_par_nom
      FROM suggestions s
      LEFT JOIN utilisateurs tu ON tu.id::text = s.traite_par
      WHERE s.utilisateur_id = $1
      ORDER BY s.created_at DESC
      LIMIT 200`, [String(req.user?.id || '')]);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/suggestions/mes/compteur : reponses pas encore vues par le demandeur
router.get('/mes/compteur', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS count FROM suggestions WHERE utilisateur_id = $1 AND statut <> 'nouvelle' AND vue_demandeur = FALSE`,
      [String(req.user?.id || '')]);
    res.json({ count: rows[0].count });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/suggestions/mes/vues : marquer les reponses comme vues
router.put('/mes/vues', auth, async (req, res) => {
  try {
    await db.query(
      `UPDATE suggestions SET vue_demandeur = TRUE WHERE utilisateur_id = $1 AND statut <> 'nouvelle'`,
      [String(req.user?.id || '')]);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
