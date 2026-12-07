'use strict';
// NAIdo - mots de passe choisis par chaque utilisateur.
// Un lien a usage unique (valable 1 heure) est envoye a l'adresse e-mail du compte.
// Seule l'empreinte du lien est gardee en base ; l'administrateur ne voit jamais le mot de passe.
const crypto = require('crypto');
const db = require('../config/db');
const { envoyerLienMotDePasse } = require('./mailSysteme');

const MIN = 8;
function erreurMotDePasse(mdp) {
  if (typeof mdp !== 'string' || mdp.length < MIN) return `Mot de passe : ${MIN} caractères minimum`;
  if (mdp.length > 200) return 'Mot de passe trop long';
  return null;
}

let pret = null;
function assurerTable() {
  if (!pret) {
    pret = db.query(`
      CREATE TABLE IF NOT EXISTS jetons_mot_de_passe (
        id BIGSERIAL PRIMARY KEY,
        utilisateur_id UUID NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
        empreinte VARCHAR(64) NOT NULL UNIQUE,
        motif VARCHAR(20) NOT NULL,
        expire_at TIMESTAMPTZ NOT NULL,
        utilise_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`)
      .then(() => db.query('ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS email VARCHAR(100)'))
      .catch((e) => { pret = null; throw e; });
  }
  return pret;
}

const empreinte = (jeton) => crypto.createHash('sha256').update(jeton).digest('hex');

function urlLien(jeton) {
  return `${(process.env.FRONTEND_URL || '').replace(/\/$/, '')}/reinitialiser?jeton=${encodeURIComponent(jeton)}`;
}

// Envoie le lien a l'adresse e-mail du compte (jamais a l'administrateur).
// motif : 'activation' (nouveau compte) ou 'oubli' (mot de passe oublie ou renvoye par un admin)
async function envoyerLien({ id, login, prenom, email }, motif) {
  await assurerTable();
  if (!email) throw new Error('Aucune adresse e-mail pour ce compte');
  const jeton = crypto.randomBytes(32).toString('base64url');
  // un seul lien actif par compte : le nouveau remplace l'ancien
  await db.query('DELETE FROM jetons_mot_de_passe WHERE utilisateur_id = $1 AND utilise_at IS NULL', [id]);
  await db.query(
    `INSERT INTO jetons_mot_de_passe (utilisateur_id, empreinte, motif, expire_at)
     VALUES ($1, $2, $3, NOW() + INTERVAL '1 hour')`,
    [id, empreinte(jeton), motif]);
  const intro = motif === 'activation'
    ? 'Votre compte NAIdo a été créé. Choisissez votre mot de passe en cliquant sur le lien ci-dessous.'
    : 'Vous avez demandé la réinitialisation de votre mot de passe NAIdo. Cliquez sur le lien ci-dessous pour en choisir un nouveau.';
  await envoyerLienMotDePasse({
    to: email,
    prenom,
    login,
    lien: urlLien(jeton),
    objet: motif === 'activation' ? 'NAIdo : créez votre mot de passe' : 'NAIdo : réinitialisation du mot de passe',
    intro,
  });
}

// Consomme un lien : renvoie { utilisateur_id, motif } si valide, sinon null (inconnu, expiré ou deja utilise)
async function consommerLien(jeton) {
  await assurerTable();
  const { rows } = await db.query(
    `UPDATE jetons_mot_de_passe SET utilise_at = NOW()
     WHERE empreinte = $1 AND utilise_at IS NULL AND expire_at > NOW()
     RETURNING utilisateur_id, motif`,
    [empreinte(String(jeton))]);
  return rows[0] || null;
}

module.exports = { MIN, erreurMotDePasse, assurerTable, envoyerLien, consommerLien };
