import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

// Couleur d'un rôle (identique à la vue classique)
const COULEUR_ROLE = {
  super_admin: '#7f1d1d', directeur: '#1e3a5f', chef_atelier: '#1d4ed8',
  responsable_qhse: '#92400e', responsable_rh: '#0891b2', technicien_regleur: '#059669',
  operateur: '#374151', controleur_qualite: '#6d28d9', comptable: '#9d174d',
  responsable_stock: '#065f46', commercial: '#b45309', technicien_gmao: '#7c3aed',
  emballeur: '#6b7280',
};

const initiales = (u) => `${(u.prenom || '')[0] || ''}${(u.nom || '')[0] || ''}`.toUpperCase() || '?';

// Vue V2 des utilisateurs : mêmes appels API que la vue classique (liste, activation, lien de mot de passe).
// La création, la modification détaillée, les droits et les postes restent dans la gestion avancée.
export default function UtilisateursV2({ onAvance }) {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [erreur, setErreur] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [filtreRole, setFiltreRole] = useState('');
  const [occupe, setOccupe] = useState(null);

  const charger = async () => {
    try {
      const [u, r] = await Promise.all([axios.get('/api/users'), axios.get('/api/users/roles')]);
      setUsers(Array.isArray(u.data) ? u.data : []);
      setRoles(Array.isArray(r.data) ? r.data : []);
      setErreur(false);
    } catch {
      setErreur(true);
    }
  };
  useEffect(() => { charger(); }, []);

  const libelleRole = (code) => roles.find(r => r.code === code)?.label || code || '—';

  const filtres = useMemo(() => users.filter(u =>
    (!filtreRole || u.role === filtreRole) &&
    (!recherche || `${u.nom} ${u.prenom} ${u.login}`.toLowerCase().includes(recherche.toLowerCase()))
  ), [users, filtreRole, recherche]);

  const nbActifs = users.filter(u => u.actif).length;

  const basculerActif = async (u) => {
    setOccupe(u.id);
    try {
      await axios.put(`/api/users/${u.id}`, { ...u, actif: !u.actif, atelier_id: u.atelier_id ? String(u.atelier_id) : '' });
      toast.success(u.actif ? 'Compte désactivé' : 'Compte activé');
      await charger();
    } catch (e) {
      toast.error(e.response?.data?.detail || e.response?.data?.error || 'Modification impossible');
    } finally {
      setOccupe(null);
    }
  };

  const envoyerLien = async (u) => {
    if (!u.email) return toast.error('Ce compte n\'a pas d\'adresse e-mail : renseignez-la dans la gestion avancée');
    setOccupe(u.id);
    try {
      await axios.post(`/api/users/${u.id}/lien-mot-de-passe`);
      toast.success('Lien envoyé à l\'adresse e-mail du compte ✓');
    } catch (e) {
      toast.error(e.response?.data?.error || 'Envoi impossible');
    } finally {
      setOccupe(null);
    }
  };

  return (
    <div className="v2-users">
      <div className="v2-users-entete">
        <div className="v2-kpis">
          <div className="v2-kpi"><span>Utilisateurs</span><b>{users.length}</b></div>
          <div className="v2-kpi v2-kpi--ok"><span>Actifs</span><b>{nbActifs}</b></div>
          <div className="v2-kpi v2-kpi--ko"><span>Inactifs</span><b>{users.length - nbActifs}</b></div>
        </div>
        <button type="button" className="v2-btn" onClick={onAvance}>Gestion avancée (création, droits, postes)</button>
      </div>

      <div className="v2-filtres">
        <input className="v2-champ" type="search" value={recherche} onChange={e => setRecherche(e.target.value)}
          placeholder="Rechercher : nom, prénom, login" aria-label="Rechercher un utilisateur" />
        <select className="v2-champ" value={filtreRole} onChange={e => setFiltreRole(e.target.value)} aria-label="Filtrer par rôle">
          <option value="">Tous les rôles</option>
          {roles.map(r => <option key={r.code} value={r.code}>{r.label}</option>)}
        </select>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Liste des utilisateurs indisponible.</p>}
      {!erreur && users.length === 0 && <p className="v2-msg">Chargement des utilisateurs…</p>}
      {!erreur && users.length > 0 && filtres.length === 0 && <p className="v2-msg">Aucun utilisateur ne correspond à la recherche.</p>}

      <div className="v2-user-grille">
        {filtres.map(u => {
          const couleur = COULEUR_ROLE[u.role] || '#374151';
          return (
            <article key={u.id} className={'v2-bloc v2-user' + (u.actif ? '' : ' v2-user--inactif')}>
              <header className="v2-user-tete">
                <span className="v2-avatar" style={{ background: couleur }} aria-hidden="true">{initiales(u)}</span>
                <div className="v2-user-nom">
                  <b>{u.prenom} {u.nom}</b>
                  <small>{u.login}</small>
                </div>
                <span className={'v2-pill ' + (u.actif ? 'v2-pill--ok' : 'v2-pill--ko')}>{u.actif ? 'Actif' : 'Inactif'}</span>
              </header>
              <div className="v2-user-role" style={{ color: couleur }}>{libelleRole(u.role)}</div>
              <div className="v2-user-info">{u.email || 'Pas d\'adresse e-mail'}{u.atelier_code ? ` · ${u.atelier_code}` : ''}</div>
              <footer className="v2-user-actions">
                <button type="button" className="v2-btn" disabled={occupe === u.id} onClick={() => basculerActif(u)}>
                  {u.actif ? 'Désactiver' : 'Activer'}
                </button>
                <button type="button" className="v2-btn" disabled={occupe === u.id} onClick={() => envoyerLien(u)}>
                  Lien mot de passe
                </button>
              </footer>
            </article>
          );
        })}
      </div>
    </div>
  );
}
