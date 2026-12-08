const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { auth } = require('../middleware/auth');
db.query('ALTER TABLE non_conformites ADD COLUMN IF NOT EXISTS article_id UUID').catch(e => console.error('[NC] colonne article_id :', e.message));

// Fiche de non-conformite rapide (ecran Non-Conformites). Elle est stockee dans la table non_conformites,
// partagee avec le module QHSE : numero_nc, type, titre et description (obligatoires) sont donc renseignes aussi.
router.post('/', auth, async (req, res) => {
  try {
    const { numero_lot, quantite, designation, client_nom, motif, description, decision, actions } = req.body;
    const articleId = /^[0-9a-f-]{36}$/i.test(String(req.body.article_id || '')) ? req.body.article_id : null;
    if (!numero_lot || !designation || !motif || !decision)
      return res.status(400).json({ error: 'N° de lot, désignation, motif et décision sont obligatoires' });
    const { rows } = await db.query(`
      INSERT INTO non_conformites
        (numero_nc, type, titre, description, numero_lot, quantite, designation, client_nom, motif, decision, actions,
         lot_concerne, produit_concerne, action_immediate, action_corrective, detecteur_id, declarant_id, article_id)
      VALUES
        ('NC-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(nextval('seq_nc_rapide')::text, 4, '0'),
         'produit', LEFT($1::text, 255), COALESCE(NULLIF($2::text, ''), $1::text), $3::text, $4::text, $5::text, $6::text, $1::text, $7::text, $8::text,
         LEFT($3::text, 100), LEFT($5::text, 200), $7::text, $8::text, $9::uuid, $9::uuid, $10::uuid)
      RETURNING *
    `, [motif, description || '', numero_lot, quantite == null ? null : String(quantite), designation, client_nom || null, decision, actions || null, req.user.id, articleId]);
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/', auth, async (req, res) => {
  try {
    // commercial_at3 : les NC dont l'article est lie a l'AT3, ou declarees par le poste commercial_at3
    const filtreAT3 = req.user.role === 'commercial_at3'
      ? " AND (n.article_id IN (SELECT a.id FROM articles a WHERE a.atelier_production_id IN (SELECT id FROM ateliers WHERE UPPER(code)='AT3' OR UPPER(parent_code)='AT3' OR libelle ILIKE '%atelier 3%')) OR n.declarant_id IN (SELECT up.utilisateur_id FROM utilisateur_postes up JOIN roles r ON r.id = up.role_id WHERE r.nom = 'commercial_at3'))"
      : '';
    const { rows } = await db.query(`
      SELECT n.*, u.prenom || ' ' || u.nom AS controleur_nom
      FROM non_conformites n
      LEFT JOIN utilisateurs u ON u.id = n.declarant_id
      WHERE n.declarant_id IS NOT NULL${filtreAT3}
      ORDER BY n.created_at DESC LIMIT 200
    `);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id/clore', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `UPDATE non_conformites SET statut='clos', closed_at=NOW(), date_cloture=CURRENT_DATE WHERE id=$1 RETURNING *`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Non-conformité introuvable' });
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
