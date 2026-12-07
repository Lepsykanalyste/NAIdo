const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../config/db');
const bcrypt = require('bcryptjs');
const { auth, role } = require('../middleware/auth');
const mdp = require('../utils/motDePasse');
const { enregistrer } = require('../utils/journal');

const ADMIN = role('chef_atelier', 'super_admin');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PAS_DE_MOT_DE_PASSE = 'Le mot de passe est choisi par l\'utilisateur : un lien lui est envoyé par e-mail';

// GET /api/users
router.get('/', auth, ADMIN, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT u.id, u.nom, u.prenom, u.login, u.badge_qr, u.actif, u.email, r.nom AS role
      FROM utilisateurs u JOIN roles r ON r.id = u.role_id ORDER BY u.nom
    `);
    res.json(rows);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Erreur serveur' }); }
});

// GET /api/users/roles : liste des rôles proposés à la création
router.get('/roles', auth, ADMIN, async (req, res) => {
  try {
    const { rows } = await db.query('SELECT nom AS code, COALESCE(libelle, nom) AS label FROM roles ORDER BY label');
    res.json(rows);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Erreur serveur' }); }
});

// POST /api/users : pas de mot de passe a la creation ; un lien est envoye a l'adresse e-mail du compte
router.post('/', auth, ADMIN, async (req, res) => {
  try {
    const { nom, prenom, login, password, role_nom, badge_qr } = req.body;
    if (password) return res.status(400).json({ error: PAS_DE_MOT_DE_PASSE });
    const adresse = String(req.body.email || '').trim().toLowerCase();
    if (!EMAIL.test(adresse)) return res.status(400).json({ error: 'Adresse e-mail valide obligatoire (elle sert à créer le mot de passe)' });
    const roleRes = await db.query('SELECT id FROM roles WHERE nom=$1', [role_nom]);
    if (!roleRes.rows.length) return res.status(400).json({ error: 'Rôle invalide' });
    // Mot de passe aleatoire inutilisable : le compte ne peut pas se connecter avant que l'utilisateur ait choisi le sien
    const hash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
    const { rows } = await db.query(`
      INSERT INTO utilisateurs (nom, prenom, login, password_hash, role_id, badge_qr, email)
      VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, nom, prenom, login, badge_qr, email
    `, [nom, prenom, login, hash, roleRes.rows[0].id, badge_qr, adresse]);
    const cree = rows[0];
    let avertissement = null;
    try {
      await mdp.envoyerLien({ id: cree.id, login: cree.login, prenom: cree.prenom, email: adresse }, 'activation');
    } catch (e) {
      console.error('[MAIL] activation :', e.message);
      avertissement = `Compte créé, mais l'e-mail n'a pas pu être envoyé (${e.message}). Utilisez « Renvoyer le lien » plus tard.`;
    }
    enregistrer({ user: req.user, action: 'Création d\'un compte', module: 'utilisateurs', cible: login, details: { role: role_nom } });
    res.status(201).json({ ...cree, avertissement });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Erreur serveur' }); }
});

// PUT /api/users/:id : identité, rôle, e-mail, activation. Jamais de mot de passe ici.
router.put('/:id', auth, ADMIN, async (req, res) => {
  try {
    const { nom, prenom, actif, badge_qr, password } = req.body;
    const roleNom = req.body.role_nom ?? req.body.role;
    if (password) return res.status(400).json({ error: PAS_DE_MOT_DE_PASSE });
    let roleId = null;
    if (roleNom) {
      const roleRes = await db.query('SELECT id FROM roles WHERE nom=$1', [roleNom]);
      if (!roleRes.rows.length) return res.status(400).json({ error: 'Rôle invalide' });
      roleId = roleRes.rows[0].id;
    }
    let adresse = null;
    if (req.body.email !== undefined && String(req.body.email).trim() !== '') {
      adresse = String(req.body.email).trim().toLowerCase();
      if (!EMAIL.test(adresse)) return res.status(400).json({ error: 'Adresse e-mail invalide' });
    }
    const { rows } = await db.query(`
      UPDATE utilisateurs SET
        nom = COALESCE($1, nom), prenom = COALESCE($2, prenom), actif = COALESCE($3, actif),
        role_id = COALESCE($4, role_id), badge_qr = $5, email = COALESCE($6, email), updated_at = NOW()
      WHERE id = $7
      RETURNING id, nom, prenom, login, actif, badge_qr, email`,
      [nom ?? null, prenom ?? null, actif ?? null, roleId, badge_qr ?? null, adresse, req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Utilisateur introuvable' });
    enregistrer({ user: req.user, action: 'Modification d\'un compte', module: 'utilisateurs', cible: rows[0].login,
                  details: { actif: rows[0].actif, role: roleNom || null } });
    res.json(rows[0]);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Erreur serveur' }); }
});

// POST /api/users/:id/lien-mot-de-passe : renvoie le lien de choix du mot de passe a l'utilisateur
router.post('/:id/lien-mot-de-passe', auth, ADMIN, async (req, res) => {
  try {
    const { rows } = await db.query('SELECT id, login, prenom, email FROM utilisateurs WHERE id = $1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Utilisateur introuvable' });
    if (!rows[0].email) return res.status(400).json({ error: 'Ce compte n\'a pas d\'adresse e-mail : renseignez-la d\'abord' });
    await mdp.envoyerLien(rows[0], 'oubli');
    enregistrer({ user: req.user, action: 'Lien de mot de passe envoyé', module: 'utilisateurs', cible: rows[0].login });
    res.json({ message: 'Lien envoyé à l\'adresse e-mail du compte' });
  } catch (err) {
    console.error('[MAIL] renvoi du lien :', err.message);
    res.status(500).json({ error: 'Envoi impossible : vérifiez la configuration e-mail du serveur' });
  }
});

// ── Postes (= rôles métier) ─────────────────────────────────────
// Code d'un poste : libellé sans accents, en minuscules, séparé par des « _ »
const codePoste = (libelle) => String(libelle).normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const POSTES_RESERVES = ['directeur', 'super_admin'];

// GET /api/users/postes : liste des postes avec le nombre de personnes
router.get('/postes', auth, ADMIN, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT r.nom AS code, COALESCE(r.libelle, r.nom) AS libelle,
        (SELECT COUNT(*)::int FROM utilisateurs u WHERE u.role_id = r.id) AS nb_comptes
      FROM roles r ORDER BY libelle`);
    res.json(rows);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Erreur serveur' }); }
});

// POST /api/users/postes  { libelle }
router.post('/postes', auth, ADMIN, async (req, res) => {
  try {
    const libelle = String(req.body.libelle || '').trim();
    const code = codePoste(libelle);
    if (!libelle || !code) return res.status(400).json({ error: 'Nom du poste requis' });
    if (POSTES_RESERVES.includes(code)) return res.status(400).json({ error: 'Ce nom de poste est réservé' });
    const existe = await db.query('SELECT 1 FROM roles WHERE nom = $1', [code]);
    if (existe.rows.length) return res.status(409).json({ error: 'Ce poste existe déjà' });
    await db.query('INSERT INTO roles (nom, libelle) VALUES ($1, $2)', [code, libelle]);
    enregistrer({ user: req.user, action: 'Création d\'un poste', module: 'utilisateurs', cible: code, details: { libelle } });
    res.status(201).json({ code, libelle });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Erreur serveur' }); }
});

// PUT /api/users/postes/:code  { libelle }  (le code ne change pas)
router.put('/postes/:code', auth, ADMIN, async (req, res) => {
  try {
    const libelle = String(req.body.libelle || '').trim();
    if (!libelle) return res.status(400).json({ error: 'Nom du poste requis' });
    const { rows } = await db.query('UPDATE roles SET libelle = $2 WHERE nom = $1 RETURNING nom', [req.params.code, libelle]);
    if (!rows.length) return res.status(404).json({ error: 'Poste introuvable' });
    enregistrer({ user: req.user, action: 'Renommage d\'un poste', module: 'utilisateurs', cible: req.params.code, details: { libelle } });
    res.json({ code: req.params.code, libelle });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Erreur serveur' }); }
});

// DELETE /api/users/postes/:code : refusé tant qu'une personne a ce poste
router.delete('/postes/:code', auth, ADMIN, async (req, res) => {
  try {
    const code = req.params.code;
    if (POSTES_RESERVES.includes(code)) return res.status(400).json({ error: 'Ce poste ne peut pas être supprimé' });
    const { rows: r } = await db.query('SELECT id FROM roles WHERE nom = $1', [code]);
    if (!r.length) return res.status(404).json({ error: 'Poste introuvable' });
    const { rows: [n] } = await db.query(`
      SELECT (SELECT COUNT(*) FROM utilisateurs WHERE role_id = $1)
           + (SELECT COUNT(*) FROM utilisateur_postes WHERE role_id = $1) AS n`, [r[0].id]);
    if (Number(n.n) > 0) return res.status(400).json({ error: 'Ce poste est attribué à des personnes : retirez-le d\'abord' });
    await db.query('DELETE FROM roles WHERE id = $1', [r[0].id]);
    enregistrer({ user: req.user, action: 'Suppression d\'un poste', module: 'utilisateurs', cible: code });
    res.json({ message: 'Poste supprimé' });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Erreur serveur' }); }
});

// GET /api/users/:id/postes : postes attribués à la personne
router.get('/:id/postes', auth, ADMIN, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT r.nom FROM utilisateur_postes up JOIN roles r ON r.id = up.role_id
      WHERE up.utilisateur_id = $1 ORDER BY r.nom`, [req.params.id]);
    res.json({ postes: rows.map(r => r.nom) });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Erreur serveur' }); }
});

// PUT /api/users/:id/postes  { postes: [codes], principal: code }  : le principal devient le rôle du compte
router.put('/:id/postes', auth, ADMIN, async (req, res) => {
  try {
    const principal = req.body.principal || null;
    const codes = [...new Set([...(Array.isArray(req.body.postes) ? req.body.postes : []), ...(principal ? [principal] : [])]
      .map(c => String(c).trim()).filter(Boolean))];
    if (!codes.length) return res.status(400).json({ error: 'Au moins un poste est requis' });
    const { rows: trouves } = await db.query('SELECT id, nom FROM roles WHERE nom = ANY($1)', [codes]);
    if (trouves.length !== codes.length) return res.status(400).json({ error: 'Poste inconnu' });
    const { rows: u } = await db.query('SELECT id FROM utilisateurs WHERE id = $1', [req.params.id]);
    if (!u.length) return res.status(404).json({ error: 'Utilisateur introuvable' });
    await db.query('DELETE FROM utilisateur_postes WHERE utilisateur_id = $1', [req.params.id]);
    for (const p of trouves) {
      await db.query('INSERT INTO utilisateur_postes (utilisateur_id, role_id) VALUES ($1, $2)', [req.params.id, p.id]);
    }
    if (principal) {
      const pr = trouves.find(p => p.nom === principal);
      await db.query('UPDATE utilisateurs SET role_id = $2, role = $3, updated_at = NOW() WHERE id = $1', [req.params.id, pr.id, pr.nom]);
    }
    enregistrer({ user: req.user, action: 'Postes d\'une personne modifiés', module: 'utilisateurs', cible: req.params.id, details: { postes: codes, principal } });
    res.json({ postes: codes });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Erreur serveur' }); }
});

module.exports = router;
