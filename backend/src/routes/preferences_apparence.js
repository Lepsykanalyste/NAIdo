'use strict';
// NAIdo - Apparence et animations.
// Personnel : chaque personne lit et modifie uniquement ses propres réglages (/api/preferences/apparence).
// Administrateur : réglages de l'entreprise (/api/preferences/apparence/admin), lecture pour tous, écriture super_admin et directeur.
const express = require('express');
const db = require('../config/db');
const { auth } = require('../middleware/auth');
const router = express.Router();

const NIVEAUX = ['desactive', 'leger', 'standard', 'immersif'];
const THEMES = ['clair', 'sombre', 'systeme'];
const OPTIONS = ['verre', 'compteurs', 'transitions', 'graphiques', 'microInteractions'];
const ADMIN_ROLES = ['super_admin', 'directeur'];

const PERSO_VIDE = {};
const ADMIN_DEFAUT = {
  niveau_defaut: 'standard',
  niveau_max: 'immersif',
  personnalisation_autorisee: true,
  desactivation_globale: false,
};

// Ne garde que des valeurs connues : tout le reste est ignoré
function nettoyerPerso(b) {
  const r = {};
  if (NIVEAUX.includes(b.niveau)) r.niveau = b.niveau;
  if (THEMES.includes(b.theme)) r.theme = b.theme;
  if (b.options && typeof b.options === 'object') {
    r.options = {};
    OPTIONS.forEach((k) => { if (typeof b.options[k] === 'boolean') r.options[k] = b.options[k]; });
  }
  return r;
}

function nettoyerAdmin(b) {
  const r = { ...ADMIN_DEFAUT };
  if (NIVEAUX.includes(b.niveau_defaut)) r.niveau_defaut = b.niveau_defaut;
  if (NIVEAUX.includes(b.niveau_max)) r.niveau_max = b.niveau_max;
  if (typeof b.personnalisation_autorisee === 'boolean') r.personnalisation_autorisee = b.personnalisation_autorisee;
  if (typeof b.desactivation_globale === 'boolean') r.desactivation_globale = b.desactivation_globale;
  return r;
}

// ── Personnel ──
router.get('/apparence', auth, async (req, res) => {
  try {
    const { rows } = await db.query('SELECT reglages FROM preferences_apparence WHERE user_id = $1', [String(req.user.id)]);
    res.json(rows[0]?.reglages || PERSO_VIDE);
  } catch (e) {
    console.error('[PREFERENCES apparence]', e.message);
    res.status(500).json({ error: 'Lecture impossible' });
  }
});

router.put('/apparence', auth, async (req, res) => {
  try {
    const reglages = nettoyerPerso(req.body || {});
    await db.query(
      `INSERT INTO preferences_apparence (user_id, reglages, updated_at) VALUES ($1, $2, now())
       ON CONFLICT (user_id) DO UPDATE SET reglages = EXCLUDED.reglages, updated_at = now()`,
      [String(req.user.id), JSON.stringify(reglages)]
    );
    res.json(reglages);
  } catch (e) {
    console.error('[PREFERENCES apparence]', e.message);
    res.status(500).json({ error: 'Enregistrement impossible' });
  }
});

// ── Administrateur ──
router.get('/apparence/admin', auth, async (req, res) => {
  try {
    const { rows } = await db.query("SELECT reglages FROM parametres_apparence WHERE id = 'global'");
    res.json({ ...ADMIN_DEFAUT, ...(rows[0]?.reglages || {}) });
  } catch (e) {
    console.error('[PREFERENCES apparence admin]', e.message);
    res.status(500).json({ error: 'Lecture impossible' });
  }
});

router.put('/apparence/admin', auth, async (req, res) => {
  if (!ADMIN_ROLES.includes(req.user.role)) {
    return res.status(403).json({ error: 'Réservé à la direction' });
  }
  try {
    const reglages = nettoyerAdmin(req.body || {});
    await db.query(
      `INSERT INTO parametres_apparence (id, reglages, updated_at) VALUES ('global', $1, now())
       ON CONFLICT (id) DO UPDATE SET reglages = EXCLUDED.reglages, updated_at = now()`,
      [JSON.stringify(reglages)]
    );
    res.json(reglages);
  } catch (e) {
    console.error('[PREFERENCES apparence admin]', e.message);
    res.status(500).json({ error: 'Enregistrement impossible' });
  }
});

module.exports = router;
