const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { auth, role } = require('../middleware/auth');

// GET /api/kpi/trs — TRS par machine et date
router.get('/trs', auth, async (req, res) => {
  try {
    const { date_debut, date_fin, machine_id } = req.query;
    let query = 'SELECT * FROM vue_trs WHERE 1=1';
    const params = [];
    if (date_debut) { params.push(date_debut); query += ` AND date_session >= $${params.length}`; }
    if (date_fin)   { params.push(date_fin);   query += ` AND date_session <= $${params.length}`; }
    if (machine_id) { params.push(machine_id); query += ` AND machine_id = $${params.length}`; }
    query += ' ORDER BY date_session DESC, machine_code';
    const { rows } = await db.query(query, params);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/kpi/dashboard — Données tableau de bord temps réel
router.get('/dashboard', auth, async (req, res) => {
  try {
    // Sessions actives
    const sessions = await db.query(`
      SELECT COUNT(*) AS sessions_actives FROM sessions_production
      WHERE statut='en_cours' AND date_session=CURRENT_DATE
    `);

    // Production du jour
    const prod = await db.query(`
      SELECT COALESCE(SUM(poids_net_kg),0) AS poids_net_total,
             COALESCE(SUM(poids_dechets_kg),0) AS poids_dechets_total,
             COUNT(*) AS nb_tickets
      FROM tickets_production WHERE DATE(created_at)=CURRENT_DATE
    `);

    // TRS moyen du jour
    const trs = await db.query(`
      SELECT ROUND(AVG(trs_pct),2) AS trs_moyen,
             ROUND(AVG(taux_rebus_pct),2) AS rebus_moyen
      FROM vue_trs WHERE date_session=CURRENT_DATE
    `);

    // Arrêts actifs
    const arrets = await db.query(`
      SELECT COUNT(*) AS arrets_actifs FROM arrêts_machine
      WHERE statut='en_cours'
    `);

    // Alertes rebus > 5%
    const alertes = await db.query(`
      SELECT machine_code, taux_rebus_pct FROM vue_trs
      WHERE date_session=CURRENT_DATE AND taux_rebus_pct > 5
    `);

    res.json({
      sessions_actives: parseInt(sessions.rows[0].sessions_actives),
      poids_net_total: parseFloat(prod.rows[0].poids_net_total),
      poids_dechets_total: parseFloat(prod.rows[0].poids_dechets_total),
      nb_tickets: parseInt(prod.rows[0].nb_tickets),
      trs_moyen: parseFloat(trs.rows[0].trs_moyen) || 0,
      rebus_moyen: parseFloat(trs.rows[0].rebus_moyen) || 0,
      arrets_actifs: parseInt(arrets.rows[0].arrets_actifs),
      alertes_rebus: alertes.rows
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/kpi/rebus — Taux de rebus par machine/article/équipe
router.get('/rebus', auth, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT m.code AS machine, m.nom AS machine_nom,
             a.code AS article, a.designation AS article_nom,
             sh.nom AS shift,
             ROUND(SUM(tp.poids_dechets_kg) / NULLIF(SUM(tp.poids_net_kg),0)*100,2) AS taux_rebus_pct,
             SUM(tp.poids_dechets_kg) AS total_dechets_kg,
             SUM(tp.poids_net_kg) AS total_produit_kg
      FROM tickets_production tp
      JOIN machines m ON m.id = tp.machine_id
      JOIN ordres_fabrication o ON o.id = tp.of_id
      JOIN articles a ON a.id = o.article_id
      JOIN sessions_production sp ON sp.id = tp.session_id
      JOIN shifts sh ON sh.id = sp.shift_id
      WHERE DATE(tp.created_at) >= CURRENT_DATE - INTERVAL '7 days'
      GROUP BY m.code, m.nom, a.code, a.designation, sh.nom
      ORDER BY taux_rebus_pct DESC
    `);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/kpi/series?jours=30 — Séries journalières en lecture seule (courbes du tableau de bord)
router.get('/series', auth, async (req, res) => {
  try {
    const jours = Math.min(Math.max(parseInt(req.query.jours, 10) || 30, 1), 366);
    const trs = await db.query(`
      SELECT date_session::date AS jour,
             ROUND(AVG(trs_pct),2) AS trs_moyen,
             ROUND(AVG(taux_rebus_pct),2) AS rebus_moyen
      FROM vue_trs
      WHERE date_session >= CURRENT_DATE - ($1::int - 1)
      GROUP BY date_session::date
      ORDER BY jour
    `, [jours]);
    const prod = await db.query(`
      SELECT DATE(created_at) AS jour,
             COALESCE(SUM(poids_net_kg),0) AS poids_net_kg,
             COALESCE(SUM(poids_dechets_kg),0) AS poids_dechets_kg
      FROM tickets_production
      WHERE created_at >= CURRENT_DATE - ($1::int - 1)
      GROUP BY DATE(created_at)
      ORDER BY jour
    `, [jours]);
    const nc = await db.query(`
      SELECT DATE(created_at) AS jour, COUNT(*)::int AS nb
      FROM non_conformites
      WHERE created_at >= CURRENT_DATE - ($1::int - 1)
      GROUP BY DATE(created_at)
      ORDER BY jour
    `, [jours]);
    const depenses = await db.query(`
      SELECT date_commande::date AS jour, COALESCE(SUM(montant_ttc),0) AS montant_ttc
      FROM commandes_achat
      WHERE date_commande::date >= CURRENT_DATE - ($1::int - 1) AND statut <> 'annule'
      GROUP BY date_commande::date
      ORDER BY jour
    `, [jours]);
    // OF en cours, OF en retard et pannes reconstruits à partir des dates enregistrées
    // (pas d'historique de statut : un OF annulé est exclu, les dates de fin manquantes comptent comme ouvertes).
    const of = await db.query(`
      WITH jours AS (
        SELECT generate_series(CURRENT_DATE - ($1::int - 1), CURRENT_DATE, interval '1 day')::date AS jour
      )
      SELECT j.jour,
        (SELECT COUNT(*) FROM ordres_fabrication o
          WHERE o.statut <> 'annule' AND o.date_debut_reel IS NOT NULL
            AND o.date_debut_reel::date <= j.jour
            AND (o.date_fin_reel IS NULL OR o.date_fin_reel::date >= j.jour))::int AS of_en_cours,
        (SELECT COUNT(*) FROM ordres_fabrication o
          WHERE o.statut <> 'annule' AND o.date_livraison_prevue < j.jour
            AND o.created_at::date <= j.jour
            AND (o.date_fin_reel IS NULL OR o.date_fin_reel::date > j.jour))::int AS of_en_retard,
        (SELECT COUNT(*) FROM historique_pannes h WHERE h.date_panne::date = j.jour)::int AS pannes
      FROM jours j
      ORDER BY j.jour
    `, [jours]);

    // Stock minimum : une photo du jour est enregistrée à chaque consultation (table snapshots_stock_mini).
    // Si la table n'existe pas encore (migration non appliquée), la courbe est simplement absente.
    let stockMini = [];
    try {
      await db.query(`
        INSERT INTO snapshots_stock_mini (jour, nb_sous_mini, maj_at)
        SELECT CURRENT_DATE, COUNT(*)::int, now() FROM (
          SELECT a.id
          FROM articles a LEFT JOIN stock_articles sa ON sa.article_id = a.id
          WHERE a.actif = true AND COALESCE(a.stock_mini, 0) > 0
          GROUP BY a.id, a.stock_mini
          HAVING COALESCE(SUM(sa.qte_disponible), 0) < a.stock_mini
        ) sous
        ON CONFLICT (jour) DO UPDATE SET nb_sous_mini = EXCLUDED.nb_sous_mini, maj_at = now()
      `);
      const s = await db.query(`
        SELECT jour, nb_sous_mini FROM snapshots_stock_mini
        WHERE jour >= CURRENT_DATE - ($1::int - 1) ORDER BY jour
      `, [jours]);
      stockMini = s.rows;
    } catch (e) {
      stockMini = [];
    }

    // Dates renvoyées en texte AAAA-MM-JJ (évite les dates JavaScript mal interprétées côté navigateur).
    const aujourdhui = await db.query(`SELECT to_char(CURRENT_DATE, 'YYYY-MM-DD') AS d`);
    const p2 = (n) => String(n).padStart(2, '0');
    const enTexte = (lignes) => lignes.map(r => ({
      ...r,
      jour: r.jour instanceof Date
        ? `${r.jour.getFullYear()}-${p2(r.jour.getMonth() + 1)}-${p2(r.jour.getDate())}`
        : String(r.jour).slice(0, 10),
    }));

    res.json({
      jours, aujourdhui: aujourdhui.rows[0].d,
      trs: enTexte(trs.rows), production: enTexte(prod.rows),
      non_conformites: enTexte(nc.rows), depenses: enTexte(depenses.rows), of: enTexte(of.rows),
      stock_mini: enTexte(stockMini),
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
