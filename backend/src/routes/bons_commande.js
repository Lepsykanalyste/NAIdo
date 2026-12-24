const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { logoImg } = require('../utils/logoNai');
const { auth } = require('../middleware/auth');
const { pdfCommercial, nombre, date } = require('../utils/pdfBonAchat');
const { depuisSaisie } = require('../utils/quantiteDf');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const UUID_BC = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Pièce jointe du BC client (même dossier que les BC issus des devis)
const uploadBcClient = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => { const d = path.join(__dirname, '../../uploads/bc_client'); fs.mkdirSync(d, { recursive: true }); cb(null, d); },
    filename: (req, file, cb) => cb(null, Date.now() + '-' + Math.random().toString(36).slice(2) + path.extname(file.originalname || '')),
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
});

// GET /api/bc
router.get('/', auth, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT bc.*, 
             c.raison_sociale AS client_nom,
             a.designation AS article_nom, a.code AS article_code,
             dv.numero_devis,
             df.numero_df,
             u.nom||' '||u.prenom AS commercial_nom
      FROM bons_commande bc
      LEFT JOIN clients_complet c ON c.id=bc.client_id
      LEFT JOIN articles a ON a.id=bc.article_id
      LEFT JOIN devis dv ON dv.id=bc.devis_id
      LEFT JOIN demandes_fabrication df ON df.id=bc.df_id
      LEFT JOIN utilisateurs u ON u.id=bc.commercial_id
      ORDER BY bc.created_at DESC
    `);
    res.json(rows);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// POST /api/bc — Créer BC directement (sans devis, sans passer par la DF), avec la pièce jointe du client
// Lignes envoyées : JSON [{article_id, quantite_kg, quantite_pieces, prix_unitaire_fcfa}] (une ou plusieurs)
router.post('/', auth, uploadBcClient.single('fichier_bc'), async (req, res) => {
  const b = req.body;
  const aVenir = b.bc_a_venir === 'true' || b.bc_a_venir === true;
  if (!req.file && !aVenir) return res.status(400).json({ error: 'Joignez le bon de commande du client, ou cochez « À VENIR »' });
  let lignes = [];
  try { lignes = typeof b.lignes === 'string' ? JSON.parse(b.lignes || '[]') : (Array.isArray(b.lignes) ? b.lignes : []); }
  catch { return res.status(400).json({ error: 'Lignes du BC invalides' }); }
  if (!lignes.length && b.article_id) lignes = [{ article_id: b.article_id, quantite_kg: b.quantite, quantite_pieces: b.quantite_pieces, prix_unitaire_fcfa: b.prix_unitaire_fcfa }];
  lignes = lignes.filter(l => l && l.article_id);
  if (!lignes.length) return res.status(400).json({ error: 'Ajoutez au moins un article' });

  // Prix unitaires HT ; la TVA s'applique au total (taux par défaut 18 %)
  const taux = b.taux_tva !== undefined && b.taux_tva !== '' ? parseFloat(b.taux_tva) : 18;
  // Poids d'une piece de chaque article : sert a completer les kg du BC
  const poidsArticles = {};
  try {
    const { rows } = await db.query('SELECT id::text AS id, poids_theorique_kg FROM articles WHERE id::text = ANY($1)', [lignes.map(l => String(l.article_id))]);
    rows.forEach(a => { poidsArticles[a.id] = parseFloat(a.poids_theorique_kg) || 0; });
  } catch (e) { return res.status(500).json({ error: e.message }); }
  const lignesCalc = lignes.map((l, i) => {
    let kg = parseFloat(l.quantite_kg) || 0;
    const poids = poidsArticles[String(l.article_id)] || 0;
    const nbPieces = parseInt(l.quantite_pieces) || 0;
    // Kg vides, ou poids d'une seule piece saisi a la place du total
    if (nbPieces > 1 && poids > 0 && kg <= poids) kg = +(nbPieces * poids).toFixed(3);
    const pcs = parseInt(l.quantite_pieces) || 0;
    const pu = parseFloat(l.prix_unitaire_fcfa) || 0;
    const ht = pu ? (pcs ? pcs * pu : kg * pu) : 0;
    const tva = ht * taux / 100;
    return { article_id: l.article_id, kg: kg || null, pcs: pcs || null, pu: pu || null, ht, tva, ttc: ht + tva, ordre: i };
  });
  const totalHt = lignesCalc.reduce((s, l) => s + l.ht, 0);
  const totalTva = lignesCalc.reduce((s, l) => s + l.tva, 0);
  const totalTtc = totalHt + totalTva;
  const sommeKg = lignesCalc.reduce((s, l) => s + (l.kg || 0), 0) || null;
  const sommePcs = lignesCalc.reduce((s, l) => s + (l.pcs || 0), 0) || null;
  const premiere = lignesCalc[0];

  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(`
      INSERT INTO bons_commande (client_id, article_id, quantite, quantite_pieces,
        prix_unitaire_fcfa, montant_total_fcfa, date_livraison_souhaitee,
        adresse_livraison, reference_client, notes, commercial_id, statut,
        bc_client_fichier, bc_client_a_venir, taux_tva, montant_ht, montant_tva)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'recu',$12,$13,$14,$15,$16) RETURNING *
    `, [b.client_id||null, premiere.article_id, sommeKg, sommePcs,
        lignesCalc.length === 1 ? premiere.pu : null, totalTtc || null, b.date_livraison_souhaitee||null,
        b.adresse_livraison||null, b.reference_client||null, b.notes||null, req.user.id,
        req.file ? '/uploads/bc_client/' + req.file.filename : null, !req.file && aVenir,
        taux, totalHt || null, totalTva || null]);
    const bc = rows[0];
    for (const l of lignesCalc) {
      const { rows: art } = await client.query('SELECT designation FROM articles WHERE id=$1', [l.article_id]);
      await client.query(`
        INSERT INTO bc_lignes (bc_id, article_id, designation, quantite_pieces, quantite_kg,
          prix_unitaire_ht, taux_tva, montant_ht, montant_tva, montant_ttc, ordre)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [bc.id, l.article_id, art[0]?.designation || null, l.pcs, l.kg, l.pu, taux, l.ht, l.tva, l.ttc, l.ordre]);
    }
    await client.query('COMMIT');
    res.status(201).json(bc);
  } catch(e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: e.message });
  } finally { client.release(); }
});

// POST /api/bc/:id/transformer-df — BC → DF
router.post('/:id/transformer-df', auth, async (req, res) => {
  try {
    const { rows: bc_rows } = await db.query('SELECT * FROM bons_commande WHERE id=$1', [req.params.id]);
    if (!bc_rows.length) return res.status(404).json({ error: 'BC introuvable' });
    const bc = bc_rows[0];
    if (bc.df_id) return res.status(400).json({ error: 'BC déjà transformé en DF' });
    const priorite_body = parseInt(req.body?.priorite || 3);
    const description_body = req.body?.description || null;

    // Une DF par ligne d'article du BC. Quantité et observation saisies par ligne (lignes_df),
    // le BC garde ses lignes et ses quantités d'origine.
    let saisies = req.body?.lignes_df;
    if (typeof saisies === 'string') { try { saisies = JSON.parse(saisies); } catch { saisies = []; } }
    saisies = Array.isArray(saisies) ? saisies : [];
    const { rows: bc_lignes } = await db.query(
      'SELECT * FROM bc_lignes WHERE bc_id=$1 ORDER BY ordre', [bc.id]
    );
    const lignesSource = bc_lignes.length ? bc_lignes
      : [{ id: null, article_id: bc.article_id, quantite_kg: bc.quantite, quantite_pieces: bc.quantite_pieces }];

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const dfs = [];
      for (const l of lignesSource) {
        const defaut = Number(l.quantite_kg || l.quantite_pieces || bc.quantite || 1);
        const s = saisies.find(x => String(x.ligne_id) === String(l.id)) || {};
        const qteSaisie = parseFloat(s.quantite);
        const saisie = Number.isFinite(qteSaisie) && qteSaisie > 0;
        const { rows: art } = await client.query('SELECT poids_theorique_kg FROM articles WHERE id=$1', [l.article_id || bc.article_id]);
        const q = saisie ? depuisSaisie(qteSaisie, l, art[0]?.poids_theorique_kg)
          : { pcs: parseInt(l.quantite_pieces || 0), kg: defaut };
        const unite = Number(l.quantite_pieces) > 0 ? 'pcs' : 'kg';
        const qteBc = unite === 'pcs' ? Number(l.quantite_pieces) : defaut;
        const qteDf = unite === 'pcs' ? q.pcs : q.kg;
        const observation = String(s.observation || '').trim();
        let description = description_body || ('BC N°' + bc.numero_bc + (bc.reference_client ? ' — Réf. client: ' + bc.reference_client : ''));
        if (l.designation) description += ` — Article : ${l.designation}`;
        if (qteDf !== qteBc) description += ` — Quantité BC : ${qteBc} ${unite} ; quantité à fabriquer : ${qteDf} ${unite}`;
        if (observation) description += ` — Observation : ${observation}`;
        const { rows: df } = await client.query(`
          INSERT INTO demandes_fabrication
            (client_id, article_id, quantite_demandee, bc_id,
             date_livraison_souhaitee, description, demandeur_id, statut, priorite, quantite_pieces)
          VALUES ($1,$2,$3,$4,$5,$6,$7,'en_attente',$8,$9) RETURNING *
        `, [bc.client_id, l.article_id || bc.article_id, q.kg,
            bc.id, bc.date_livraison_souhaitee, description,
            req.user.id, priorite_body, q.pcs]);
        dfs.push(df[0]);
      }
      await client.query(
        'UPDATE bons_commande SET df_id=$1, statut=$2, updated_at=NOW() WHERE id=$3',
        [dfs[0].id, 'transforme_df', bc.id]
      );
      await client.query('COMMIT');
      res.json({ bc: bc, df: dfs[0], dfs });
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally { client.release(); }
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/bc/:id/fichier — « à venir » : le commercial joint enfin le BC du client, avec une observation datee obligatoire
const ROLES_BC_FICHIER = ['commercial', 'commercial_at3', 'directeur', 'super_admin'];
router.put('/:id/fichier', auth, uploadBcClient.single('fichier_bc'), async (req, res) => {
  if (!ROLES_BC_FICHIER.includes(req.user?.role)) return res.status(403).json({ error: 'Rôle non autorisé à joindre le BC client' });
  if (!UUID_BC.test(req.params.id)) return res.status(404).json({ error: 'BC introuvable' });
  const observation = String(req.body?.observation || '').trim();
  if (!req.file) return res.status(400).json({ error: 'Joignez le bon de commande du client' });
  if (!observation) return res.status(400).json({ error: 'Observation obligatoire (ex. : BC reçu par mail le …)' });
  try {
    const { rows: cur } = await db.query('SELECT id, bc_client_fichier, bc_client_a_venir, notes FROM bons_commande WHERE id=$1', [req.params.id]);
    if (!cur.length) { fs.unlink(req.file.path, () => {}); return res.status(404).json({ error: 'BC introuvable' }); }
    if (cur[0].bc_client_fichier) { fs.unlink(req.file.path, () => {}); return res.status(400).json({ error: 'Le BC client est déjà joint à ce bon' }); }
    const jour = new Date().toLocaleDateString('fr-FR');
    const ligne = `BC client ajouté le ${jour} : ${observation}`;
    const notes = cur[0].notes ? cur[0].notes + '\n' + ligne : ligne;
    const { rows } = await db.query(
      'UPDATE bons_commande SET bc_client_fichier=$1, bc_client_a_venir=false, notes=$2, updated_at=NOW() WHERE id=$3 RETURNING *',
      ['/uploads/bc_client/' + req.file.filename, notes, req.params.id]);
    res.json(rows[0]);
  } catch (e) { fs.unlink(req.file.path, () => {}); res.status(500).json({ error: e.message }); }
});

// GET /api/bc/:id/lignes
router.get('/:id/lignes', auth, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT bl.*, a.designation AS article_nom, a.code AS article_code
      FROM bc_lignes bl
      LEFT JOIN articles a ON a.id = bl.article_id
      WHERE bl.bc_id = $1 ORDER BY bl.ordre
    `, [req.params.id]);
    res.json(rows);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// GET /api/bc/:id/pdf — bon de commande client en PDF
router.get('/:id/pdf', auth, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT bc.*, c.raison_sociale AS client_nom, c.telephone, c.email, c.adresse,
             dv.numero_devis, df.numero_df, u.nom||' '||u.prenom AS commercial_nom
      FROM bons_commande bc
      LEFT JOIN clients_complet c ON c.id=bc.client_id
      LEFT JOIN devis dv ON dv.id=bc.devis_id
      LEFT JOIN demandes_fabrication df ON df.id=bc.df_id
      LEFT JOIN utilisateurs u ON u.id=bc.commercial_id
      WHERE bc.id=$1`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'BC introuvable' });
    const d = rows[0];
    const { rows: lignes } = await db.query(`
      SELECT bl.*, a.code AS article_code FROM bc_lignes bl
      LEFT JOIN articles a ON a.id = bl.article_id
      WHERE bl.bc_id = $1 ORDER BY bl.ordre`, [req.params.id]);
    const n = v => parseFloat(v) || 0;
    const lignesPdf = lignes.map(l => {
      const qte = n(l.quantite_pieces) || n(l.quantite_kg);
      return [l.article_code || '', l.designation || '', qte ? nombre(qte, 0) : '—', nombre(l.prix_unitaire_ht),
              l.remise_pct ? nombre(l.remise_pct, 0) + ' %' : '—', nombre(l.montant_ttc)];
    });
    const statutLabel = { recu: 'Reçu', confirme: 'Confirmé', en_traitement: 'En traitement', transforme_df: 'DF créée', annule: 'Annulé' }[d.statut] || d.statut;
    const fichier = d.bc_client_fichier ? 'joint' : (d.bc_client_a_venir ? 'à venir' : '—');
    const pdf = await pdfCommercial({
      titre: 'BON DE COMMANDE',
      numero: d.numero_bc,
      dateStr: date(d.created_at),
      statut: statutLabel,
      client: [d.client_nom, d.adresse, [d.telephone, d.email].filter(Boolean).join(' / ')],
      infos: ['Réf. client : ' + (d.reference_client || '—'), 'Livraison souhaitée : ' + (d.date_livraison_souhaitee ? date(d.date_livraison_souhaitee) : '—'),
              'Adresse de livraison : ' + (d.adresse_livraison || '—'), 'Devis : ' + (d.numero_devis || '—'), 'DF : ' + (d.numero_df || '—'),
              'BC du client : ' + fichier, 'Commercial : ' + (d.commercial_nom || '—')],
      entete: [{ t: 'Code', w: 60, al: 'left' }, { t: 'Désignation', w: 185, al: 'left' }, { t: 'Qté', w: 60, al: 'right' },
               { t: 'Prix HT', w: 70, al: 'right' }, { t: 'Remise', w: 50, al: 'right' }, { t: 'Total TTC', w: 90, al: 'right' }],
      lignes: lignesPdf,
      totaux: [['Total HT', nombre(d.montant_ht) + ' FCFA'], ['TVA', nombre(d.montant_tva) + ' FCFA'], ['Total TTC', nombre(d.montant_total_fcfa) + ' FCFA', true]],
      notes: d.notes || '',
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${d.numero_bc || 'bc'}.pdf"`);
    res.send(pdf);
  } catch (e) { console.error('[BC] pdf', e); res.status(500).json({ error: e.message }); }
});

// Ancienne version HTML (conservee pour impression)
router.get('/:id/pdf-html', auth, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT bc.*, c.raison_sociale AS client_nom, c.telephone, c.email, c.adresse,
             dv.numero_devis, df.numero_df,
             u.nom||' '||u.prenom AS commercial_nom
      FROM bons_commande bc
      LEFT JOIN clients_complet c ON c.id=bc.client_id
      LEFT JOIN devis dv ON dv.id=bc.devis_id
      LEFT JOIN demandes_fabrication df ON df.id=bc.df_id
      LEFT JOIN utilisateurs u ON u.id=bc.commercial_id
      WHERE bc.id=$1
    `, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'BC introuvable' });
    const d = rows[0];
    // Récupérer les lignes avec article
    const { rows: lignes } = await db.query(`
      SELECT bl.*, a.code AS article_code
      FROM bc_lignes bl
      LEFT JOIN articles a ON a.id = bl.article_id
      WHERE bl.bc_id = $1 ORDER BY bl.ordre
    `, [req.params.id]);
    const date_str = new Date(d.created_at).toLocaleDateString('fr-FR');
    const livr_str = d.date_livraison_souhaitee ? new Date(d.date_livraison_souhaitee).toLocaleDateString('fr-FR') : '—';
    const statut_label = {recu:'Reçu',confirme:'Confirmé',en_traitement:'En traitement',transforme_df:'→ DF créée',annule:'Annulé'}[d.statut]||d.statut;

    const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
<style>
  *{box-sizing:border-box;margin:0;padding:0;}
  @page{size:A4;margin:14mm;}
  body{font-family:Arial,sans-serif;font-size:9.5pt;color:#1f2937;}
  .header{border-bottom:3px solid #15803d;padding-bottom:10px;margin-bottom:12px;display:flex;justify-content:space-between;}
  .company{font-size:18pt;font-weight:900;color:#15803d;}
  .banner{background:#15803d;color:#fff;text-align:center;padding:8px;border-radius:4px;margin-bottom:12px;font-size:12pt;font-weight:700;text-transform:uppercase;}
  .num{font-size:18pt;font-weight:900;color:#15803d;text-align:center;margin:6px 0;}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;}
  .sec{border:1px solid #e5e7eb;border-radius:4px;overflow:hidden;}
  .sec-h{background:#f3f4f6;padding:4px 10px;font-size:7.5pt;font-weight:700;text-transform:uppercase;border-bottom:1px solid #e5e7eb;}
  .sec-b{padding:8px 10px;}
  .row{display:flex;justify-content:space-between;margin-bottom:3px;}
  .lbl{color:#6b7280;font-size:8pt;}
  .val{font-weight:700;font-size:8.5pt;}
  table{width:100%;border-collapse:collapse;margin:12px 0;}
  thead tr{background:#15803d;color:#fff;}
  th{padding:8px 10px;text-align:left;font-size:8.5pt;}
  td{padding:8px 10px;border-bottom:1px solid #e5e7eb;font-size:8.5pt;}
  .total-row{background:#f0fdf4;font-weight:700;}
  .tracabilite{background:#f0fdf4;border:1px solid #86efac;border-radius:4px;padding:8px;margin:10px 0;font-size:8.5pt;}
  .sigs{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px;}
  .sig-box{border:1px solid #d1d5db;border-radius:4px;padding:12px;min-height:70px;}
  .sig-title{font-size:7.5pt;font-weight:700;text-transform:uppercase;margin-bottom:4px;}
  .sig-line{border-top:1px solid #9ca3af;padding-top:4px;font-size:7pt;color:#9ca3af;text-align:center;margin-top:30px;}
  .footer{border-top:1px solid #e5e7eb;padding-top:6px;text-align:center;font-size:7pt;color:#9ca3af;margin-top:12px;}
</style></head><body>
<div class="header">
  <div>${logoImg()}<div style="font-size:8pt;color:#6b7280;">Bon de Commande Client</div></div>
  <div style="text-align:right;"><div style="font-size:8pt;color:#6b7280;">Date réception : ${date_str}</div><div style="font-size:8pt;color:#6b7280;">Réf. BC : ${d.numero_bc}</div>${d.reference_client?`<div style="font-size:8pt;color:#6b7280;">Réf. client : ${d.reference_client}</div>`:''}</div>
</div>
<div class="banner">📦 Bon de Commande</div>
<div class="num">${d.numero_bc}</div>
<div class="tracabilite">
  ${d.numero_devis?`📋 Devis d'origine : <strong>${d.numero_devis}</strong>`:'📋 BC direct (sans devis)'}
  ${d.numero_df?` → 📝 DF créée : <strong>${d.numero_df}</strong>`:''}
</div>
<div class="grid">
  <div class="sec">
    <div class="sec-h">Client</div>
    <div class="sec-b">
      <div class="row"><span class="lbl">Raison sociale</span><span class="val">${d.client_nom||'—'}</span></div>
      ${d.telephone?`<div class="row"><span class="lbl">Tél</span><span class="val">${d.telephone}</span></div>`:''}
      ${d.adresse_livraison?`<div class="row"><span class="lbl">Livraison à</span><span class="val">${d.adresse_livraison}</span></div>`:''}
    </div>
  </div>
  <div class="sec">
    <div class="sec-h">Livraison</div>
    <div class="sec-b">
      <div class="row"><span class="lbl">Date souhaitée</span><span class="val">${livr_str}</span></div>
      <div class="row"><span class="lbl">Statut</span><span class="val">${statut_label}</span></div>
      <div class="row"><span class="lbl">Commercial</span><span class="val">${d.commercial_nom||'—'}</span></div>
    </div>
  </div>
</div>
<table>
  <thead><tr><th>Désignation</th><th>Référence</th><th>Qté (kg)</th><th>Qté (pcs)</th><th>P.U. (FCFA)</th><th>Montant TTC</th></tr></thead>
  <tbody>
    ${lignes.map(l => `
    <tr>
      <td>${l.designation||'—'}</td>
      <td>${l.article_code||'—'}</td>
      <td>${l.quantite_kg?parseFloat(l.quantite_kg).toFixed(1)+' kg':'—'}</td>
      <td>${l.quantite_pieces?parseFloat(l.quantite_pieces).toLocaleString('fr-FR')+' pcs':'—'}</td>
      <td>${l.prix_unitaire_ht?parseFloat(l.prix_unitaire_ht).toLocaleString('fr-FR')+' FCFA':'—'}</td>
      <td style="font-weight:700;">${l.montant_ttc?parseFloat(l.montant_ttc).toLocaleString('fr-FR')+' FCFA':'—'}</td>
    </tr>`).join('')}
    <tr class="total-row">
      <td colspan="5" style="text-align:right;">TOTAL TTC</td>
      <td>${d.montant_total_fcfa?parseFloat(d.montant_total_fcfa).toLocaleString('fr-FR')+' FCFA':'—'}</td>
    </tr>
  </tbody>
</table>
${d.notes?`<div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:4px;padding:10px;font-size:8.5pt;"><strong>Notes :</strong> ${d.notes}</div>`:''}
<div class="sigs">
  <div class="sig-box"><div class="sig-title">Reçu par NAI</div><div style="font-size:8pt;color:#6b7280;">${d.commercial_nom||'—'}</div><div class="sig-line">Signature</div></div>
  <div class="sig-box"><div class="sig-title">Émis par le Client</div><div style="font-size:8pt;color:#6b7280;">${d.client_nom||'—'}</div><div class="sig-line">Signature & Cachet</div></div>
</div>
<div class="footer">BC ${d.numero_bc} · NAI — Généré le ${new Date().toLocaleString('fr-FR')} · NAIdo SOPHOPSY</div>
<script>window.onload=()=>setTimeout(()=>window.print(),800);</script>
</body></html>`;
    res.setHeader('Content-Type','text/html;charset=utf-8');
    res.send(html);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
