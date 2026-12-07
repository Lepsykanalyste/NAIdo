'use strict';
// NAIdo - e-mails envoyes par le systeme (creation de compte, mot de passe oublie).
// Configuration serveur (fichier .env) : SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, FRONTEND_URL
const nodemailer = require('nodemailer');

let transport = null;
function transporteur() {
  if (!process.env.SMTP_HOST) throw new Error('SMTP_HOST non configuré : e-mail du système indisponible');
  if (!transport) {
    const port = parseInt(process.env.SMTP_PORT, 10) || 587;
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' } : undefined,
    });
  }
  return transport;
}

const echap = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function envoyerLienMotDePasse({ to, prenom, login, lien, objet, intro }) {
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#1f2937">
    <p>Bonjour ${echap(prenom)},</p>
    <p>${echap(intro)}</p>
    <p>Identifiant : <b>${echap(login)}</b></p>
    <p><a href="${echap(lien)}" style="background:#1A6BFF;color:#ffffff;padding:10px 16px;border-radius:4px;text-decoration:none;display:inline-block">Choisir mon mot de passe</a></p>
    <p style="color:#6b7280;font-size:12px">Ce lien est valable 1 heure et ne peut servir qu'une fois. Si vous n'êtes pas à l'origine de cette demande, ignorez ce message : votre mot de passe ne change pas.</p>
    <p style="color:#9ca3af;font-size:11px">NAIdo : message automatique, merci de ne pas répondre.</p>
  </div>`;
  await transporteur().sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: objet,
    html,
  });
}

module.exports = { envoyerLienMotDePasse };
