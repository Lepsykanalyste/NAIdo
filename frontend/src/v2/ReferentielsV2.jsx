import { useEffect, useState } from 'react';
import axios from 'axios';

const ONGLETS = [
  ['familles', 'Familles', 'referentiels/familles'],
  ['groupes', 'Groupes de matières', 'referentiels/groupes'],
  ['unites', 'Unités de mesure', 'referentiels/unites'],
  ['ateliers', 'Ateliers', 'ateliers'],
];

// Vue V2 des référentiels : consultation des familles, groupes, unités et ateliers.
// Création et modification restent dans la gestion avancée.
export default function ReferentielsV2({ onAvance }) {
  const [onglet, setOnglet] = useState('familles');
  const [donnees, setDonnees] = useState({});
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    Promise.all(ONGLETS.map(([id, , url]) => axios.get(`/api/${url}`).then(r => [id, Array.isArray(r.data) ? r.data : []])))
      .then(paires => setDonnees(Object.fromEntries(paires)))
      .catch(() => setErreur(true));
  }, []);

  const liste = donnees[onglet] || [];

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Référentiels</h1>
          <p className="v2-assist-sous">Familles, groupes de matières, unités et ateliers utilisés dans toute l’application.</p>
        </div>
        <button type="button" className="v2-btn v2-btn--ok" onClick={onAvance}>Ajouter ou modifier (gestion avancée)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Référentiels indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        {ONGLETS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={onglet === id} onClick={() => setOnglet(id)}
            className={'v2-stat v2-stat--clic' + (onglet === id ? ' v2-chip--actif' : '')} style={{ borderTopColor: '#087eaf', textAlign: 'left' }}>
            <div className="v2-stat-libelle">{label}</div>
            <div className="v2-stat-valeur">{donnees[id] ? donnees[id].length : '—'}</div>
          </button>
        ))}
      </div>

      {!erreur && donnees[onglet] && liste.length === 0 && <p className="v2-msg">Aucune entrée dans ce référentiel.</p>}

      <div className="v2-stock-grille">
        {liste.map((r, i) => (
          <article key={r.id || i} className="v2-bloc v2-stock-carte" style={{ boxShadow: 'inset 4px 0 0 #087eaf, 0 2px 10px #223a5312' }}>
            <header className="v2-stock-carte-tete">
              <div>
                <span className="v2-stock-code">{r.code || '—'}</span>
                <b>{r.libelle || r.nom || '—'}</b>
              </div>
              {r.type && <span className="v2-pill">{r.type}</span>}
            </header>
            <div className="v2-stock-meta">
              {r.famille_libelle && <span>Famille : {r.famille_libelle}</span>}
              {r.localisation && <span>Localisation : {r.localisation}</span>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
