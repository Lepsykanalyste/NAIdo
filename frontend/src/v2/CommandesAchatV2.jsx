import { useEffect, useState } from 'react';
import axios from 'axios';

// Vue V2 Commandes d'achat : indicateurs par statut et liste en cartes (lecture).
// Création, validation, envoi, réception et demandes d'achat restent dans la gestion avancée.

const STATUTS = {
  brouillon: { label: 'Brouillon', color: '#6b7280', bg: '#f3f4f6' },
  envoye: { label: 'Envoyée', color: '#1d4ed8', bg: '#dbeafe' },
  confirme: { label: 'Confirmée', color: '#92400e', bg: '#fef3c7' },
  receptionne_partiel: { label: 'Réception partielle', color: '#7e22ce', bg: '#f5f3ff' },
  receptionne: { label: 'Reçue', color: '#15803d', bg: '#dcfce7' },
  annule: { label: 'Annulée', color: '#dc2626', bg: '#fee2e2' },
};

const fcfa = (v) => (v === null || v === undefined || v === '' ? '—' : `${Math.round(parseFloat(v) || 0).toLocaleString('fr-FR')} FCFA`);

export default function CommandesAchatV2({ onAvance }) {
  const [commandes, setCommandes] = useState([]);
  const [filtre, setFiltre] = useState('tous');
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    axios.get('/api/achat/commandes')
      .then(({ data }) => { setCommandes(Array.isArray(data) ? data : []); setErreur(false); })
      .catch(() => setErreur(true));
  }, []);

  const compte = (s) => commandes.filter(c => c.statut === s).length;
  const visibles = filtre === 'tous' ? commandes : commandes.filter(c => c.statut === filtre);
  const totalTtc = commandes.filter(c => c.statut !== 'annule').reduce((s, c) => s + (parseFloat(c.montant_ttc) || 0), 0);

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Commandes d'achat</h1>
          <p className="v2-assist-sous">Commandes fournisseurs, de leur envoi à la réception.</p>
        </div>
        <button type="button" className="v2-btn" onClick={onAvance}>Gestion avancée (créer, réceptionner, demandes)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Commandes indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Total</div>
          <div className="v2-stat-valeur">{commandes.length}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#15803d' }}>
          <div className="v2-stat-libelle">Montant TTC (hors annulées)</div>
          <div className="v2-stat-valeur" style={{ fontSize: 16 }}>{fcfa(totalTtc)}</div>
        </div>
        {Object.entries(STATUTS).filter(([c]) => c !== 'brouillon').map(([cle, cfg]) => (
          <div key={cle} className="v2-stat" style={{ borderTopColor: cfg.color }}>
            <div className="v2-stat-libelle">{cfg.label}</div>
            <div className="v2-stat-valeur">{compte(cle)}</div>
          </div>
        ))}
      </div>

      <div className="v2-filtres">
        <div className="v2-chips-periode">
          <button type="button" className={'v2-chip' + (filtre === 'tous' ? ' v2-chip--actif' : '')} onClick={() => setFiltre('tous')}>Tous</button>
          {Object.entries(STATUTS).map(([cle, cfg]) => (
            <button key={cle} type="button" className={'v2-chip' + (filtre === cle ? ' v2-chip--actif' : '')} onClick={() => setFiltre(cle)}>{cfg.label}</button>
          ))}
        </div>
      </div>

      <div className="v2-stock-grille">
        {visibles.map((c, i) => {
          const cfg = STATUTS[c.statut] || { label: c.statut || '—', color: '#6b7280', bg: '#f3f4f6' };
          return (
            <article key={c.id ?? i} className="v2-stock-carte">
              <div className="v2-stock-carte-tete">
                <strong>{c.numero || `Commande #${c.id ?? i + 1}`}</strong>
                <span style={{ marginLeft: 'auto', background: cfg.bg, color: cfg.color, padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700 }}>{cfg.label}</span>
              </div>
              <p style={{ margin: '6px 0 0', fontSize: 13, color: '#17415d' }}>{c.raison_sociale || c.fournisseur_nom || '—'}</p>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: '#586a7e' }}>
                {c.date_commande ? new Date(c.date_commande).toLocaleDateString('fr-FR') : '—'} · TTC {fcfa(c.montant_ttc)}
              </p>
            </article>
          );
        })}
        {visibles.length === 0 && !erreur && <p className="v2-msg">Aucune commande pour ce filtre.</p>}
      </div>
    </div>
  );
}
