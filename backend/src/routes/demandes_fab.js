const express = require('express');
const QRCode = require('qrcode');
const router = express.Router();
const db = require('../config/db');
const { logoImg } = require('../utils/logoNai');
const { auth } = require('../middleware/auth');
const { pdfCommercial, nombre, date } = require('../utils/pdfBonAchat');
const { quantitesDf } = require('../utils/quantiteDf');

// GET /api/df
router.get('/', auth, async (req, res) => {
  try {
    const { statut } = req.query;
    let q = `
      SELECT df.*, 
             c.raison_sociale AS client_nom,
             a.designation AS article_nom, a.code AS article_code, a.poids_theorique_kg AS article_poids,
             u1.nom||' '||u1.prenom AS demandeur_nom,
             u2.nom||' '||u2.prenom AS valideur_nom,
             COALESCE((SELECT string_agg(x.numero_of, ', ' ORDER BY x.numero_of) FROM ordres_fabrication x WHERE x.df_id = df.id), o.numero_of) AS numero_of,
             (SELECT COUNT(*)::int FROM ordres_fabrication x WHERE x.df_id = df.id) AS nb_of,
             bc.numero_bc,
(SELECT COALESCE(SUM(bl.quantite_pieces),0) FROM bc_lignes bl WHERE bl.bc_id = df.bc_id) AS bc_quantite_pieces,
             df.quantite_demandee AS quantite_totale_kg
      FROM demandes_fabrication df
      LEFT JOIN clients_complet c ON c.id=df.client_id
      LEFT JOIN articles a ON a.id=df.article_id
      LEFT JOIN utilisateurs u1 ON u1.id=df.demandeur_id
      LEFT JOIN utilisateurs u2 ON u2.id=df.validee_par
      LEFT JOIN ordres_fabrication o ON o.id=df.of_id
      LEFT JOIN bons_commande bc ON bc.id=df.bc_id
      WHERE 1=1
    `;
    const params = [];
    if (statut) { params.push(statut); q += ` AND df.statut=$${params.length}`; }
    q += ' ORDER BY df.created_at DESC';
    const { rows } = await db.query(q, params);
    res.json(rows);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// POST /api/df
router.post('/', auth, async (req, res) => {
  try {
    const { client_id, article_id, quantite_demandee, quantite_pieces, description,
            specifications, date_livraison_souhaitee, priorite, notes } = req.body;
    if (!article_id || !quantite_demandee)
      return res.status(400).json({ error: 'article_id et quantite_demandee requis' });
    const { rows } = await db.query(`
      INSERT INTO demandes_fabrication
        (client_id, article_id, quantite_demandee, quantite_pieces, description,
         specifications, date_livraison_souhaitee, priorite,
         demandeur_id, notes, statut)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'en_attente')
      RETURNING *
    `, [client_id||null, article_id, parseFloat(quantite_demandee),
        parseInt(quantite_pieces||0),
        description||null, specifications||null,
        date_livraison_souhaitee||null, parseInt(priorite||3),
        req.user.id, notes||null]);
    res.status(201).json(rows[0]);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// Valider ou refuser : memes roles que les boutons de l'ecran
const peutDecider = (req, res, next) => ['super_admin', 'directeur', 'chef_atelier'].includes(req.user.role)
  ? next() : res.status(403).json({ error: 'Seule la direction peut valider ou refuser une demande de fabrication' });

// PUT /api/df/:id/valider — la direction valide : un OF est cree pour CHAQUE article du bon de commande
router.put('/:id/valider', auth, peutDecider, async (req, res) => {
  const client = await db.connect();
  try {
    const { machine_id, atelier_id, date_debut_prevue } = req.body || {};
    const { rows: df } = await client.query('SELECT * FROM demandes_fabrication WHERE id=$1', [req.params.id]);
    if (!df.length) return res.status(404).json({ error: 'DF introuvable' });
    const d = df[0];
    if (d.statut === 'validee') return res.status(400).json({ error: 'Cette demande est déjà validée' });

    // Articles a fabriquer : une ligne du bon de commande = un OF (les lignes sans article sont ignorees)
    const num = v => parseFloat(v) || 0;
    let lignes = [];
    if (d.bc_id) {
      const r = await client.query(`
        SELECT bl.article_id, bl.quantite_pieces, bl.quantite_kg,
               a.poids_theorique_kg, a.cadence_theorique_kg_h, a.temps_reglage_min
        FROM bc_lignes bl JOIN articles a ON a.id = bl.article_id
        WHERE bl.bc_id = $1 ORDER BY bl.ordre`, [d.bc_id]);
      // Une DF par article : l'OF porte la quantite de la DF. Seule une ancienne DF unique couvrant
      // un BC de plusieurs articles cree encore un OF par ligne du BC.
      const { rows: nbDf } = await client.query('SELECT COUNT(*)::int AS n FROM demandes_fabrication WHERE bc_id = $1', [d.bc_id]);
      let source = r.rows;
      if (!(nbDf[0].n === 1 && r.rows.length > 1)) {
        const ligne = r.rows.find(l => String(l.article_id) === String(d.article_id));
        source = [];
        if (ligne) {
          const q = quantitesDf(d, ligne, ligne.poids_theorique_kg);
          source = [{ ...ligne, quantite_pieces: q.pcs, quantite_kg: q.kg }];
        }
      }
      lignes = source.map(l => {
        const pcs = num(l.quantite_pieces);
        return { article_id: l.article_id, pcs, kg: num(l.quantite_kg) || pcs * num(l.poids_theorique_kg),
                 cadence: num(l.cadence_theorique_kg_h), reglage: l.temps_reglage_min === null || l.temps_reglage_min === undefined ? 30 : num(l.temps_reglage_min) };
      });
    }
    if (!lignes.length) {   // demande sans bon de commande : l'article de la demande
      const a = await client.query('SELECT cadence_theorique_kg_h, temps_reglage_min, poids_theorique_kg FROM articles WHERE id=$1', [d.article_id]);
      lignes = [{ article_id: d.article_id, pcs: parseInt(d.quantite_pieces || 0),
                  kg: num(d.quantite_demandee) || (a.rows.length ? parseInt(d.quantite_pieces || 0) * num(a.rows[0].poids_theorique_kg) : 0),
                  cadence: a.rows.length ? num(a.rows[0].cadence_theorique_kg_h) : 0, reglage: a.rows.length ? num(a.rows[0].temps_reglage_min || 30) : 30 }];
    }

    await client.query('BEGIN');
    const ofs = [];
    for (const l of lignes) {
      const temps = l.cadence > 0 ? Math.round((l.kg / l.cadence) * 60 + l.reglage) : null;
      const { rows: of } = await client.query(`
        INSERT INTO ordres_fabrication
          (client_id, article_id, quantite_cible, quantite_pieces, machine_id, atelier_id,
           date_livraison_prevue, date_debut_prevue, priorite, statut, temps_prevu_min, df_id)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'planifie',$10,$11)
        RETURNING *`,
        [d.client_id, l.article_id, l.kg, l.pcs, machine_id ? parseInt(machine_id) : null, atelier_id || 'AT3',
         d.date_livraison_souhaitee, date_debut_prevue || null, d.priorite, temps, d.id]);
      ofs.push(of[0]);
    }
    const { rows: updated } = await client.query(`
      UPDATE demandes_fabrication
      SET statut='validee', validee_par=$1, validee_at=NOW(), of_id=$2, updated_at=NOW()
      WHERE id=$3 RETURNING *`, [req.user.id, ofs[0].id, req.params.id]);
    await client.query('COMMIT');
    res.json({ df: updated[0], of: ofs[0], ofs });
  } catch (e) {
    try { await client.query('ROLLBACK'); } catch (_) { /* pas de transaction ouverte */ }
    res.status(500).json({ error: e.message });
  } finally { client.release(); }
});

// PUT /api/df/:id/refuser
router.put('/:id/refuser', auth, peutDecider, async (req, res) => {
  try {
    const { motif_refus } = req.body;
    const { rows } = await db.query(`
      UPDATE demandes_fabrication 
      SET statut='refusee', validee_par=$1, validee_at=NOW(), motif_refus=$2, updated_at=NOW()
      WHERE id=$3 RETURNING *
    `, [req.user.id, motif_refus||'', req.params.id]);
    res.json(rows[0]);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;

// GET /api/df/:id/ticket — Document de Demande de Fabrication
// GET /api/df/:id/pdf — demande de fabrication en PDF : toutes les lignes du bon de commande, quantites en pieces et en kg, totaux
router.get('/:id/pdf', auth, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT df.*, c.raison_sociale AS client_nom, a.designation AS article_nom, a.code AS article_code,
             u1.nom||' '||u1.prenom AS demandeur_nom, u2.nom||' '||u2.prenom AS valideur_nom,
             o.numero_of, bc.numero_bc, bc.date_livraison_souhaitee
      FROM demandes_fabrication df
      LEFT JOIN clients_complet c ON c.id=df.client_id
      LEFT JOIN articles a ON a.id=df.article_id
      LEFT JOIN utilisateurs u1 ON u1.id=df.demandeur_id
      LEFT JOIN utilisateurs u2 ON u2.id=df.validee_par
      LEFT JOIN ordres_fabrication o ON o.id=df.of_id
      LEFT JOIN bons_commande bc ON bc.id=df.bc_id
      WHERE df.id=$1`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'DF introuvable' });
    const d = rows[0];
    const { rows: bcl } = d.bc_id
      ? await db.query('SELECT bl.*, a.code AS article_code, a.designation AS article_designation FROM bc_lignes bl LEFT JOIN articles a ON a.id=bl.article_id WHERE bl.bc_id=$1 ORDER BY bl.ordre', [d.bc_id])
      : { rows: [] };
    const n = v => parseFloat(v) || 0;
    let pcs = 0, kg = 0, ttc = 0;
    // La DF porte SA quantite (pieces et kg), pas le total du BC : on prend la ligne du BC du meme article
    // seulement pour le prix et le montant
    const ligneBc = bcl.find(l => String(l.article_id) === String(d.article_id)) || null;
    ({ pcs, kg } = quantitesDf(d, ligneBc, d.article_poids));
    // Prix unitaire du BC ; le montant suit la quantite de la DF
    const part = ligneBc && n(ligneBc.quantite_pieces) > 0 ? pcs / n(ligneBc.quantite_pieces)
      : ligneBc && n(ligneBc.quantite_kg) > 0 ? kg / n(ligneBc.quantite_kg) : 0;
    ttc = ligneBc ? Math.round(n(ligneBc.montant_ttc) * part) : 0;
    const lignesPdf = [[d.article_code || '', d.article_nom || '',
                        pcs ? nombre(pcs, 0) : '—',
                        kg ? nombre(kg, 2) : '—',
                        ligneBc ? nombre(ligneBc.prix_unitaire_ht) : '—',
                        ligneBc ? nombre(ttc) : '—']];
    const statutLabel = { en_attente: 'En attente', validee: 'Validée', refusee: 'Refusée', annulee: 'Annulée', en_cours: 'En cours', terminee: 'Terminée' }[d.statut] || d.statut;
    // Signatures : celles des personnes qui ont fait la demande et qui l'ont validee (si elles ont importe la leur)
    const sigDe = async uid => {
      if (!uid) return null;
      const { rows: u } = await db.query('SELECT signature_path FROM utilisateurs WHERE id = $1', [uid]);
      const p = u[0] && u[0].signature_path;
      if (!p || !p.startsWith('/uploads/signatures/')) return null;
      try { return require('fs').readFileSync(require('path').join(__dirname, '../..', p)); } catch (e) { return null; }
    };
    const sigs = [
      { titre: 'DEMANDEUR', nom: d.demandeur_nom || '—', image: await sigDe(d.demandeur_id) },
      { titre: 'DIRECTION / VALIDATION', nom: d.valideur_nom || 'En attente de validation', image: await sigDe(d.validee_par) },
    ];
    const pdf = await pdfCommercial({
      paysage: true,
      signatures: sigs,
      qrUrl: `DF ${d.numero_df} | ${kg.toFixed(1)} kg | ${Math.round(ttc)} FCFA | ${date(d.created_at)}`,
      titre: 'DEMANDE DE FABRICATION',
      numero: d.numero_df,
      dateStr: date(d.created_at),
      statut: statutLabel,
      client: ['Client : ' + (d.client_nom || '—'),
               'Livraison : ' + (d.date_livraison_souhaitee ? date(d.date_livraison_souhaitee) : '—'),
               'Priorité : ' + (d.priorite ?? '—'),
               'Spécifications : ' + (d.description || '—')],
      infos: ["BC d'origine : " + (d.numero_bc || '—'),
              "Quantité du BC : " + (bcl.length ? nombre(bcl.reduce((s, l) => s + n(l.quantite_pieces), 0), 0) + ' pcs' : '—'),
              'OF généré : ' + (d.numero_of || '—'),
              'Demandeur : ' + (d.demandeur_nom || '—'),
              'Validé par : ' + (d.valideur_nom || '—')],
      entete: [{ t: 'Code', w: 80, al: 'left' }, { t: 'Désignation', w: 300, al: 'left' }, { t: 'Qté (pcs)', w: 90, al: 'right' },
               { t: 'Qté (kg)', w: 90, al: 'right' }, { t: 'Prix HT', w: 80, al: 'right' }, { t: 'Montant TTC', w: 122, al: 'right' }],
      lignes: lignesPdf,
      totaux: [['Quantité totale', (pcs ? nombre(pcs, 0) + ' pcs · ' : '') + nombre(kg, 2) + ' kg'],
               ['Total TTC', nombre(ttc) + ' FCFA', true]],
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Content-Disposition', `inline; filename="${d.numero_df || 'df'}.pdf"`);
    res.send(pdf);
  } catch (e) { console.error('[DF] pdf', e); res.status(500).json({ error: e.message }); }
});

// Ancienne version HTML (conservee pour impression)
router.get('/:id/pdf-html', auth, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT df.*, 
             c.raison_sociale AS client_nom, c.telephone, c.email,
             a.designation AS article_nom, a.code AS article_code,
             a.longueur_mm, a.largeur_mm,
             u1.nom||' '||u1.prenom AS demandeur_nom,
             u2.nom||' '||u2.prenom AS valideur_nom,
             o.numero_of,
             bc.numero_bc, bc.reference_client, bc.adresse_livraison, bc.date_livraison_souhaitee,
             df.quantite_demandee AS quantite_totale_kg
      FROM demandes_fabrication df
      LEFT JOIN clients_complet c ON c.id=df.client_id
      LEFT JOIN articles a ON a.id=df.article_id
      LEFT JOIN utilisateurs u1 ON u1.id=df.demandeur_id
      LEFT JOIN utilisateurs u2 ON u2.id=df.validee_par
      LEFT JOIN ordres_fabrication o ON o.id=df.of_id
      LEFT JOIN bons_commande bc ON bc.id=df.bc_id
      WHERE df.id=$1
    `, [req.params.id]);

    if (!rows.length) return res.status(404).json({ error: 'DF introuvable' });
    const d = rows[0];
    // Charger les lignes BC si disponible
    let bc_lignes = [];
    if (d.bc_id) {
      const { rows: lignes } = await db.query(
        'SELECT bl.*, a.code AS article_code, a.designation AS article_designation FROM bc_lignes bl LEFT JOIN articles a ON a.id=bl.article_id WHERE bl.bc_id=$1 ORDER BY bl.ordre',
        [d.bc_id]
      );
      bc_lignes = lignes;
    }
    const qte_totale = bc_lignes.length > 0 ? bc_lignes.reduce((s,l)=>s+parseFloat(l.quantite_kg||0),0) : parseFloat(d.quantite_demandee||0);
    const total_ttc = bc_lignes.reduce((s,l)=>s+parseFloat(l.montant_ttc||0),0);
    let lignes_html = '';
    if (bc_lignes.length > 0) {
      let rows_html = '';
      for (const l of bc_lignes) {
        const qpcs = l.quantite_pieces ? parseFloat(l.quantite_pieces).toLocaleString('fr-FR')+' pcs' : '—';
        const qkg = l.quantite_kg ? parseFloat(l.quantite_kg).toFixed(1)+' kg' : '—';
        const pu = l.prix_unitaire_ht ? parseFloat(l.prix_unitaire_ht).toLocaleString('fr-FR')+' FCFA' : '—';
        const ttc = l.montant_ttc ? parseFloat(l.montant_ttc).toLocaleString('fr-FR')+' FCFA' : '—';
        rows_html += '<tr style="border-bottom:1px solid #e5e7eb;">';
        rows_html += '<td style="padding:4px 8px;font-weight:700;">'+(l.article_code||'—')+'</td>';
        rows_html += '<td style="padding:4px 8px;">'+(l.designation||'—')+'</td>';
        rows_html += '<td style="padding:4px 8px;text-align:right;">'+qpcs+'</td>';
        rows_html += '<td style="padding:4px 8px;text-align:right;">'+qkg+'</td>';
        rows_html += '<td style="padding:4px 8px;text-align:right;">'+pu+'</td>';
        rows_html += '<td style="padding:4px 8px;text-align:right;font-weight:700;">'+ttc+'</td>';
        rows_html += '</tr>';
      }
      rows_html += '<tr style="background:#f0fdf4;font-weight:700;">';
      rows_html += '<td colspan="5" style="padding:5px 8px;text-align:right;">TOTAL TTC</td>';
      rows_html += '<td style="padding:5px 8px;text-align:right;">'+total_ttc.toLocaleString('fr-FR')+' FCFA</td>';
      rows_html += '</tr>';
      lignes_html = '<table style="width:100%;border-collapse:collapse;font-size:7.5pt;margin:8px 0;"><thead><tr style="background:#7c3aed;color:#fff;"><th style="padding:5px 8px;text-align:left;">Réf.</th><th style="padding:5px 8px;text-align:left;">Désignation</th><th style="padding:5px 8px;text-align:right;">Qté (pcs)</th><th style="padding:5px 8px;text-align:right;">Qté (kg)</th><th style="padding:5px 8px;text-align:right;">P.U. HT</th><th style="padding:5px 8px;text-align:right;">Montant TTC</th></tr></thead><tbody>'+rows_html+'</tbody></table>';
    }

    const base_url = process.env.APP_BASE_URL || req.protocol + '://' + req.get('host');
    const qr_text = `${base_url}/api/df/${d.id}/pdf`;
    // QR généré sur le serveur : l'adresse du document ne sort pas vers un service externe
    const qr_img = await QRCode.toDataURL(qr_text, { width: 100, margin: 1, color: { dark: '#7c3aed', light: '#ffffff' } });

    const couleur = d.statut==='validee'?'#15803d':d.statut==='refusee'?'#dc2626':'#d97706';
    const bgCouleur = d.statut==='validee'?'#dcfce7':d.statut==='refusee'?'#fee2e2':'#fef3c7';
    const labelStatut = {en_attente:'En attente',validee:'Validée',refusee:'Refusée',annulee:'Annulée'}[d.statut]||d.statut;

    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>DF ${d.numero_df}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  @page { size: A5; margin: 10mm; }
  body { font-family: Arial, sans-serif; font-size: 9pt; color: #1f2937; background: #fff; }
  .header { border-bottom: 3px solid #7c3aed; padding-bottom: 8px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: flex-start; }
  .company { font-size: 14pt; font-weight: 900; color: #7c3aed; }
  .sub { font-size: 7pt; color: #6b7280; }
  .banner { background: #7c3aed; color: #fff; text-align: center; padding: 6px; border-radius: 4px; margin-bottom: 10px; font-size: 10pt; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
  .df-num { font-size: 16pt; font-weight: 900; color: #7c3aed; text-align: center; margin: 6px 0 3px; }
  .statut-badge { text-align: center; margin-bottom: 8px; }
  .badge { display: inline-block; background: ${bgCouleur}; color: ${couleur}; border: 1px solid ${couleur}; border-radius: 12px; padding: 3px 12px; font-weight: 700; font-size: 9pt; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px; }
  .sec { border: 1px solid #e5e7eb; border-radius: 4px; overflow: hidden; }
  .sec-h { background: #f3f4f6; padding: 3px 8px; font-size: 7pt; font-weight: 700; text-transform: uppercase; color: #374151; border-bottom: 1px solid #e5e7eb; letter-spacing: 0.3px; }
  .sec-b { padding: 6px 8px; }
  .row { display: flex; justify-content: space-between; margin-bottom: 2px; }
  .lbl { color: #6b7280; font-size: 7.5pt; }
  .val { font-weight: 700; color: #111827; font-size: 8pt; }
  .qte-big { font-size: 18pt; font-weight: 900; color: #7c3aed; text-align: center; margin: 4px 0 2px; }
  .qte-lbl { text-align: center; font-size: 7pt; color: #6b7280; margin-bottom: 4px; }
  .of-link { background: #e0f2fe; border: 1px solid #bae6fd; border-radius: 4px; padding: 5px 8px; text-align: center; margin: 6px 0; }
  .of-link .of-num { font-size: 13pt; font-weight: 800; color: #0369a1; }
  .specs { background: #faf5ff; border: 1px solid #e9d5ff; border-radius: 4px; padding: 8px; margin-bottom: 8px; font-size: 8pt; color: #374151; }
  .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
  .sig-box { border: 1px solid #d1d5db; border-radius: 4px; padding: 10px; min-height: 60px; }
  .sig-title { font-size: 7pt; font-weight: 700; text-transform: uppercase; color: #374151; margin-bottom: 3px; }
  .sig-name { font-size: 7.5pt; color: #6b7280; margin-bottom: 25px; }
  .sig-line { border-top: 1px solid #9ca3af; padding-top: 3px; font-size: 6.5pt; color: #9ca3af; text-align: center; }
  .qr-wrap { text-align: center; margin: 8px 0; }
  .footer { border-top: 1px solid #e5e7eb; padding-top: 5px; text-align: center; font-size: 6.5pt; color: #9ca3af; margin-top: 6px; }
</style>
</head>
<body>

<div class="header">
  <div>
    ${logoImg()}
    <div class="sub">Atelier 3 — Système de Production</div>
  </div>
  <div style="text-align:right;">
    <div style="font-size:7pt;color:#6b7280;">Date : ${new Date(d.created_at).toLocaleDateString('fr-FR')}</div>
    <div style="font-size:7pt;color:#6b7280;">Demandeur : ${d.demandeur_nom||'—'}</div>
  </div>
</div>

<div class="banner">📝 Demande de Fabrication</div>
<div class="df-num">${d.numero_df}</div>
<div class="statut-badge"><span class="badge">${labelStatut}</span></div>

<div class="grid">
  <div class="sec">
    <div class="sec-h">Commande</div>
    <div class="sec-b">
      <div class="row"><span class="lbl">BC NAI</span><span class="val">${d.numero_bc||'—'}</span></div>
      <div class="row"><span class="lbl">Réf. client</span><span class="val">${d.reference_client||'—'}</span></div>
      <div class="row"><span class="lbl">Article</span><span class="val">${d.article_code||'—'} — ${d.article_nom||'—'}</span></div>
      <div class="row"><span class="lbl">Qté (pces)</span><span class="val">${d.quantite_pieces>0?parseFloat(d.quantite_pieces).toLocaleString('fr-FR')+' pcs':'—'}</span></div>
      <div class="row"><span class="lbl">Qté (poids)</span><span class="val">${qte_totale.toFixed(1)} kg</span></div>
      <div class="row"><span class="lbl">Nb articles</span><span class="val">${bc_lignes.length > 0 ? bc_lignes.length+' article(s)' : '1 article'}</span></div>
      <div class="row"><span class="lbl">Livraison</span><span class="val">${d.date_livraison_souhaitee ? new Date(d.date_livraison_souhaitee).toLocaleDateString('fr-FR') : '—'}</span></div>
      <div class="row"><span class="lbl">Adresse</span><span class="val">${d.adresse_livraison||'—'}</span></div>
      <div class="row"><span class="lbl">Total TTC</span><span class="val">${total_ttc.toLocaleString('fr-FR')} FCFA</span></div>
    </div>
  </div>
  <div class="sec">
    <div class="sec-h">Client</div>
    <div class="sec-b">
      <div class="row"><span class="lbl">Nom</span><span class="val">${d.client_nom||'—'}</span></div>
      ${d.telephone ? `<div class="row"><span class="lbl">Tél</span><span class="val">${d.telephone}</span></div>` : ''}
      <div class="row"><span class="lbl">Livraison</span><span class="val">${d.date_livraison_souhaitee?new Date(d.date_livraison_souhaitee).toLocaleDateString('fr-FR'):'—'}</span></div>
      <div class="row"><span class="lbl">Priorité</span><span class="val">${'⭐'.repeat(d.priorite||1)}</span></div>
    </div>
  </div>
</div>

${d.quantite_pieces>0?`<div class="qte-big" style="font-size:14pt;">${parseFloat(d.quantite_pieces).toLocaleString("fr-FR")} pcs</div><div class="qte-lbl">QUANTITÉ EN PIÈCES</div>`:''}
<div class="qte-big">${qte_totale.toFixed(1)} kg</div>
<div class="qte-lbl">QUANTITÉ EN KG</div>

${lignes_html}
${d.description ? `<div class="specs"><strong>Spécifications :</strong> ${d.description}</div>` : ''}

${d.numero_of ? `
<div class="of-link">
  <div style="font-size:7pt;color:#6b7280;margin-bottom:2px;">Ordre de fabrication généré</div>
  <div class="of-num">→ ${d.numero_of}</div>
  ${d.valideur_nom ? `<div style="font-size:7pt;color:#6b7280;">Validé par : ${d.valideur_nom} — ${d.validee_at?new Date(d.validee_at).toLocaleDateString('fr-FR'):'—'}</div>` : ''}
</div>
` : `
<div style="background:#fef3c7;border:1px solid #fde68a;border-radius:4px;padding:6px;text-align:center;font-size:8pt;color:#92400e;margin:6px 0;">
  ⏳ En attente de validation par la Direction
</div>
`}

<div class="qr-wrap">
  <img src="${qr_img}" alt="QR" width="100" height="100"/>
  <div style="font-size:6pt;color:#9ca3af;margin-top:2px;">${d.numero_df}</div>
</div>

<div class="sigs">
  <div class="sig-box">
    <div class="sig-title">Demandeur</div>
    <div class="sig-name">${d.demandeur_nom||'—'}</div>
    <div class="sig-line">Signature</div>
  </div>
  <div class="sig-box">
    <div class="sig-title">Direction / Validation</div>
    <div class="sig-name">${d.valideur_nom||'À signer'}</div>
    <div class="sig-line">Signature</div>
  </div>
</div>

<div class="footer">
  Généré le ${new Date().toLocaleString('fr-FR')} · NAIdo — SOPHOPSY pour NAI
</div>

<script>window.onload=()=>setTimeout(()=>window.print(),800);</script>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.send(html);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/df/:id — modifier une DF
router.put('/:id', auth, async (req, res) => {
  try {
    const { quantite_demandee, description, specifications, date_livraison_souhaitee, priorite } = req.body;
    const { rows } = await db.query(`
      UPDATE demandes_fabrication SET
        quantite_demandee = COALESCE($1, quantite_demandee),
        description = COALESCE($2, description),
        specifications = COALESCE($3, specifications),
        date_livraison_souhaitee = COALESCE($4, date_livraison_souhaitee),
        priorite = COALESCE($5, priorite),
        updated_at = NOW()
      WHERE id=$6 AND statut='en_attente'
      RETURNING *
    `, [quantite_demandee||null, description||null, specifications||null,
        date_livraison_souhaitee||null, priorite||null, req.params.id]);
    if (!rows.length) return res.status(400).json({ error: 'DF introuvable ou déjà validée' });
    res.json(rows[0]);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/df/:id/annuler — annulation par le commercial
router.put('/:id/annuler', auth, async (req, res) => {
  try {
    const { motif } = req.body;
    if (!motif) return res.status(400).json({ error: 'Motif requis' });
    const { rows } = await db.query(`
      UPDATE demandes_fabrication 
      SET statut='annulee', motif_refus=$1, validee_par=$2, validee_at=NOW(), updated_at=NOW()
      WHERE id=$3 RETURNING *
    `, ['[Annulé par commercial] ' + motif, req.user.id, req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'DF introuvable' });
    res.json(rows[0]);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/df/:id/demander-annulation
router.put('/:id/demander-annulation', auth, async (req, res) => {
  try {
    const { motif } = req.body;
    if (!motif) return res.status(400).json({ error: 'Motif requis' });
    const { rows } = await db.query(`
      UPDATE demandes_fabrication 
      SET statut='annulation_demandee', motif_refus=$1, updated_at=NOW()
      WHERE id=$2 RETURNING *
    `, ['[Annulation demandée] ' + motif, req.params.id]);
    res.json(rows[0]);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/df/:id/valider-annulation — Direction approuve/refuse l'annulation
router.put('/:id/valider-annulation', auth, async (req, res) => {
  try {
    const { accepter } = req.body;
    const nouveau_statut = accepter ? 'annulee' : 'en_attente';
    const { rows } = await db.query(`
      UPDATE demandes_fabrication 
      SET statut=$1, validee_par=$2, validee_at=NOW(), updated_at=NOW()
      WHERE id=$3 RETURNING *
    `, [nouveau_statut, req.user.id, req.params.id]);
    res.json(rows[0]);
  } catch(e) { res.status(500).json({ error: e.message }); }
});
