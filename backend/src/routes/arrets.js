const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { auth } = require('../middleware/auth');

// Causes proposees a l'operateur (alignees sur la contrainte de la base)
const CAUSES = ['panne_mecanique', 'panne_electrique', 'changement_matiere', 'reglage', 'coupure_electricite', 'manque_personnel', 'fin_shift', 'autre'];
const CAUSES_PANNE = ['panne_mecanique', 'panne_electrique'];
// Qui ouvre l'ordre de travail après une panne déclarée par un opérateur
const ROLES_OT = ['chef_atelier', 'directeur', 'super_admin'];

// Lien entre une panne déclarée et l'ordre de travail créé (pour ne pas le créer deux fois)
db.query('ALTER TABLE arrêts_machine ADD COLUMN IF NOT EXISTS ot_id uuid').catch(e => console.error('[ARRETS] colonne ot_id :', e.message));

// GET /api/arrets/a-traiter — pannes déclarées sans ordre de travail (chef d'atelier)
router.get('/a-traiter', auth, async (req, res) => {
  if (!ROLES_OT.includes(req.user.role)) return res.status(403).json({ error: 'Réservé à la maintenance' });
  try {
    const { rows } = await db.query(`
      SELECT a.id, a.cause, a.details, a.heure_debut, a.heure_fin, a.statut, a.ot_id,
             m.code AS machine_code, m.nom AS machine_nom,
             trim(COALESCE(u.prenom,'') || ' ' || COALESCE(u.nom,'')) AS operateur
      FROM arrêts_machine a
      LEFT JOIN machines m ON m.id = a.machine_id
      LEFT JOIN utilisateurs u ON u.id = a.operateur_id
      WHERE a.cause IN ('panne_mecanique','panne_electrique') AND a.ot_id IS NULL
      ORDER BY a.heure_debut DESC
      LIMIT 50`);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/arrets/:id/ordre-travail — le chef ouvre l'ordre de travail (GMAO) à partir de la panne
router.post('/:id/ordre-travail', auth, async (req, res) => {
  if (!ROLES_OT.includes(req.user.role)) return res.status(403).json({ error: 'Réservé à la maintenance' });
  try {
    const { rows: ar } = await db.query(`
      SELECT a.*, m.code AS machine_code
      FROM arrêts_machine a LEFT JOIN machines m ON m.id = a.machine_id
      WHERE a.id = $1`, [req.params.id]);
    if (!ar.length) return res.status(404).json({ error: 'Panne introuvable' });
    const a = ar[0];
    if (!CAUSES_PANNE.includes(a.cause)) return res.status(400).json({ error: "Cet arrêt n'est pas une panne" });
    if (a.ot_id) return res.status(409).json({ error: 'Un ordre de travail existe déjà pour cette panne' });

    // Équipement GMAO de même code que la machine ; sans correspondance, l'ordre reste ouvert sans équipement
    const eq = await db.query('SELECT id, code FROM equipements WHERE code = $1 AND actif = true LIMIT 1', [a.machine_code || '']);
    const e = eq.rows[0] || null;
    const enCours = !a.heure_fin; // machine toujours à l'arrêt
    const description = `${a.cause.replace(/_/g, ' ')}${a.details ? ' : ' + a.details : ''}`;

    const { rows } = await db.query(`
      INSERT INTO ordres_travail (type_ot, equipement_id, titre, description, symptomes, priorite, duree_estimee_h, demandeur_id, arret_machine, statut, notes)
      VALUES ('urgence', $1, $2, $3, $3, 'urgente', 1, $4, $5, 'ouvert', $6)
      RETURNING *`,
    [e ? e.id : null, `Panne — ${a.machine_code || 'machine'}`, description, a.operateur_id, enCours,
     'Ouvert par le chef d\'atelier depuis la déclaration de panne de l\'opérateur']);

    await db.query('UPDATE arrêts_machine SET ot_id = $1 WHERE id = $2', [rows[0].id, a.id]);
    if (enCours && e) await db.query(`UPDATE equipements SET statut = 'en_panne' WHERE id = $1`, [e.id]);
    res.status(201).json({ ok: true, id: rows[0].id, numero: rows[0].numero_ot || null });
  } catch (err) { console.error('[ARRETS] ordre-travail :', err.message); res.status(500).json({ error: 'Création impossible : ' + err.message }); }
});

// POST /api/arrets — Déclarer un arrêt
router.post('/', auth, async (req, res) => {
  try {
    const { session_id, machine_id, cause, details } = req.body;
    if (!CAUSES.includes(cause)) return res.status(400).json({ error: "Cause d'arret invalide" });
    const { rows } = await db.query(`
      INSERT INTO arrêts_machine (session_id, machine_id, operateur_id, cause, details)
      VALUES ($1, $2, $3, $4, $5) RETURNING *
    `, [session_id, machine_id, req.user.id, cause, details]);
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/arrets/:id/relancer — Clôturer un arrêt
router.put('/:id/relancer', auth, async (req, res) => {
  try {
    const { rows } = await db.query(`
      UPDATE arrêts_machine SET heure_fin=NOW(), statut='clos'
      WHERE id=$1 RETURNING *
    `, [req.params.id]);
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/arrets/session/:session_id
router.get('/session/:session_id', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM arrêts_machine WHERE session_id=$1 ORDER BY heure_debut DESC',
      [req.params.session_id]
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
