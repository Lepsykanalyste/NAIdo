import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const STATUTS = [
  ['', 'Tous'], ['brouillon', 'Brouillon'], ['envoye', 'Envoyé'], ['accepte', 'Accepté'], ['refuse', 'Refusé'], ['transforme', 'BC créé'], ['expire', 'Expiré'],
];
const LIBELLE = { brouillon: 'Brouillon', envoye: 'Envoyé', accepte: 'Accepté', refuse: 'Refusé', expire: 'Expiré', transforme: 'BC créé' };
const COULEUR = { brouillon: '#6b7280', envoye: '#0369a1', accepte: '#15803d', refuse: '#dc2626', expire: '#6b7280', transforme: '#7c3aed' };
const fcfa = (n) => `${parseFloat(n || 0).toLocaleString('fr-FR')} FCFA`;

// Vue V2 des devis : indicateurs, recherche, filtres par statut et cartes.
// Création, envoi, acceptation, refus et transformation en BC restent dans la gestion avancée.
export default function DevisV2({ onAvance }) {
  const [devis, setDevis] = useState([]);
  const [erreur, setErreur] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [statut, setStatut] = useState('');

  const charger = async () => {
    try {
      const { data } = await axios.get('/api/devis');
      setDevis(Array.isArray(data) ? data : []);
      setErreur(false);
    } catch {
      setErreur(true);
    }
  };
  useEffect(() => { charger(); }, []);

  const compte = (s) => devis.filter(d => d.statut === s).length;
  const expire = (d) => d.date_validite && new Date(d.date_validite) < new Date() && !['accepte', 'transforme', 'refuse'].includes(d.statut);

  const visibles = useMemo(() => devis.filter(d => {
    if (statut && d.statut !== statut) return false;
    if (!recherche) return true;
    return `${d.numero_devis || ''} ${d.client_nom || ''}`.toLowerCase().includes(recherche.toLowerCase());
  }), [devis, statut, recherche]);

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Devis</h1>
          <p className="v2-assist-sous">Propositions commerciales, validité et suivi jusqu’au bon de commande.</p>
        </div>
        <button type="button" className="v2-btn v2-btn--ok" onClick={onAvance}>Nouveau devis et actions (gestion avancée)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Devis indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#6b7280' }}>
          <div className="v2-stat-libelle">Total</div>
          <div className="v2-stat-valeur">{devis.length}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Envoyés</div>
          <div className="v2-stat-valeur">{compte('envoye')}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#15803d' }}>
          <div className="v2-stat-libelle">Acceptés</div>
          <div className="v2-stat-valeur">{compte('accepte')}</div>
        </div>
        <div className={'v2-stat' + (devis.some(expire) ? ' v2-stat--alerte' : '')} style={{ borderTopColor: devis.some(expire) ? '#dc2626' : '#6b7280' }}>
          <div className="v2-stat-libelle">Validité dépassée</div>
          <div className="v2-stat-valeur">{devis.filter(expire).length}</div>
        </div>
      </div>

      <div className="v2-filtres">
        <input className="v2-champ" type="search" value={recherche} onChange={e => setRecherche(e.target.value)}
          placeholder="Rechercher un devis ou un client" aria-label="Rechercher un devis" />
        <div className="v2-chips-periode" role="group" aria-label="Filtrer par statut">
          {STATUTS.map(([id, label]) => (
            <button key={id || 'tous'} type="button" aria-pressed={statut === id}
              className={'v2-chip' + (statut === id ? ' v2-chip--actif' : '')} onClick={() => setStatut(id)}>{label}</button>
          ))}
        </div>
      </div>

      {!erreur && devis.length === 0 && <p className="v2-msg">Aucun devis pour l’instant.</p>}
      {!erreur && devis.length > 0 && visibles.length === 0 && <p className="v2-msg">Aucun devis ne correspond au filtre.</p>}

      <div className="v2-stock-grille">
        {visibles.map(d => (
          <article key={d.id} className="v2-bloc v2-stock-carte" style={{ boxShadow: `inset 4px 0 0 ${COULEUR[d.statut] || '#6b7280'}, 0 2px 10px #223a5312` }}>
            <header className="v2-stock-carte-tete">
              <div>
                <span className="v2-stock-code">{d.numero_devis}</span>
                <b>{d.client_nom || '—'}</b>
              </div>
              <span className="v2-pill" style={{ color: COULEUR[d.statut] || '#6b7280' }}>{LIBELLE[d.statut] || d.statut}</span>
            </header>
            <div className="v2-stock-quantite" style={{ fontSize: 20 }}>{d.montant_total_fcfa ? fcfa(d.montant_total_fcfa) : '—'}</div>
            <div className={'v2-stock-meta' + (expire(d) ? ' v2-texte-ko' : '')}>
              <span>Validité : {d.date_validite ? new Date(d.date_validite).toLocaleDateString('fr-FR') : '—'}{expire(d) ? ' · dépassée' : ''}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
