import { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

// Vue V2 Ordres de livraison : indicateurs par statut, liste en cartes, changement de statut.
// La création (choix du BC, lignes, dérogation) et l'impression restent dans la gestion avancée.
const STATUTS = {
  brouillon: { label: 'Brouillon', color: '#6b7280', bg: '#f3f4f6' },
  confirme: { label: 'Confirmé', color: '#0369a1', bg: '#e0f2fe' },
  en_livraison: { label: 'En livraison', color: '#d97706', bg: '#fef3c7' },
  livre: { label: 'Livré', color: '#15803d', bg: '#dcfce7' },
  annule: { label: 'Annulé', color: '#dc2626', bg: '#fee2e2' },
};

export default function OrdresLivraisonV2({ onAvance }) {
  const [ols, setOls] = useState([]);
  const [filtre, setFiltre] = useState('tous');
  const [erreur, setErreur] = useState(false);

  const charger = () => axios.get('/api/ol')
    .then(({ data }) => { setOls(Array.isArray(data) ? data : []); setErreur(false); })
    .catch(() => setErreur(true));

  useEffect(() => { charger(); }, []);

  const changerStatut = async (id, statut) => {
    try {
      await axios.put(`/api/ol/${id}/statut`, { statut });
      toast.success('Statut mis à jour');
      charger();
    } catch { toast.error('Erreur'); }
  };

  const compte = (s) => ols.filter(o => o.statut === s).length;
  const visibles = filtre === 'tous' ? ols : ols.filter(o => o.statut === filtre);

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Ordres de livraison</h1>
          <p className="v2-assist-sous">Livraisons clients rattachées aux bons de commande.</p>
        </div>
        <button type="button" className="v2-btn" onClick={onAvance}>Gestion avancée (création, impression)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Ordres de livraison indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Total</div>
          <div className="v2-stat-valeur">{ols.length}</div>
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
        {visibles.map(o => {
          const cfg = STATUTS[o.statut] || { label: o.statut, color: '#6b7280', bg: '#f3f4f6' };
          return (
            <article key={o.id} className="v2-stock-carte">
              <div className="v2-stock-carte-tete">
                <strong>{o.numero_bc || 'Sans BC'}</strong>
                <span style={{ marginLeft: 'auto', background: cfg.bg, color: cfg.color, padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700 }}>{cfg.label}</span>
              </div>
              <p style={{ margin: '8px 0 2px', fontSize: 13, color: '#17415d' }}>{o.client_nom || '—'}</p>
              <p style={{ margin: 0, fontSize: 12, color: '#586a7e' }}>
                Livraison prévue : {o.date_livraison_prevue ? new Date(o.date_livraison_prevue).toLocaleDateString('fr-FR') : '—'}
                {o.est_derogatoire ? ' · ⚠ dérogatoire' : ''}
              </p>
              <select value={o.statut} onChange={e => changerStatut(o.id, e.target.value)} aria-label="Changer le statut"
                style={{ marginTop: 10, padding: '6px 8px', borderRadius: 8, border: '1px solid #cfe0ea', fontSize: 12, width: '100%' }}>
                {Object.entries(STATUTS).map(([cle, c]) => <option key={cle} value={cle}>{c.label}</option>)}
              </select>
            </article>
          );
        })}
        {visibles.length === 0 && <p className="v2-msg">Aucun ordre de livraison pour ce filtre.</p>}
      </div>
    </div>
  );
}
