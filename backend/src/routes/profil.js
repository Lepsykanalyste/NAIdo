'use strict';
// NAIdo - photo de profil de chaque utilisateur (fichier dans uploads/profils, servi par /uploads, donc reserve aux connectes)
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const db = require('../config/db');
const { auth } = require('../middleware/auth');
const bcrypt = require('bcryptjs');
const mdp = require('../utils/motDePasse');
const { enregistrer } = require('../utils/journal');
const router = express.Router();

const DIR = path.join(__dirname, '../../uploads/profils');
const EXT = ['.jpg', '.jpeg', '.png', '.webp'];
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => { fs.mkdirSync(DIR, { recursive: true }); cb(null, DIR); },
    filename: (req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, EXT.includes(path.extname(file.originalname).toLowerCase())),
});

router.get('/moi', auth, async (req, res) => {
  try {
    const { rows } = await db.query('SELECT photo_path FROM utilisateurs WHERE id = $1', [req.user.id]);
    res.json({ photo: rows[0]?.photo_path || null });
  } catch (e) { console.error('[PROFIL]', e.message); res.status(500).json({ error: 'Lecture impossible' }); }
});

router.post('/photo', auth, (req, res) => {
  upload.single('photo')(req, res, async (e) => {
    if (e) return res.status(400).json({ error: e.code === 'LIMIT_FILE_SIZE' ? 'Photo trop lourde (2 Mo maximum)' : e.message });
    if (!req.file) return res.status(400).json({ error: 'Photo manquante ou format non accepté (jpg, png, webp)' });
    try {
      const chemin = '/uploads/profils/' + req.file.filename;
      const { rows } = await db.query('SELECT photo_path FROM utilisateurs WHERE id = $1', [req.user.id]);
      await db.query('UPDATE utilisateurs SET photo_path = $1 WHERE id = $2', [chemin, req.user.id]);
      const ancienne = rows[0]?.photo_path;
      if (ancienne && ancienne.startsWith('/uploads/profils/')) fs.unlink(path.join(__dirname, '../..', ancienne), () => {});
      res.json({ ok: true, photo: chemin });
    } catch (err) { console.error('[PROFIL]', err.message); res.status(500).json({ error: 'Enregistrement impossible' }); }
  });
});


// Signature de la personne : image (png, jpg, webp), 1 Mo maximum ; utilisee sur les bons et documents
const uploadSignature = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => { const d = path.join(__dirname, '../../uploads/signatures'); fs.mkdirSync(d, { recursive: true }); cb(null, d); },
    filename: (req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, EXT.includes(path.extname(file.originalname).toLowerCase())),
});

router.post('/signature', auth, (req, res) => {
  uploadSignature.single('signature')(req, res, async (e) => {
    if (e) return res.status(400).json({ error: e.code === 'LIMIT_FILE_SIZE' ? 'Signature trop lourde (1 Mo maximum)' : e.message });
    if (!req.file) return res.status(400).json({ error: 'Image manquante ou format non accepté (png, jpg, webp)' });
    try {
      const chemin = '/uploads/signatures/' + req.file.filename;
      const { rows } = await db.query('SELECT signature_path FROM utilisateurs WHERE id = $1', [req.user.id]);
      await db.query('UPDATE utilisateurs SET signature_path = $1 WHERE id = $2', [chemin, req.user.id]);
      const ancienne = rows[0]?.signature_path;
      if (ancienne && ancienne.startsWith('/uploads/signatures/')) fs.unlink(path.join(__dirname, '../..', ancienne), () => {});
      res.json({ ok: true, signature: chemin });
    } catch (err) { console.error('[PROFIL]', err.message); res.status(500).json({ error: 'Enregistrement impossible' }); }
  });
});

// Image (data URL) de la signature de l'utilisateur connecté, pour les tickets et récaps imprimés
router.get('/signature/image', auth, async (req, res) => {
  try {
    const { rows } = await db.query('SELECT signature_path FROM utilisateurs WHERE id = $1', [req.user.id]);
    const p = rows[0]?.signature_path;
    if (!p || !String(p).startsWith('/uploads/signatures/')) return res.json({ signature: null });
    const dossier = path.resolve(__dirname, '../../uploads/signatures');
    const fichier = path.resolve(__dirname, '../..', String(p).replace(/^\/+/, ''));
    if (!fichier.startsWith(dossier + path.sep)) return res.json({ signature: null });
    const buf = fs.readFileSync(fichier);
    const ext = path.extname(p).toLowerCase();
    res.json({ signature: `data:image/${ext === '.jpg' || ext === '.jpeg' ? 'jpeg' : 'png'};base64,${buf.toString('base64')}` });
  } catch (e) { res.json({ signature: null }); }
});

router.get('/signature/moi', auth, async (req, res) => {
  try {
    const { rows } = await db.query('SELECT signature_path FROM utilisateurs WHERE id = $1', [req.user.id]);
    res.json({ signature: rows[0]?.signature_path || null });
  } catch (e) { res.status(500).json({ error: 'Lecture impossible' }); }
});
// Changer son propre mot de passe : l'ancien est demande ; le nouveau suit les memes regles que le lien par e-mail
router.post('/mot-de-passe', auth, async (req, res) => {
  try {
    const ancien = String(req.body?.ancien || '');
    const nouveau = req.body?.nouveau;
    if (!ancien) return res.status(400).json({ error: 'Saisissez votre mot de passe actuel' });
    const erreur = mdp.erreurMotDePasse(nouveau);
    if (erreur) return res.status(400).json({ error: erreur });
    const { rows } = await db.query('SELECT password_hash FROM utilisateurs WHERE id = $1 AND actif = true', [req.user.id]);
    if (!rows.length) return res.status(401).json({ error: 'Compte inactif' });
    if (!(await bcrypt.compare(ancien, rows[0].password_hash))) return res.status(400).json({ error: 'Mot de passe actuel incorrect' });
    const hash = await bcrypt.hash(nouveau, 10);
    await db.query('UPDATE utilisateurs SET password_hash = $2, updated_at = NOW() WHERE id = $1', [req.user.id, hash]);
    enregistrer({ user: req.user, action: 'Changement de mot de passe', module: 'profil' });
    res.json({ ok: true });
  } catch (err) { console.error('[PROFIL]', err.message); res.status(500).json({ error: 'Changement impossible' }); }
});

module.exports = router;
