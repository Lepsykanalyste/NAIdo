import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const STATUTS = [
  ['', 'Tous'], ['recu', 'Reçus'], ['confirme', 'Confirmés'], ['en_traitement', 'En traitement'], ['transforme_df', 'DF créée'], ['annule', 'Annulés'],
];
const LIBELLE = { recu: 'Reçu', confirme: 'Confirmé', en_traitement: 'En traitement', transforme_df: 'DF créée', annule: 'Annulé' };
const COULEUR = { recu: '#0369a1', confirme: '#7c3aed', en_traitement: '#d97706', transforme_df: '#15803d', annule: '#dc2626' };
const fcfa = (n) => `${parseFloat(n || 0).toLocaleString('fr-FR')} FCFA`;

// Vue V2 des bons de commande : indicateurs, recherche, filtres par statut et cartes.
// Création (lignes, pièce jointe), transformation en DF et annulation restent dans la gestion avancée.
export default function BonsCommandeV2({ onAvance }) {
  const [bcs, setBcs] = useState([]);
  const [erreur, setErreur] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [statut, setStatut] = useState('');

  const charger = async () => {
    try {
      const { data } = await axios.get('/api/bc');
      setBcs(Array.isArray(data) ? data : []);
      setErreur(false);
    } catch {
      setErreur(true);
    }
  };
  useEffect(() => { charger(); }, []);

  const actifs = useMemo(() => bcs.filter(b => b.statut !== 'annule'), [bcs]);
  const compte = (s) => bcs.filter(b => b.statut === s).length;

  const visibles = useMemo(() => bcs.filter(b => {
    if (statut && b.statut !== statut) return false;
    if (!recherche) return true;
    return `${b.numero_bc || ''} ${b.client_nom || ''} ${b.reference_client || ''} ${b.numero_df || ''}`.toLowerCase().includes(recherche.toLowerCase());
  }), [bcs, statut, recherche]);

  const montantTotal = actifs.reduce((s, b) => s + parseFloat(b.montant_total_fcfa || 0), 0);

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Bons de commande</h1>
          <p className="v2-assist-sous">Commandes clients, pièces jointes et transformation en demandes de fabrication.</p>
        </div>
        <button type="button" className="v2-btn v2-btn--ok" onClick={onAvance}>Nouveau BC et transformation en DF (gestion avancée)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Bons de commande indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">BC reçus</div>
          <div className="v2-stat-valeur">{compte('recu')}</div>
        </div>
        <div className={'v2-stat' + (compte('recu') > 0 ? ' v2-stat--alerte' : '')} style={{ borderTopColor: '#d97706' }}>
          <div className="v2-stat-libelle">En attente de DF</div>
          <div className="v2-stat-valeur">{compte('recu') + compte('confirme')}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#15803d' }}>
          <div className="v2-stat-libelle">Transformés en DF</div>
          <div className="v2-stat-valeur">{compte('transforme_df')}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#087eaf' }}>
          <div className="v2-stat-libelle">Montant (hors annulés)</div>
          <div className="v2-stat-valeur">{fcfa(montantTotal)}</div>
        </div>
      </div>

      <div className="v2-filtres">
        <input className="v2-champ" type="search" value={recherche} onChange={e => setRecherche(e.target.value)}
          placeholder="Rechercher un BC, un client, une référence client, une DF" aria-label="Rechercher un bon de commande" />
        <div className="v2-chips-periode" role="group" aria-label="Filtrer par statut">
          {STATUTS.map(([id, label]) => (
            <button key={id || 'tous'} type="button" aria-pressed={statut === id}
              className={'v2-chip' + (statut === id ? ' v2-chip--actif' : '')} onClick={() => setStatut(id)}>{label}</button>
          ))}
        </div>
      </div>

      {!erreur && bcs.length === 0 && <p className="v2-msg">Aucun bon de commande pour l’instant.</p>}
      {!erreur && bcs.length > 0 && visibles.length === 0 && <p className="v2-msg">Aucun bon de commande ne correspond au filtre.</p>}

      <div className="v2-stock-grille">
        {visibles.map(b => (
          <article key={b.id} className="v2-bloc v2-stock-carte" style={{ boxShadow: `inset 4px 0 0 ${COULEUR[b.statut] || '#6b7280'}, 0 2px 10px #223a5312` }}>
            <header className="v2-stock-carte-tete">
              <div>
                <span className="v2-stock-code">{b.numero_bc}</span>
                <b>{b.client_nom || 'Client non renseigné'}</b>
              </div>
              <span className="v2-pill" style={{ color: COULEUR[b.statut] || '#6b7280' }}>{LIBELLE[b.statut] || b.statut}</span>
            </header>
            <div className="v2-stock-quantite" style={{ fontSize: 20 }}>{b.montant_total_fcfa ? fcfa(b.montant_total_fcfa) : '—'}</div>
            <div className="v2-stock-meta">
              <span>{b.nb_lignes || 0} article{b.nb_lignes > 1 ? 's' : ''}</span>
              <span>Réf. client : {b.reference_client || '—'}</span>
              <span>Livraison souhaitée : {b.date_livraison_souhaitee ? new Date(b.date_livraison_souhaitee).toLocaleDateString('fr-FR') : '—'}</span>
              {b.numero_df && <span>DF : {b.numero_df}</span>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
