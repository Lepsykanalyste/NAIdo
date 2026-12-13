import { useEffect, useState } from 'react';
import axios from 'axios';
import { libelleAction } from '../pages/JournalActivite.jsx';

// Vue V2 du journal : même source et mêmes filtres que le journal classique (/api/journal, /api/journal/moi).
export default function JournalV2({ onAvance, admin = false }) {
  const [portee, setPortee] = useState(admin ? 'tous' : 'moi');
  const [items, setItems] = useState(null);
  const [total, setTotal] = useState(0);
  const [login, setLogin] = useState('');
  const [du, setDu] = useState('');
  const [au, setAu] = useState('');
  const [erreur, setErreur] = useState('');

  const charger = async () => {
    setErreur('');
    const tous = admin && portee === 'tous';
    try {
      const { data } = await axios.get(`/api/journal${tous ? '' : '/moi'}`, {
        params: { login: tous && login ? login : undefined, du: du || undefined, au: au || undefined, limit: 200 },
      });
      setItems(Array.isArray(data.items) ? data.items : []);
      setTotal(data.total || 0);
    } catch (e) {
      setErreur(e.response?.data?.error || 'Impossible de charger le journal');
      setItems([]);
    }
  };

  useEffect(() => { charger(); }, [portee]);

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Journal d’activité</h1>
          <p className="v2-assist-sous">Qui a fait quoi, et quand. {total} action{total > 1 ? 's' : ''} affichée{total > 1 ? 's' : ''}.</p>
        </div>
        <button type="button" className="v2-btn" onClick={onAvance}>Gestion avancée</button>
      </div>

      <div className="v2-filtres">
        {admin && (
          <select className="v2-champ" value={portee} onChange={e => setPortee(e.target.value)} aria-label="Portée du journal">
            <option value="tous">Tout le monde</option>
            <option value="moi">Moi uniquement</option>
          </select>
        )}
        {admin && portee === 'tous' && (
          <input className="v2-champ" placeholder="Identifiant" value={login} onChange={e => setLogin(e.target.value)} aria-label="Identifiant" />
        )}
        <input className="v2-champ" type="date" title="Du" value={du} onChange={e => setDu(e.target.value)} aria-label="Du" />
        <input className="v2-champ" type="date" title="Au" value={au} onChange={e => setAu(e.target.value)} aria-label="Au" />
        <button type="button" className="v2-btn v2-btn--ok" onClick={charger}>Filtrer</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">{erreur}</p>}
      {items === null && <p className="v2-msg">Chargement du journal…</p>}
      {items && items.length === 0 && !erreur && <p className="v2-msg">Aucune action enregistrée.</p>}

      <div className="v2-stock-grille">
        {(items || []).map(l => (
          <article key={l.id} className="v2-bloc v2-stock-carte" style={{ boxShadow: 'inset 4px 0 0 #087eaf, 0 2px 10px #223a5312' }}>
            <header className="v2-stock-carte-tete">
              <div>
                <span className="v2-stock-code">{new Date(l.created_at).toLocaleString('fr-FR')}</span>
                <b>{libelleAction(l.action)}</b>
              </div>
            </header>
            <div className="v2-stock-meta">
              <span>Utilisateur : {l.details?.login || '—'}{l.details?.role ? ` · ${l.details.role}` : ''}</span>
              <span>Cible : {l.cible || '—'}</span>
              <span>IP : {l.ip || '—'}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
