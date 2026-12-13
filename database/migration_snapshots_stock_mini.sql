-- Migration : historique quotidien des articles sous leur stock mini (courbe du tableau de bord).
-- Idempotente : peut être relancée sans risque. Ne modifie aucune donnée existante.
CREATE TABLE IF NOT EXISTS snapshots_stock_mini (
  jour         date PRIMARY KEY,
  nb_sous_mini integer NOT NULL DEFAULT 0,
  maj_at       timestamptz NOT NULL DEFAULT now()
);
