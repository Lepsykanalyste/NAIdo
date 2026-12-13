import { useEffect, useState } from 'react';
import axios from 'axios';

const TABS = [
  ['nc', 'Non-conformités'], ['processus', 'Processus'], ['documents', 'Documents'], ['audits', 'Audits'],
  ['risques', 'Risques'], ['indicateurs', 'Indicateurs'], ['sst', 'Sécurité (SST)'], ['habilitations', 'Habilitations'],
];

// Vue V2 QHSE : indicateurs du tableau de bord QHSE et liste des non-conformités.
// Les autres onglets (documents, audits, risques, SST, habilitations) restent dans la gestion avancée.
export default function QhseV2({ onAvance, onOnglet }) {
  const [dash, setDash] = useState(null);
  const [ncs, setNcs] = useState([]);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [d, n] = await Promise.all([
          axios.get('/api/qhse/dashboard'),
          axios.get('/api/qhse/nc'),
        ]);
        setDash(d.data || {});
        setNcs(Array.isArray(n.data) ? n.data : []);
      } catch {
        setErreur(true);
      }
    })();
  }, []);

  const k = (v) => (v === undefined || v === null ? '—' : v);
  const indicateurs = dash ? [
    ['Non-conformités ouvertes', dash.nc_ouvertes, dash.nc_ouvertes > 0 ? '#dc2626' : '#15803d'],
    ['NC critiques', dash.nc_critiques, dash.nc_critiques > 0 ? '#dc2626' : '#15803d'],
    ['Audits planifiés', dash.audits_planifies, '#0369a1'],
    ['Risques élevés', dash.risques_eleves, dash.risques_eleves > 0 ? '#d97706' : '#15803d'],
    ['Habilitations à renouveler', dash.habilitations_expiration, dash.habilitations_expiration > 0 ? '#d97706' : '#15803d'],
    ['Accidents (année)', dash.accidents_annee, dash.accidents_annee > 0 ? '#dc2626' : '#15803d'],
    ['Documents à réviser', dash.docs_revision, dash.docs_revision > 0 ? '#d97706' : '#15803d'],
    ['Processus', dash.nb_processus, '#6d28d9'],
  ] : [];

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">QHSE</h1>
          <p className="v2-assist-sous">Qualité, hygiène, sécurité et environnement : suivi des non-conformités et des indicateurs.</p>
        </div>
        <button type="button" className="v2-btn" onClick={onAvance}>Gestion avancée (tous les onglets)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Données QHSE indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        {indicateurs.map(([libelle, valeur, couleur]) => (
          <div key={libelle} className="v2-stat" style={{ borderTopColor: couleur }}>
            <div className="v2-stat-libelle">{libelle}</div>
            <div className="v2-stat-valeur">{k(valeur)}</div>
          </div>
        ))}
      </div>

      <div className="v2-chips-periode" role="group" aria-label="Onglets QHSE">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" className="v2-chip" onClick={() => onOnglet ? onOnglet(id) : onAvance()}>{label}</button>
        ))}
      </div>

      {!erreur && ncs.length === 0 && <p className="v2-msg">Aucune non-conformité enregistrée.</p>}

      <div className="v2-stock-grille">
        {ncs.map(n => {
          const grave = n.gravite === 'critique' || n.gravite === 'majeure';
          return (
            <article key={n.id} className="v2-bloc v2-stock-carte" style={{ boxShadow: `inset 4px 0 0 ${grave ? '#dc2626' : '#d97706'}, 0 2px 10px #223a5312` }}>
              <header className="v2-stock-carte-tete">
                <div>
                  <span className="v2-stock-code">{n.numero_nc}</span>
                  <b>{n.titre || '—'}</b>
                </div>
                <span className="v2-pill">{n.statut || '—'}</span>
              </header>
              <div className="v2-stock-meta">
                <span>Gravité : {n.gravite || '—'}</span>
                <span>Date : {n.created_at ? new Date(n.created_at).toLocaleDateString('fr-FR') : '—'}</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
