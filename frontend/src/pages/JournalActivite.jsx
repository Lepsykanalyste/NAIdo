import { useEffect, useState } from 'react';
import axios from 'axios';

const API = '/api';
const campo = { border: '1px solid #d1d5db', borderRadius: 8, padding: '7px 10px', fontSize: 13 };
const bouton = { background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 14px', cursor: 'pointer', fontWeight: 700, fontSize: 13 };
const cellule = { padding: '7px 6px', borderBottom: '1px solid #f3f4f6', verticalAlign: 'top' };


// Libelle lisible d'une action du journal (ex. « POST /api/articles » -> « Ajout article »)
const VERBES = { POST: 'Ajout', PUT: 'Modification', PATCH: 'Modification', DELETE: 'Suppression' };
const MODULES = {
  suggestions: 'suggestion', articles: 'article', ventes: 'vente', vente: 'vente', devis: 'devis',
  bc: 'bon de commande', df: 'demande de fabrication', of: 'ordre de fabrication', stock: 'stock',
  emplacements: 'emplacement', utilisateurs: 'utilisateur', nc: 'non-conformité', clients: 'client',
  cession: 'cession', qhse: 'QHSE', rh: 'RH', gmao: 'GMAO', parametres: 'paramètre', profil: 'profil',
  'rapports-journaliers': 'rapport journalier', ateliers: 'atelier', referentiels: 'référentiel',
};
export function libelleAction(action) {
  if (!action) return '—';
  if (action === 'Connexion') return 'Connexion';
  const m = /^(POST|PUT|PATCH|DELETE) \/api\/([^/?]+)(\/[^?]*)?/.exec(action);
  if (!m) return action;
  const [, methode, module, reste = ''] = m;
  if (module === 'suggestions') {
    if (methode === 'POST' && !reste) return 'Suggestion faite';
    return 'Suggestion traitée';
  }
  if (methode === 'POST' && /\/(valider|soumettre|accepter)$/.test(reste)) return `Validation ${MODULES[module] || module}`;
  if (methode === 'POST' && /\/(rejeter|refuser)$/.test(reste)) return `Refus ${MODULES[module] || module}`;
  return `${VERBES[methode]} ${MODULES[module] || module}`;
}

// Journal d'activite.
// - Tout utilisateur : son propre journal (ses ajouts, modifications, suppressions...).
// - Administrateurs (admin) : le journal de tout le monde, ou le leur seul.
// Les actions du super administrateur n'y figurent jamais.
export default function JournalActivite({ onFermer, admin = false, embarque = false }) {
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
      const { data } = await axios.get(`${API}/journal${tous ? '' : '/moi'}`, {
        params: { login: tous && login ? login : undefined, du: du || undefined, au: au || undefined, limit: 200 },
      });
      setItems(data.items);
      setTotal(data.total);
    } catch (e) {
      setErreur(e.response?.data?.error || 'Impossible de charger le journal');
      setItems([]);
    }
  };

  useEffect(() => { charger(); }, [portee]);

  const carte = (
    <div style={{ background: '#fff', borderRadius: 14, width: embarque ? '100%' : 'min(980px, 100%)', maxHeight: embarque ? 'none' : '88vh', display: 'flex', flexDirection: 'column', boxShadow: embarque ? '0 1px 3px rgba(0,0,0,0.08)' : '0 20px 60px rgba(0,0,0,0.3)' }}>
      <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontWeight: 800, fontSize: 15 }}>📜 {portee === 'tous' ? "Journal d'activité" : 'Mon journal'} <span style={{ fontWeight: 400, color: '#6b7280', fontSize: 12 }}>({total} action{total > 1 ? 's' : ''})</span></div>
        {!embarque && onFermer && <button onClick={onFermer} style={{ background: '#f3f4f6', border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer' }}>Fermer</button>}
      </div>
      <div style={{ padding: '12px 20px', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'end', borderBottom: '1px solid #f3f4f6' }}>
        {admin && (
          <select style={campo} value={portee} onChange={(e) => setPortee(e.target.value)}>
            <option value="tous">Tout le monde</option>
            <option value="moi">Moi uniquement</option>
          </select>
        )}
        {admin && portee === 'tous' && <input style={campo} placeholder="Identifiant" value={login} onChange={(e) => setLogin(e.target.value)} />}
        <input style={campo} type="date" title="Du" value={du} onChange={(e) => setDu(e.target.value)} />
        <input style={campo} type="date" title="Au" value={au} onChange={(e) => setAu(e.target.value)} />
        <button style={bouton} onClick={charger}>Filtrer</button>
      </div>
      <div style={{ overflow: 'auto', padding: '0 20px 16px' }}>
        {erreur && <div style={{ color: '#dc2626', padding: '12px 0' }}>{erreur}</div>}
        {items === null && <div style={{ color: '#9ca3af', padding: '12px 0' }}>Chargement...</div>}
        {items && items.length === 0 && !erreur && <div style={{ color: '#9ca3af', padding: '12px 0' }}>Aucune action enregistrée</div>}
        {items && items.length > 0 && (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>{['Date', 'Utilisateur', 'Rôle', 'Action', 'Cible', 'IP'].map((h) => (
                <th key={h} style={{ textAlign: 'left', padding: '8px 6px', borderBottom: '2px solid #e5e7eb', color: '#374151' }}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {items.map((l) => (
                <tr key={l.id}>
                  <td style={cellule}>{new Date(l.created_at).toLocaleString('fr-FR')}</td>
                  <td style={cellule}>{l.details?.login || '—'}</td>
                  <td style={cellule}>{l.details?.role || '—'}</td>
                  <td style={cellule} title={l.action}>{libelleAction(l.action)}</td>
                  <td style={cellule}>{l.cible || '—'}</td>
                  <td style={cellule}>{l.ip || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );

  if (embarque) return <div style={{ padding: 4 }}>{carte}</div>;
  return (
    <div onClick={onFermer} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1002, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()}>{carte}</div>
    </div>
  );
}
