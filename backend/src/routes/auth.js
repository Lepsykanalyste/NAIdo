const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const mdp = require('../utils/motDePasse');
const { enregistrer } = require('../utils/journal');

router.post('/login', async (req, res) => {
  try {
    const { login, password } = req.body;
    if (!login || !password)
      return res.status(400).json({ error: 'Login et mot de passe requis' });
    const { rows } = await db.query(`
      SELECT u.*,
        COALESCE(u.role, r.nom) AS role_nom
      FROM utilisateurs u
      LEFT JOIN roles r ON r.id = u.role_id
      WHERE u.login = $1 AND u.actif = true
    `, [login]);
    if (!rows.length)
      return res.status(401).json({ error: 'Identifiants incorrects' });
    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid)
      return res.status(401).json({ error: 'Identifiants incorrects' });
    const token = jwt.sign(
      { id: user.id, login: user.login, role: user.role_nom,
        nom: user.nom, prenom: user.prenom, atelier_id: user.atelier_id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '12h' }
    );
    const postes = await listerPostes(user.id, user.role_nom);
    enregistrer({ user: { id: user.id, login: user.login, role: user.role_nom }, action: 'Connexion', module: 'auth' });
    res.json({
      token,
      user: { id: user.id, login: user.login, nom: user.nom,
              prenom: user.prenom, role: user.role_nom, atelier_id: user.atelier_id, postes }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

async function listerPostes(userId, principal) {
  const { rows } = await db.query(`
    SELECT r.nom FROM utilisateur_postes up JOIN roles r ON r.id = up.role_id
    WHERE up.utilisateur_id = $1 ORDER BY r.nom`, [userId]);
  const liste = rows.map(r => r.nom);
  if (principal && !liste.includes(principal)) liste.unshift(principal);
  return liste;
}

// Changer de poste actif : le poste doit faire partie des postes attribues au compte
router.post('/changer-poste', require('../middleware/auth').auth, async (req, res) => {
  try {
    const poste = String(req.body.poste || '').trim();
    if (!poste) return res.status(400).json({ error: 'Poste requis' });
    const { rows: ok } = await db.query(`
      SELECT 1 FROM utilisateur_postes up JOIN roles r ON r.id = up.role_id
      WHERE up.utilisateur_id = $1 AND r.nom = $2`, [req.user.id, poste]);
    if (!ok.length) return res.status(403).json({ error: 'Ce poste ne vous est pas attribué' });
    const { rows: u } = await db.query(
      'SELECT login, nom, prenom, atelier_id FROM utilisateurs WHERE id = $1 AND actif = true', [req.user.id]);
    if (!u.length) return res.status(401).json({ error: 'Compte inactif' });
    const compte = u[0];
    const token = jwt.sign(
      { id: req.user.id, login: compte.login, role: poste, nom: compte.nom, prenom: compte.prenom, atelier_id: compte.atelier_id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '12h' }
    );
    const postes = await listerPostes(req.user.id, null);
    res.json({ token, user: { id: req.user.id, login: compte.login, nom: compte.nom, prenom: compte.prenom,
                              role: poste, atelier_id: compte.atelier_id, postes } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.post('/login-badge', async (req, res) => {
  try {
    const { badge_qr } = req.body;
    if (!badge_qr) return res.status(400).json({ error: 'Badge requis' });
    const { rows } = await db.query(`
      SELECT u.*, COALESCE(u.role, r.nom) AS role_nom
      FROM utilisateurs u
      LEFT JOIN roles r ON r.id = u.role_id
      WHERE u.badge_qr = $1 AND u.actif = true
    `, [badge_qr]);
    if (!rows.length) return res.status(401).json({ error: 'Badge non reconnu' });
    const user = rows[0];
    const token = jwt.sign(
      { id: user.id, login: user.login, role: user.role_nom,
        nom: user.nom, prenom: user.prenom, atelier_id: user.atelier_id },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );
    res.json({ token, user: { id: user.id, login: user.login, nom: user.nom,
                               prenom: user.prenom, role: user.role_nom, atelier_id: user.atelier_id } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ── Mot de passe oublié ─────────────────────────────────────────
// Reponse identique que le compte existe ou non (pas de fuite d'identifiants)
// POST /api/auth/mot-de-passe-oublie  { login, email }
router.post('/mot-de-passe-oublie', async (req, res) => {
  const REPONSE = { message: 'Si ce compte existe avec cette adresse e-mail, un lien vient d\'être envoyé. Il est valable 1 heure.' };
  try {
    const login = String(req.body?.login || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!login || !email) return res.json(REPONSE);
    await mdp.assurerTable();
    const { rows } = await db.query(`
      SELECT u.id, u.login, u.prenom, u.email, COALESCE(u.role, r.nom) AS role_nom
      FROM utilisateurs u LEFT JOIN roles r ON r.id = u.role_id
      WHERE u.login = $1 AND LOWER(u.email) = $2 AND u.actif = true`, [login, email]);
    if (rows.length) {
      await mdp.envoyerLien(rows[0], 'oubli').catch((e) => console.error('[MAIL] mot de passe oublié :', e.message));
      enregistrer({ user: { id: rows[0].id, login: rows[0].login, role: rows[0].role_nom },
                    action: 'Demande de réinitialisation du mot de passe', module: 'auth' });
    }
    res.json(REPONSE);
  } catch (err) {
    console.error(err);
    res.json(REPONSE);
  }
});

// Choisir le nouveau mot de passe avec le lien recu par e-mail
// POST /api/auth/reinitialiser  { jeton, mot_de_passe }
router.post('/reinitialiser', async (req, res) => {
  try {
    const jeton = String(req.body?.jeton || '');
    const motDePasse = req.body?.mot_de_passe;
    if (!jeton) return res.status(400).json({ error: 'Lien incomplet : refaites une demande' });
    const erreur = mdp.erreurMotDePasse(motDePasse);
    if (erreur) return res.status(400).json({ error: erreur });
    const lien = await mdp.consommerLien(jeton);
    if (!lien) return res.status(400).json({ error: 'Ce lien est invalide, expiré ou déjà utilisé. Refaites une demande.' });
    const hash = await bcrypt.hash(motDePasse, 10);
    const { rows } = await db.query(`
      UPDATE utilisateurs SET password_hash = $2, updated_at = NOW()
      WHERE id = $1
      RETURNING id, login, COALESCE(role, (SELECT r.nom FROM roles r WHERE r.id = utilisateurs.role_id)) AS role_nom`,
      [lien.utilisateur_id, hash]);
    if (rows.length) {
      enregistrer({ user: { id: rows[0].id, login: rows[0].login, role: rows[0].role_nom },
                    action: lien.motif === 'activation' ? 'Mot de passe choisi (activation du compte)' : 'Mot de passe réinitialisé',
                    module: 'auth' });
    }
    res.json({ message: 'Mot de passe enregistré. Vous pouvez vous connecter.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
