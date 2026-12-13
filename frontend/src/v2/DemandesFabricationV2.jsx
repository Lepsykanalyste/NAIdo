import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const STATUTS = [
  ['', 'Toutes'], ['en_attente', 'En attente'], ['validee', 'Validées → OF'], ['refusee', 'Refusées'], ['annulee', 'Annulées'], ['annulation_demandee', 'Annulation demandée'],
];
const LIBELLE = { en_attente: 'En attente', validee: 'Validée → OF', refusee: 'Refusée', annulee: 'Annulée', annulation_demandee: 'Annulation en attente' };
const COULEUR = { en_attente: '#d97706', validee: '#15803d', refusee: '#dc2626', annulee: '#6b7280', annulation_demandee: '#dc2626' };

// Vue V2 des demandes de fabrication : indicateurs, recherche, filtres et cartes.
// Validation, refus, modification de quantité (avec observation) et annulation restent dans la gestion avancée.
export default function DemandesFabricationV2({ onAvance }) {
  const [dfs, setDfs] = useState([]);
  const [erreur, setErreur] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [statut, setStatut] = useState('');

  const charger = async () => {
    try {
      const { data } = await axios.get('/api/df');
      setDfs(Array.isArray(data) ? data : []);
      setErreur(false);
    } catch {
      setErreur(true);
    }
  };
  useEffect(() => { charger(); }, []);

  const compte = (s) => dfs.filter(d => d.statut === s).length;

  const visibles = useMemo(() => dfs.filter(d => {
    if (statut && d.statut !== statut) return false;
    if (!recherche) return true;
    return `${d.numero_df || ''} ${d.article_nom || ''} ${d.client_nom || ''}`.toLowerCase().includes(recherche.toLowerCase());
  }), [dfs, statut, recherche]);

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Demandes de fabrication</h1>
          <p className="v2-assist-sous">Demandes issues des bons de commande, en attente de validation par la direction.</p>
        </div>
        <button type="button" className="v2-btn" onClick={onAvance}>Validation, refus et modification (gestion avancée)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Demandes de fabrication indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        <div className={'v2-stat' + (compte('en_attente') > 0 ? ' v2-stat--alerte' : '')} style={{ borderTopColor: '#d97706' }}>
          <div className="v2-stat-libelle">En attente</div>
          <div className="v2-stat-valeur">{compte('en_attente')}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#15803d' }}>
          <div className="v2-stat-libelle">Validées → OF</div>
          <div className="v2-stat-valeur">{compte('validee')}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#dc2626' }}>
          <div className="v2-stat-libelle">Refusées</div>
          <div className="v2-stat-valeur">{compte('refusee')}</div>
        </div>
      </div>

      <div className="v2-filtres">
        <input className="v2-champ" type="search" value={recherche} onChange={e => setRecherche(e.target.value)}
          placeholder="Rechercher une DF, un article, un client" aria-label="Rechercher une demande de fabrication" />
        <div className="v2-chips-periode" role="group" aria-label="Filtrer par statut">
          {STATUTS.map(([id, label]) => (
            <button key={id || 'toutes'} type="button" aria-pressed={statut === id}
              className={'v2-chip' + (statut === id ? ' v2-chip--actif' : '')} onClick={() => setStatut(id)}>{label}</button>
          ))}
        </div>
      </div>

      {!erreur && dfs.length === 0 && <p className="v2-msg">Aucune demande de fabrication pour l’instant.</p>}
      {!erreur && dfs.length > 0 && visibles.length === 0 && <p className="v2-msg">Aucune demande ne correspond au filtre.</p>}

      <div className="v2-stock-grille">
        {visibles.map(d => {
          const kg = parseFloat(d.quantite_totale_kg || d.quantite_demandee || 0);
          const pcs = parseFloat(d.quantite_pieces || 0);
          return (
            <article key={d.id} className="v2-bloc v2-stock-carte" style={{ boxShadow: `inset 4px 0 0 ${COULEUR[d.statut] || '#6b7280'}, 0 2px 10px #223a5312` }}>
              <header className="v2-stock-carte-tete">
                <div>
                  <span className="v2-stock-code">{d.numero_df}</span>
                  <b>{d.article_nom || '—'}</b>
                </div>
                <span className="v2-pill" style={{ color: COULEUR[d.statut] || '#6b7280' }}>{LIBELLE[d.statut] || d.statut}</span>
              </header>
              <div className="v2-stock-quantite" style={{ fontSize: 20 }}>
                {kg.toFixed(1)} <small>kg</small>
                {pcs > 0 && <small> · {pcs.toLocaleString('fr-FR')} pcs</small>}
              </div>
              <div className="v2-stock-meta">
                <span>Client : {d.client_nom || '—'}</span>
                <span>Livraison souhaitée : {d.date_livraison_souhaitee ? new Date(d.date_livraison_souhaitee).toLocaleDateString('fr-FR') : '—'}</span>
                <span>Priorité : {'★'.repeat(Math.max(1, Number(d.priorite) || 1))}</span>
                {d.numero_bc && <span>BC : {d.numero_bc}</span>}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
