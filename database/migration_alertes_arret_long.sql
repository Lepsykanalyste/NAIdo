-- Corrige verifier_alertes() : la verification des alertes echouait (uuid = text) et ne creait aucune alerte
CREATE OR REPLACE FUNCTION public.verifier_alertes()
 RETURNS void
 LANGUAGE plpgsql
AS $function$
DECLARE
  seuil_rebus NUMERIC;
  seuil_trs NUMERIC;
  seuil_arret NUMERIC;
BEGIN
  SELECT seuil INTO seuil_rebus FROM config_alertes WHERE type='rebus_eleve' AND actif=true;
  SELECT seuil INTO seuil_trs FROM config_alertes WHERE type='trs_bas' AND actif=true;
  SELECT seuil INTO seuil_arret FROM config_alertes WHERE type='arret_long' AND actif=true;

  -- Alertes rebus élevé
  INSERT INTO alertes (type, machine_id, message, valeur_declenchante, seuil)
  SELECT 'rebus_eleve', machine_id,
    'Taux de rebus élevé sur ' || machine_code || ' : ' || taux_rebus_pct || '%',
    taux_rebus_pct, seuil_rebus
  FROM vue_trs
  WHERE date_session = CURRENT_DATE
    AND taux_rebus_pct > seuil_rebus
    AND machine_id NOT IN (
      SELECT machine_id FROM alertes
      WHERE type='rebus_eleve' AND DATE(created_at)=CURRENT_DATE
    );

  -- Alertes TRS bas
  INSERT INTO alertes (type, machine_id, message, valeur_declenchante, seuil)
  SELECT 'trs_bas', machine_id,
    'TRS bas sur ' || machine_code || ' : ' || trs_pct || '%',
    trs_pct, seuil_trs
  FROM vue_trs
  WHERE date_session = CURRENT_DATE
    AND trs_pct < seuil_trs AND trs_pct > 0
    AND machine_id NOT IN (
      SELECT machine_id FROM alertes
      WHERE type='trs_bas' AND DATE(created_at)=CURRENT_DATE
    );

  -- Alertes arrêts longs
  INSERT INTO alertes (type, machine_id, message, valeur_declenchante, seuil)
  SELECT 'arret_long', am.machine_id,
    'Arrêt long en cours : ' || EXTRACT(EPOCH FROM (NOW() - am.heure_debut))/60 || ' min',
    EXTRACT(EPOCH FROM (NOW() - am.heure_debut))/60,
    seuil_arret
  FROM arrêts_machine am
  WHERE am.statut = 'en_cours'
    AND EXTRACT(EPOCH FROM (NOW() - am.heure_debut))/60 > seuil_arret
    AND NOT EXISTS (
      -- une seule alerte par arret : aucune deja creee pour cette machine depuis le debut de l'arret
      SELECT 1 FROM alertes al WHERE al.type='arret_long' AND al.machine_id = am.machine_id AND al.created_at >= am.heure_debut
    );
END;
$function$;
