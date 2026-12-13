import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const TYPES = [['', 'Tous'], ['B2B', 'B2B · Entreprises'], ['B2C', 'B2C · Particuliers'], ['B2G', 'B2G · Publics']];
const VIDE = { code: '', type: 'B2B', raison_sociale: '', contact_nom: '', telephone: '', email: '', adresse: '', ville: '', pays: 'Algérie', nif: '', rc: '', condition_paiement: '30_jours', delai_paiement_jours: '30', credit_limite: '0', notes: '' };
const CHAMPS = [
  ['Code *', 'code'], ['Raison sociale *', 'raison_sociale'], ['Type', 'type'], ['Contact', 'contact_nom'],
  ['Téléphone', 'telephone'], ['Email', 'email'], ['Adresse', 'adresse'], ['Ville', 'ville'],
  ['Pays', 'pays'], ['NIF', 'nif'], ['RC', 'rc'], ['Crédit limite', 'credit_limite'], ['Notes', 'notes'],
];
const COULEUR_TYPE = { B2B: '#1d4ed8', B2C: '#15803d', B2G: '#92400e' };

// Vue V2 des clients : mêmes appels que la vue classique (liste, création, modification).
export default function ClientsV2({ onAvance }) {
  const [clients, setClients] = useState([]);
  const [recherche, setRecherche] = useState('');
  const [type, setType] = useState('');
  const [erreur, setErreur] = useState(false);
  const [form, setForm] = useState(null); // null = fermé ; { ...champs, _id? } = ouvert
  const [occupe, setOccupe] = useState(false);

  const charger = async () => {
    try {
      const { data } = await axios.get('/api/vente/clients');
      setClients(Array.isArray(data) ? data : []);
      setErreur(false);
    } catch {
      setErreur(true);
    }
  };
  useEffect(() => { charger(); }, []);

  const compte = (t) => clients.filter(c => c.type === t).length;

  const visibles = useMemo(() => clients.filter(c => {
    if (type && c.type !== type) return false;
    if (!recherche) return true;
    return `${c.code || ''} ${c.raison_sociale || ''} ${c.ville || ''} ${c.telephone || ''}`.toLowerCase().includes(recherche.toLowerCase());
  }), [clients, type, recherche]);

  const ouvrir = (c = null) => {
    if (!c) return setForm({ ...VIDE });
    setForm({
      ...VIDE, ...c,
      contact_nom: c.contact_nom || '', telephone: c.telephone || '', email: c.email || '',
      adresse: c.adresse || '', ville: c.ville || '', pays: c.pays || 'Algérie', nif: c.nif || '',
      rc: c.rc || '', condition_paiement: c.condition_paiement || '30_jours',
      delai_paiement_jours: c.delai_paiement_jours || 30, credit_limite: c.credit_limite || 0, notes: c.notes || '',
      _id: c.id,
    });
  };

  const sauvegarder = async () => {
    if (!form.code || !form.raison_sociale) return toast.error('Code et raison sociale requis');
    const { _id, ...corps } = form;
    setOccupe(true);
    try {
      if (_id) await axios.put(`/api/vente/clients/${_id}`, corps);
      else await axios.post('/api/vente/clients', corps);
      toast.success(_id ? 'Client mis à jour' : 'Client créé');
      setForm(null);
      await charger();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Erreur');
    } finally {
      setOccupe(false);
    }
  };

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Clients</h1>
          <p className="v2-assist-sous">Fiches clients, types et soldes.</p>
        </div>
        <div className="v2-user-actions">
          <button type="button" className="v2-btn v2-btn--ok" onClick={() => ouvrir()}>+ Nouveau client</button>
          <button type="button" className="v2-btn" onClick={onAvance}>Gestion avancée</button>
        </div>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Clients indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Clients</div>
          <div className="v2-stat-valeur">{clients.length}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#1d4ed8' }}>
          <div className="v2-stat-libelle">B2B · Entreprises</div>
          <div className="v2-stat-valeur">{compte('B2B')}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#15803d' }}>
          <div className="v2-stat-libelle">B2C · Particuliers</div>
          <div className="v2-stat-valeur">{compte('B2C')}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#d97706' }}>
          <div className="v2-stat-libelle">B2G · Publics</div>
          <div className="v2-stat-valeur">{compte('B2G')}</div>
        </div>
      </div>

      <div className="v2-filtres">
        <input className="v2-champ" type="search" value={recherche} onChange={e => setRecherche(e.target.value)}
          placeholder="Rechercher un client, un code, une ville" aria-label="Rechercher un client" />
        <div className="v2-chips-periode" role="group" aria-label="Filtrer par type">
          {TYPES.map(([id, label]) => (
            <button key={id || 'tous'} type="button" aria-pressed={type === id}
              className={'v2-chip' + (type === id ? ' v2-chip--actif' : '')} onClick={() => setType(id)}>{label}</button>
          ))}
        </div>
      </div>

      {form && (
        <section className="v2-bloc v2-stock-form v2-stock-form--entree" aria-label={form._id ? 'Modifier le client' : 'Nouveau client'}>
          <header className="v2-stock-form-entete">
            <b>{form._id ? 'Modifier le client' : 'Nouveau client'}</b>
            <button type="button" className="v2-btn" onClick={() => setForm(null)} aria-label="Fermer">✕</button>
          </header>
          <div className="v2-form-grille">
            {CHAMPS.map(([libelle, cle]) => (
              <label key={cle} className={cle === 'notes' ? 'v2-form-large' : ''}>{libelle}
                {cle === 'type' ? (
                  <select className="v2-champ" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                    <option value="B2B">B2B — Entreprise</option>
                    <option value="B2C">B2C — Particulier</option>
                    <option value="B2G">B2G — Gouvernement</option>
                  </select>
                ) : (
                  <input className="v2-champ" type={cle === 'email' ? 'email' : cle === 'credit_limite' ? 'number' : 'text'}
                    value={form[cle] ?? ''} onChange={e => setForm({ ...form, [cle]: e.target.value })} />
                )}
              </label>
            ))}
          </div>
          <footer className="v2-user-actions">
            <button type="button" className="v2-btn v2-btn--ok" disabled={occupe} onClick={sauvegarder}>
              {form._id ? '✓ Enregistrer' : '✓ Créer'}
            </button>
            <button type="button" className="v2-btn" onClick={() => setForm(null)}>Annuler</button>
          </footer>
        </section>
      )}

      {!erreur && clients.length === 0 && <p className="v2-msg">Aucun client pour l’instant. Créez le premier.</p>}
      {!erreur && clients.length > 0 && visibles.length === 0 && <p className="v2-msg">Aucun client ne correspond au filtre.</p>}

      <div className="v2-stock-grille">
        {visibles.map(c => {
          const solde = parseFloat(c.solde_actuel || 0);
          return (
            <article key={c.id} className="v2-bloc v2-stock-carte" style={{ boxShadow: `inset 4px 0 0 ${COULEUR_TYPE[c.type] || '#6b7280'}, 0 2px 10px #223a5312` }}>
              <header className="v2-stock-carte-tete">
                <div>
                  <span className="v2-stock-code">{c.code}</span>
                  <b>{c.raison_sociale}</b>
                </div>
                <span className="v2-pill" style={{ color: COULEUR_TYPE[c.type] || '#374151' }}>{c.type}</span>
              </header>
              <div className={'v2-stock-quantite ' + (solde < 0 ? 'v2-stock-quantite--ko' : '')} style={{ fontSize: 22 }}>
                {solde.toFixed(2)} <small>FCFA</small>
              </div>
              <div className="v2-stock-meta">
                <span>{c.ville || 'Ville non renseignée'}{c.pays ? ` · ${c.pays}` : ''}</span>
                <span>Tél. : {c.telephone || '—'}</span>
                {c.email && <span>{c.email}</span>}
              </div>
              <footer className="v2-user-actions">
                <button type="button" className="v2-btn" onClick={() => ouvrir(c)}>✏ Modifier</button>
              </footer>
            </article>
          );
        })}
      </div>
    </div>
  );
}
