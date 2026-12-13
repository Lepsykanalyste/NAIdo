import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const VIDE = { code: '', raison_sociale: '', contact_nom: '', telephone: '', email: '', adresse: '', ville: '', pays: 'Algérie', nif: '', condition_paiement: '30_jours', delai_paiement_jours: '30', notes: '' };
const CHAMPS = [
  ['Code *', 'code'], ['Raison sociale *', 'raison_sociale'], ['Contact', 'contact_nom'], ['Téléphone', 'telephone'],
  ['Email', 'email'], ['Adresse', 'adresse'], ['Ville', 'ville'], ['NCC', 'nif'], ['Notes', 'notes'],
];

// Vue V2 des fournisseurs : mêmes appels que la vue classique (liste, création, modification).
export default function FournisseursV2({ onAvance }) {
  const [fournisseurs, setFournisseurs] = useState([]);
  const [recherche, setRecherche] = useState('');
  const [erreur, setErreur] = useState(false);
  const [form, setForm] = useState(null);
  const [occupe, setOccupe] = useState(false);

  const charger = async () => {
    try {
      const { data } = await axios.get('/api/achat/fournisseurs');
      setFournisseurs(Array.isArray(data) ? data : []);
      setErreur(false);
    } catch {
      setErreur(true);
    }
  };
  useEffect(() => { charger(); }, []);

  const visibles = useMemo(() => fournisseurs.filter(f => {
    if (!recherche) return true;
    return `${f.code || ''} ${f.raison_sociale || ''} ${f.ville || ''} ${f.contact_nom || ''}`.toLowerCase().includes(recherche.toLowerCase());
  }), [fournisseurs, recherche]);

  const ouvrir = (f = null) => {
    if (!f) return setForm({ ...VIDE });
    setForm({
      ...VIDE, ...f,
      contact_nom: f.contact_nom || '', telephone: f.telephone || '', email: f.email || '', adresse: f.adresse || '',
      ville: f.ville || '', pays: f.pays || 'Algérie', nif: f.nif || '', condition_paiement: f.condition_paiement || '30_jours',
      delai_paiement_jours: f.delai_paiement_jours || 30, notes: f.notes || '', _id: f.id,
    });
  };

  const sauvegarder = async () => {
    if (!form.code || !form.raison_sociale) return toast.error('Code et raison sociale requis');
    const { _id, ...corps } = form;
    setOccupe(true);
    try {
      if (_id) await axios.put(`/api/achat/fournisseurs/${_id}`, corps);
      else await axios.post('/api/achat/fournisseurs', corps);
      toast.success(_id ? 'Fournisseur mis à jour' : 'Fournisseur créé');
      setForm(null);
      await charger();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Erreur');
    } finally {
      setOccupe(false);
    }
  };

  const avecContact = fournisseurs.filter(f => f.contact_nom).length;
  const avecTel = fournisseurs.filter(f => f.telephone).length;

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Fournisseurs</h1>
          <p className="v2-assist-sous">Fiches fournisseurs et coordonnées de contact.</p>
        </div>
        <div className="v2-user-actions">
          <button type="button" className="v2-btn v2-btn--ok" onClick={() => ouvrir()}>+ Nouveau fournisseur</button>
          <button type="button" className="v2-btn" onClick={onAvance}>Gestion avancée</button>
        </div>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Fournisseurs indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#6d28d9' }}>
          <div className="v2-stat-libelle">Fournisseurs</div>
          <div className="v2-stat-valeur">{fournisseurs.length}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Avec contact</div>
          <div className="v2-stat-valeur">{avecContact}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#15803d' }}>
          <div className="v2-stat-libelle">Avec téléphone</div>
          <div className="v2-stat-valeur">{avecTel}</div>
        </div>
      </div>

      <div className="v2-filtres">
        <input className="v2-champ" type="search" value={recherche} onChange={e => setRecherche(e.target.value)}
          placeholder="Rechercher un fournisseur, un code, un contact" aria-label="Rechercher un fournisseur" />
      </div>

      {form && (
        <section className="v2-bloc v2-stock-form v2-stock-form--entree" aria-label={form._id ? 'Modifier le fournisseur' : 'Nouveau fournisseur'}>
          <header className="v2-stock-form-entete">
            <b>{form._id ? 'Modifier le fournisseur' : 'Nouveau fournisseur'}</b>
            <button type="button" className="v2-btn" onClick={() => setForm(null)} aria-label="Fermer">✕</button>
          </header>
          <div className="v2-form-grille">
            {CHAMPS.map(([libelle, cle]) => (
              <label key={cle} className={cle === 'notes' ? 'v2-form-large' : ''}>{libelle}
                <input className="v2-champ" value={form[cle] ?? ''} onChange={e => setForm({ ...form, [cle]: e.target.value })} />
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

      {!erreur && fournisseurs.length === 0 && <p className="v2-msg">Aucun fournisseur pour l’instant. Créez le premier.</p>}
      {!erreur && fournisseurs.length > 0 && visibles.length === 0 && <p className="v2-msg">Aucun fournisseur ne correspond à la recherche.</p>}

      <div className="v2-stock-grille">
        {visibles.map(f => (
          <article key={f.id} className="v2-bloc v2-stock-carte" style={{ boxShadow: 'inset 4px 0 0 #6d28d9, 0 2px 10px #223a5312' }}>
            <header className="v2-stock-carte-tete">
              <div>
                <span className="v2-stock-code">{f.code}</span>
                <b>{f.raison_sociale}</b>
              </div>
            </header>
            <div className="v2-stock-meta">
              <span>Contact : {f.contact_nom || '—'}</span>
              <span>Tél. : {f.telephone || '—'}</span>
              <span>{f.ville || 'Ville non renseignée'}{f.pays ? ` · ${f.pays}` : ''}</span>
            </div>
            <footer className="v2-user-actions">
              <button type="button" className="v2-btn" onClick={() => ouvrir(f)}>✏ Modifier</button>
            </footer>
          </article>
        ))}
      </div>
    </div>
  );
}
