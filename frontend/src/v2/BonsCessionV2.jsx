import { useEffect, useState } from 'react';
import axios from 'axios';

// Vue V2 Bons de cession : indicateurs par statut et liste en cartes (lecture).
// Création, validation et réception restent dans la gestion avancée.
const TYPES = {
  cession_interne: '🔄 Cession interne',
  retour_production: '↩ Retour production',
  transfert_mp: '📦 Transfert MP',
  livraison_interne: '🚚 Livraison interne',
};

const STATUTS = {
  brouillon: { label: 'Brouillon', color: '#6b7280', bg: '#f3f4f6' },
  valide: { label: 'Validé', color: '#15803d', bg: '#dcfce7' },
  receptionne: { label: 'Réceptionné', color: '#1d4ed8', bg: '#dbeafe' },
  annule: { label: 'Annulé', color: '#dc2626', bg: '#fee2e2' },
};

export default function BonsCessionV2({ onAvance }) {
  const [bons, setBons] = useState([]);
  const [filtre, setFiltre] = useState('tous');
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    axios.get('/api/mouvements')
      .then(({ data }) => { setBons(Array.isArray(data) ? data : []); setErreur(false); })
      .catch(() => setErreur(true));
  }, []);

  const compte = (s) => bons.filter(b => b.statut === s).length;
  const visibles = filtre === 'tous' ? bons : bons.filter(b => b.statut === filtre);

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Bons de cession</h1>
          <p className="v2-assist-sous">Cessions et transferts entre ateliers et magasins.</p>
        </div>
        <button type="button" className="v2-btn" onClick={onAvance}>Gestion avancée (créer, valider, réceptionner)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Bons de cession indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Total</div>
          <div className="v2-stat-valeur">{bons.length}</div>
        </div>
        {Object.entries(STATUTS).map(([cle, cfg]) => (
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
        {visibles.map(b => {
          const cfg = STATUTS[b.statut] || { label: b.statut, color: '#6b7280', bg: '#f3f4f6' };
          return (
            <article key={b.id} className="v2-stock-carte">
              <div className="v2-stock-carte-tete">
                <strong>{TYPES[b.type_mouvement] || b.type_mouvement || 'Bon'}</strong>
                <span style={{ marginLeft: 'auto', background: cfg.bg, color: cfg.color, padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700 }}>{cfg.label}</span>
              </div>
              <p style={{ margin: '8px 0 2px', fontSize: 13, color: '#17415d' }}>
                {b.source_code || '—'} → {b.dest_code || '—'}
              </p>
              <p style={{ margin: 0, fontSize: 12, color: '#586a7e' }}>
                {b.date_mouvement ? new Date(b.date_mouvement).toLocaleDateString('fr-FR') : '—'}
                {b.demandeur ? ` · Demandeur : ${b.demandeur}` : ''}
                {b.destinataire ? ` · Destinataire : ${b.destinataire}` : ''}
              </p>
              {b.motif && <p style={{ margin: '6px 0 0', fontSize: 12, color: '#374151' }}>{b.motif}</p>}
            </article>
          );
        })}
        {visibles.length === 0 && <p className="v2-msg">Aucun bon de cession pour ce filtre.</p>}
      </div>
    </div>
  );
}
