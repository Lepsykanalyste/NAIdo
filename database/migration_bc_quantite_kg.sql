-- Corrige les BC dont les kg valaient le poids d'une seule piece (ou etaient vides), et le texte des DF issues de ces BC
BEGIN;
UPDATE bc_lignes bl SET quantite_kg = ROUND((bl.quantite_pieces * a.poids_theorique_kg)::numeric, 3)
  FROM articles a
 WHERE a.id = bl.article_id AND bl.quantite_pieces > 1 AND a.poids_theorique_kg > 0
   AND (bl.quantite_kg IS NULL OR bl.quantite_kg <= a.poids_theorique_kg);

UPDATE bons_commande b SET quantite = x.kg
  FROM (SELECT bc_id, SUM(quantite_kg) AS kg FROM bc_lignes GROUP BY bc_id) x
 WHERE x.bc_id = b.id AND x.kg > 0 AND b.quantite IS DISTINCT FROM x.kg
   AND b.quantite_pieces > 1 AND (b.quantite IS NULL OR b.quantite < 1);

UPDATE demandes_fabrication d
   SET description = regexp_replace(d.description,
         'Quantité BC : 0[.,][0-9]+( (kg|pcs))? ; quantité à fabriquer : ([0-9]+)( (kg|pcs))?',
         'Quantité BC : ' || x.pcs || ' pcs ; quantité à fabriquer : \3 pcs')
  FROM (SELECT bc_id, article_id, SUM(quantite_pieces)::bigint AS pcs FROM bc_lignes GROUP BY bc_id, article_id) x
 WHERE x.bc_id = d.bc_id AND x.article_id = d.article_id AND x.pcs > 0
   AND d.description ~ 'Quantité BC : 0[.,]';
COMMIT;
