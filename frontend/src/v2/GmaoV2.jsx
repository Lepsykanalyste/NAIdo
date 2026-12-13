import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const TYPE = { urgence: '#dc2626', preventif: '#0369a1', correctif: '#6b7280' };
const STATUT = { ouvert: '#0369a1', en_cours: '#d97706', attente_pieces: '#7c3aed', termine: '#15803d', annule: '#6b7280' };

// Vue V2 GMAO : indicateurs du tableau de bord et ordres de travail.
// Création, affectation, clôture, plans, pièces, énergie et pannes restent dans la gestion avancée.
export default function GmaoV2({ onAvance }) {
  const [dash, setDash] = useState(null);
  const [ots, setOts] = useState([]);
  const [erreur, setErreur] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [type, setType] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [d, o] = await Promise.all([
          axios.get('/api/gmao/dashboard'),
          axios.get('/api/gmao/ots'),
        ]);
        setDash(d.data || {});
        setOts(Array.isArray(o.data) ? o.data : []);
      } catch {
        setErreur(true);
      }
    })();
  }, []);

  const visibles = useMemo(() => ots.filter(o => {
    if (type && o.type_ot !== type) return false;
    if (!recherche) return true;
    return `${o.numero_ot || ''} ${o.titre || ''} ${o.equipement_code || ''} ${o.equipement_designation || ''}`.toLowerCase().includes(recherche.toLowerCase());
  }), [ots, type, recherche]);

  const indicateurs = dash ? [
    ['Équipements en service', dash.equipements_en_service, '#15803d'],
    ['Équipements en panne', dash.equipements_en_panne, dash.equipements_en_panne > 0 ? '#dc2626' : '#15803d'],
    ['Équipements en maintenance', dash.equipements_maintenance, '#d97706'],
    ['OT ouverts', dash.ot_ouverts, '#0369a1'],
    ['OT urgents', dash.ot_urgents, dash.ot_urgents > 0 ? '#dc2626' : '#15803d'],
    ['OT en attente de pièces', dash.ot_attente_pieces, dash.ot_attente_pieces > 0 ? '#7c3aed' : '#15803d'],
    ['Maintenances à planifier', dash.maintenances_a_planifier, dash.maintenances_a_planifier > 0 ? '#d97706' : '#15803d'],
    ['Pièces en alerte', dash.pieces_en_alerte, dash.pieces_en_alerte > 0 ? '#dc2626' : '#15803d'],
  ] : [];

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">GMAO et maintenance</h1>
          <p className="v2-assist-sous">Équipements, ordres de travail et disponibilité des machines.</p>
        </div>
        <button type="button" className="v2-btn" onClick={onAvance}>Gestion avancée (OT, plans, pièces, énergie)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Données GMAO indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        {indicateurs.map(([libelle, valeur, couleur]) => (
          <div key={libelle} className="v2-stat" style={{ borderTopColor: couleur }}>
            <div className="v2-stat-libelle">{libelle}</div>
            <div className="v2-stat-valeur">{valeur ?? '—'}</div>
          </div>
        ))}
      </div>

      <div className="v2-filtres">
        <input className="v2-champ" type="search" value={recherche} onChange={e => setRecherche(e.target.value)}
          placeholder="Rechercher un OT, un équipement, un titre" aria-label="Rechercher un ordre de travail" />
        <div className="v2-chips-periode" role="group" aria-label="Filtrer par type">
          {[['', 'Tous'], ['urgence', 'Urgence'], ['preventif', 'Préventif'], ['correctif', 'Correctif']].map(([id, label]) => (
            <button key={id || 'tous'} type="button" aria-pressed={type === id}
              className={'v2-chip' + (type === id ? ' v2-chip--actif' : '')} onClick={() => setType(id)}>{label}</button>
          ))}
        </div>
      </div>

      {!erreur && ots.length === 0 && <p className="v2-msg">Aucun ordre de travail pour l’instant.</p>}
      {!erreur && ots.length > 0 && visibles.length === 0 && <p className="v2-msg">Aucun OT ne correspond au filtre.</p>}

      <div className="v2-stock-grille">
        {visibles.map(o => (
          <article key={o.id} className="v2-bloc v2-stock-carte" style={{ boxShadow: `inset 4px 0 0 ${TYPE[o.type_ot] || '#6b7280'}, 0 2px 10px #223a5312` }}>
            <header className="v2-stock-carte-tete">
              <div>
                <span className="v2-stock-code">{o.numero_ot}</span>
                <b>{o.titre || '—'}</b>
              </div>
              <span className="v2-pill" style={{ color: STATUT[o.statut] || '#6b7280' }}>{o.statut || '—'}</span>
            </header>
            <div className="v2-stock-meta">
              <span>Équipement : {o.equipement_code || '—'}{o.equipement_designation ? ` · ${o.equipement_designation}` : ''}</span>
              <span>Type : {o.type_ot || '—'} · Priorité : {o.priorite || '—'}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
