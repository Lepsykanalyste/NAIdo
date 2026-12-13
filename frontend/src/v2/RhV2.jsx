import { useEffect, useState } from 'react';
import axios from 'axios';

// Vue V2 RH : effectifs, congés et contrats. La masse salariale, les bulletins de paie et les
// fiches individuelles ne sont pas affichés ici : ils restent dans la gestion avancée.
export default function RhV2({ onAvance }) {
  const [dash, setDash] = useState(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    axios.get('/api/rh/dashboard')
      .then(({ data }) => setDash(data || {}))
      .catch(() => setErreur(true));
  }, []);

  const indicateurs = dash ? [
    ['Employés', dash.nb_employes, '#0369a1'],
    ['Hommes', dash.nb_hommes, '#1d4ed8'],
    ['Femmes', dash.nb_femmes, '#db2777'],
    ['CDI', dash.nb_cdi, '#15803d'],
    ['CDD', dash.nb_cdd, '#d97706'],
    ['Congés en attente', dash.conges_en_attente, dash.conges_en_attente > 0 ? '#d97706' : '#15803d'],
    ['Contrats à échéance', dash.contrats_expiration, dash.contrats_expiration > 0 ? '#dc2626' : '#15803d'],
  ] : [];

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Ressources humaines</h1>
          <p className="v2-assist-sous">Effectifs, congés et contrats.</p>
        </div>
        <button type="button" className="v2-btn" onClick={onAvance}>Gestion avancée (employés, contrats, congés, paie)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Données RH indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        {indicateurs.map(([libelle, valeur, couleur]) => (
          <div key={libelle} className="v2-stat" style={{ borderTopColor: couleur }}>
            <div className="v2-stat-libelle">{libelle}</div>
            <div className="v2-stat-valeur">{valeur ?? '—'}</div>
          </div>
        ))}
      </div>

      <div className="v2-bloc">
        <p className="v2-assist-sous" style={{ margin: 0 }}>
          Les données individuelles (fiches, contrats détaillés, congés à valider, bulletins de paie) sont dans la gestion avancée, qui reste protégée par les mêmes droits qu’aujourd’hui.
        </p>
      </div>
    </div>
  );
}
