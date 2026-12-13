import { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const STATUTS = [
  ['', 'Tous'], ['brouillon', 'Brouillon'], ['confirme', 'Confirmée'], ['livre', 'Livrée'],
  ['facture', 'Facturée'], ['paye', 'Payée'], ['annule', 'Annulée'],
];
const LIBELLE = Object.fromEntries(STATUTS.map(([id, l]) => [id, l]));
// Action suivante possible selon le statut (mêmes transitions que la vue classique)
const SUIVANT = {
  brouillon: ['confirme', 'Confirmer'],
  confirme: ['livre', 'Marquer livrée'],
  livre: ['paye', 'Marquer payée'],
};
const COULEUR = {
  brouillon: '#6b7280', confirme: '#1d4ed8', livre: '#d97706', facture: '#7e22ce', paye: '#15803d', annule: '#dc2626',
};
const fcfa = (n) => `${parseFloat(n || 0).toLocaleString('fr-FR')} FCFA`;

// Vue V2 des ventes : mêmes appels que la vue classique (liste, statistiques, changement de statut).
// La création d'une vente (lignes, remises, TVA) reste dans la gestion avancée.
export default function VentesV2({ onAvance }) {
  const [ventes, setVentes] = useState([]);
  const [stats, setStats] = useState({});
  const [filtre, setFiltre] = useState('');
  const [erreur, setErreur] = useState(false);
  const [occupe, setOccupe] = useState(null);
  const [recherche, setRecherche] = useState('');

  const charger = async () => {
    try {
      const [v, s] = await Promise.all([
        axios.get(`/api/vente/ventes${filtre ? `?statut=${filtre}` : ''}`),
        axios.get('/api/vente/ventes/stats/resume').catch(() => ({ data: {} })),
      ]);
      setVentes(Array.isArray(v.data) ? v.data : []);
      setStats(s.data || {});
      setErreur(false);
    } catch {
      setErreur(true);
    }
  };
  useEffect(() => { charger(); }, [filtre]);

  const changerStatut = async (v, statut) => {
    setOccupe(v.id);
    try {
      await axios.put(`/api/vente/ventes/${v.id}/statut`, { statut });
      toast.success(`Vente ${v.numero_vente || ''} : ${LIBELLE[statut] || statut}`);
      await charger();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Modification impossible');
    } finally {
      setOccupe(null);
    }
  };

  const visibles = ventes.filter(v => !recherche || `${v.numero_vente || ''} ${v.client_nom || ''} ${v.reference_client || ''}`.toLowerCase().includes(recherche.toLowerCase()));

  return (
    <div className="v2-ventes">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Ventes</h1>
          <p className="v2-assist-sous">Suivi des ventes, des encaissements et des statuts.</p>
        </div>
        <button type="button" className="v2-btn" onClick={onAvance}>Nouvelle vente (gestion avancée)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Ventes indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#15803d' }}>
          <div className="v2-stat-libelle">CA TTC (année)</div>
          <div className="v2-stat-valeur">{fcfa(stats.ca_ttc)}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#087eaf' }}>
          <div className="v2-stat-libelle">Nombre de ventes</div>
          <div className="v2-stat-valeur">{stats.nb_ventes || 0}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Encaissé</div>
          <div className="v2-stat-valeur">{fcfa(stats.total_encaisse)}</div>
        </div>
        <div className={'v2-stat' + (parseFloat(stats.total_restant || 0) > 0 ? ' v2-stat--alerte' : '')} style={{ borderTopColor: parseFloat(stats.total_restant || 0) > 0 ? '#dc2626' : '#15803d' }}>
          <div className="v2-stat-libelle">Restant dû</div>
          <div className="v2-stat-valeur">{fcfa(stats.total_restant)}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#6b7280' }}>
          <div className="v2-stat-libelle">Brouillons</div>
          <div className="v2-stat-valeur">{stats.nb_brouillon || 0}</div>
        </div>
      </div>

      <div className="v2-filtres">
        <input className="v2-champ" type="search" value={recherche} onChange={e => setRecherche(e.target.value)}
          placeholder="Rechercher une vente, un client, une référence" aria-label="Rechercher une vente" />
        <div className="v2-chips-periode" role="group" aria-label="Filtrer par statut">
          {STATUTS.map(([id, label]) => (
            <button key={id || 'tous'} type="button" aria-pressed={filtre === id}
              className={'v2-chip' + (filtre === id ? ' v2-chip--actif' : '')} onClick={() => setFiltre(id)}>{label}</button>
          ))}
        </div>
      </div>

      {!erreur && ventes.length === 0 && <p className="v2-msg">Aucune vente pour ce filtre.</p>}

      <div className="v2-stock-grille">
        {visibles.map(v => {
          const suivant = SUIVANT[v.statut];
          const restant = parseFloat(v.solde_restant || 0);
          return (
            <article key={v.id} className="v2-bloc v2-stock-carte" style={{ boxShadow: `inset 4px 0 0 ${COULEUR[v.statut] || '#6b7280'}, 0 2px 10px #223a5312` }}>
              <header className="v2-stock-carte-tete">
                <div>
                  <span className="v2-stock-code">{v.numero_vente || '—'}</span>
                  <b>{v.client_nom || 'Client non renseigné'}</b>
                </div>
                <span className="v2-pill" style={{ background: '#f5f9fc', color: COULEUR[v.statut] || '#6b7280' }}>{LIBELLE[v.statut] || v.statut}</span>
              </header>
              <div className="v2-stock-quantite" style={{ fontSize: 22 }}>{fcfa(v.montant_ttc)}</div>
              <div className="v2-stock-meta">
                <span>Date : {v.date_vente ? new Date(v.date_vente).toLocaleDateString('fr-FR') : '—'}</span>
                <span>Encaissé : {fcfa(v.montant_paye)}</span>
                <span className={restant > 0 ? 'v2-texte-ko' : ''}>Restant : {fcfa(restant)}</span>
              </div>
              {suivant && (
                <footer className="v2-user-actions">
                  <button type="button" className="v2-btn v2-btn--ok" disabled={occupe === v.id} onClick={() => changerStatut(v, suivant[0])}>
                    {suivant[1]}
                  </button>
                </footer>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
