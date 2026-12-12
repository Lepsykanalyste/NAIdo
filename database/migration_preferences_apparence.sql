-- NAIdo - Réglages d'apparence et d'animations : personnels (synchronisés) et administrateur. Additif : aucune table existante modifiée.
CREATE TABLE IF NOT EXISTS preferences_apparence (
    user_id text PRIMARY KEY,
    reglages jsonb NOT NULL DEFAULT '{}'::jsonb,
    updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS parametres_apparence (
    id text PRIMARY KEY DEFAULT 'global',
    reglages jsonb NOT NULL DEFAULT '{}'::jsonb,
    updated_at timestamp with time zone DEFAULT now()
);

SELECT 'preferences_apparence et parametres_apparence : OK' AS statut;
