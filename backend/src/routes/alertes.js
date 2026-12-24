const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { auth, role } = require('../middleware/auth');

// Périmètre des alertes par rôle.
// Direction (super_admin, directeur) : toutes les alertes.
// Les autres : seulement les alertes qui les concernent (atelier, magasin, achats, ventes).
const TOUTES = '*';
const PERIMETRE_ROLE = {
  operateur_ext: { ateliers: ['AT3-EXT'], types: ['trs_bas', 'rebus_eleve', 'arret_long', 'objectif_atteint', 'of_retard'] },
  operateur_sou: { ateliers: ['AT3-SOU'], types: ['trs_bas', 'rebus_eleve', 'arret_long', 'objectif_atteint', 'of_retard'] },
  operateur_imp: { ateliers: ['AT3-IMP'], types: ['trs_bas', 'rebus_eleve', 'arret_long', 'objectif_atteint', 'of_retard'] },
  operateur_dec: { ateliers: ['AT3-DEC'], types: ['trs_bas', 'rebus_eleve', 'arret_long', 'objectif_atteint', 'of_retard'] },
  regleur: { ateliers: ['AT3', 'AT3-EXT', 'AT3-SOU', 'AT3-IMP', 'AT3-DEC'], types: ['trs_bas', 'rebus_eleve', 'arret_long', 'objectif_atteint', 'of_retard'] },
  // Chef d'atelier : son atelier et ses sous-ateliers (ex. AT3 -> AT3-EXT, AT3-SOU...), selon atelier_id du compte
  chef_atelier: { ateliers: 'FAMILLE_ATELIER', types: ['trs_bas', 'rebus_eleve', 'arret_long', 'of_retard', 'objectif_atteint'] },
  commercial_at3: { ateliers: ['AT3', 'AT3-EXT', 'AT3-SOU', 'AT3-IMP', 'AT3-DEC', 'AT3-MAG'], types: ['of_retard', 'objectif_atteint', 'stock_bas'] },
  commercial: { ateliers: TOUTES, types: ['of_retard', 'objectif_atteint'] },
  magasinier: { ateliers: ['MAG', 'AT3-MAG'], types: ['stock_bas'] },
  magasinier_mp: { ateliers: ['MAG-MP'], types: ['stock_bas'] },
  achat: { ateliers: ['ACHAT', 'MAG', 'MAG-MP'], types: ['stock_bas'] },
  qualite: { ateliers: TOUTES, types: ['rebus_eleve', 'trs_bas'] },
  transitaire: { ateliers: ['TRANSIT'], types: [] },
};

// Condition SQL du périmètre de l'utilisateur. Renvoie { sql, params } (sql vide = tout voir).
function conditionPerimetre(user, paramsDepart) {
  const role = String(user?.role || '');
  if (role === 'super_admin' || role === 'directeur') return { sql: '', params: [] };
  const p = PERIMETRE_ROLE[role] || { ateliers: [], types: [] };
  const params = [...paramsDepart];
  const conditions = [];
  // Atelier concerné : celui de la machine, ou celui de l'OF
  if (p.ateliers === 'FAMILLE_ATELIER') {
    // atelier du compte et ses sous-ateliers (code = X ou code commence par X-)
    if (!user?.atelier_id) return { sql: ' AND FALSE', params };
    params.push(user.atelier_id);
    conditions.push(`(COALESCE(m.atelier_id, o.atelier_id) IN (
      SELECT code FROM ateliers WHERE id = $${params.length}
      UNION
      SELECT code FROM ateliers WHERE code LIKE (SELECT code FROM ateliers WHERE id = $${params.length}) || '-%'
    ) OR (a.machine_id IS NULL AND a.of_id IS NULL))`);
  } else if (p.ateliers !== TOUTES) {
    params.push(p.ateliers);
    // Les alertes de stock n'ont ni machine ni OF : elles sont filtrées par leur type ci-dessous
    conditions.push(`(COALESCE(m.atelier_id, o.atelier_id) = ANY($${params.length}) OR (a.machine_id IS NULL AND a.of_id IS NULL))`);
  }
  if (p.types !== TOUTES) {
    params.push(p.types);
    conditions.push(`a.type = ANY($${params.length})`);
  }
  if (conditions.length === 0) return { sql: '', params };
  return { sql: ` AND ${conditions.join(' AND ')}`, params };
}

// GET /api/alertes — Alertes non lues (selon le périmètre du rôle)
router.get('/', auth, async (req, res) => {
  try {
    const { lue } = req.query;
    let query = `
      SELECT a.*, m.code AS machine_code, m.nom AS machine_nom,
             o.numero_of
      FROM alertes a
      LEFT JOIN machines m ON m.id = a.machine_id
      LEFT JOIN ordres_fabrication o ON o.id = a.of_id
      WHERE 1=1
    `;
    let params = [];
    if (lue !== undefined) { params.push(lue === 'true'); query += ` AND a.lue = $${params.length}`; }
    const perimetre = conditionPerimetre(req.user, params);
    query += perimetre.sql;
    params = perimetre.params;
    query += ' ORDER BY a.created_at DESC LIMIT 50';
    const { rows } = await db.query(query, params);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/alertes/count — Compteur alertes non lues (même périmètre que la liste)
router.get('/count', auth, async (req, res) => {
  try {
    let query = `
      SELECT COUNT(*) FROM alertes a
      LEFT JOIN machines m ON m.id = a.machine_id
      LEFT JOIN ordres_fabrication o ON o.id = a.of_id
      WHERE a.lue = false
    `;
    const perimetre = conditionPerimetre(req.user, []);
    query += perimetre.sql;
    const { rows } = await db.query(query, perimetre.params);
    res.json({ count: parseInt(rows[0].count) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/alertes/:id/lire
router.put('/:id/lire', auth, async (req, res) => {
  try {
    await db.query('UPDATE alertes SET lue=true WHERE id=$1', [req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/alertes/lire-tout
router.put('/lire-tout', auth, async (req, res) => {
  try {
    await db.query('UPDATE alertes SET lue=true WHERE lue=false');
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/alertes/config — Config seuils
router.get('/config', auth, role('chef_atelier'), async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM config_alertes ORDER BY id');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/alertes/config/:id — Modifier seuil
router.put('/config/:id', auth, role('chef_atelier'), async (req, res) => {
  try {
    const { seuil, actif } = req.body;
    const { rows } = await db.query(
      'UPDATE config_alertes SET seuil=$1, actif=$2 WHERE id=$3 RETURNING *',
      [seuil, actif, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/alertes/verifier — Déclencher vérification manuelle
router.post('/verifier', auth, role('chef_atelier', 'directeur', 'super_admin'), async (req, res) => {
  try {
    await db.query('SELECT verifier_alertes()');
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
