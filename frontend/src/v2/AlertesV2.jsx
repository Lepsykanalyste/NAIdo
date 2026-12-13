import { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

// Vue V2 Alertes : liste des alertes de production, non lues en tête, marquage lu.
// Les suggestions (acceptation / refus) restent dans la gestion avancée.
const TYPES = {
  trs_bas: { label: 'TRS bas', icon: '📉', color: '#dc2626', bg: '#fee2e2' },
  rebus_eleve: { label: 'Rebut élevé', icon: '⚠️', color: '#d97706', bg: '#fef3c7' },
  arret_long: { label: 'Arrêt long', icon: '⏹', color: '#7c3aed', bg: '#ede9fe' },
  stock_bas: { label: 'Stock bas', icon: '📦', color: '#0369a1', bg: '#e0f2fe' },
  objectif_atteint: { label: 'Objectif atteint', icon: '🎯', color: '#15803d', bg: '#dcfce7' },
};

export default function AlertesV2({ onAvance }) {
  const [alertes, setAlertes] = useState([]);
  const [filtre, setFiltre] = useState('non_lues');
  const [erreur, setErreur] = useState(false);

  const charger = () => axios.get('/api/alertes')
    .then(({ data }) => { setAlertes(Array.isArray(data) ? data : []); setErreur(false); })
    .catch(() => setErreur(true));

  useEffect(() => {
    charger();
    const iv = setInterval(charger, 30000);
    return () => clearInterval(iv);
  }, []);

  const rafraichirMenu = () => window.dispatchEvent(new Event('naido:alertes'));

  const lire = async (id) => {
    try {
      await axios.put(`/api/alertes/${id}/lire`);
      setAlertes(prev => prev.map(a => (a.id === id ? { ...a, lue: true } : a)));
      rafraichirMenu();
    } catch (e) { toast.error(e.response?.data?.error || 'Action impossible'); }
  };

  const lireTout = async () => {
    try {
      await axios.put('/api/alertes/lire-tout');
      setAlertes(prev => prev.map(a => ({ ...a, lue: true })));
      toast.success('Toutes les alertes marquées comme lues');
      rafraichirMenu();
    } catch (e) { toast.error(e.response?.data?.error || 'Action impossible'); }
  };

  const nonLues = alertes.filter(a => !a.lue).length;
  const visibles = (filtre === 'non_lues' ? alertes.filter(a => !a.lue) : alertes)
    .slice()
    .sort((a, b) => Number(a.lue) - Number(b.lue));

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Alertes</h1>
          <p className="v2-assist-sous">Alertes de production : TRS, rebut, arrêts, stock bas, objectifs.</p>
        </div>
        <button type="button" className="v2-btn" onClick={onAvance}>Gestion avancée (suggestions)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Alertes indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: nonLues > 0 ? '#dc2626' : '#15803d' }}>
          <div className="v2-stat-libelle">Non lues</div>
          <div className="v2-stat-valeur">{nonLues}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Total</div>
          <div className="v2-stat-valeur">{alertes.length}</div>
        </div>
      </div>

      <div className="v2-filtres">
        <div className="v2-chips-periode">
          <button type="button" className={'v2-chip' + (filtre === 'non_lues' ? ' v2-chip--actif' : '')} onClick={() => setFiltre('non_lues')}>Non lues</button>
          <button type="button" className={'v2-chip' + (filtre === 'toutes' ? ' v2-chip--actif' : '')} onClick={() => setFiltre('toutes')}>Toutes</button>
        </div>
        {nonLues > 0 && <button type="button" className="v2-btn" onClick={lireTout}>Tout marquer comme lu</button>}
      </div>

      <div className="v2-stock-grille">
        {visibles.map(a => {
          const cfg = TYPES[a.type] || { label: a.type, icon: '⚡', color: '#374151', bg: '#f3f4f6' };
          return (
            <article key={a.id} className="v2-stock-carte" style={{ background: a.lue ? '#fafafa' : cfg.bg, borderColor: a.lue ? '#e5e7eb' : cfg.color, opacity: a.lue ? 0.75 : 1 }}>
              <div className="v2-stock-carte-tete">
                <span style={{ fontSize: 20 }}>{cfg.icon}</span>
                <strong style={{ color: cfg.color, fontSize: 13 }}>{cfg.label}</strong>
                <small style={{ marginLeft: 'auto', color: '#586a7e' }}>{a.created_at ? new Date(a.created_at).toLocaleString('fr-FR') : ''}</small>
              </div>
              <p style={{ margin: '8px 0 0', fontSize: 13, color: '#17415d' }}>{a.message}</p>
              {!a.lue && <button type="button" className="v2-btn" style={{ marginTop: 10 }} onClick={() => lire(a.id)}>Marquer comme lue</button>}
            </article>
          );
        })}
        {visibles.length === 0 && <p className="v2-msg">Aucune alerte à afficher.</p>}
      </div>
    </div>
  );
}
