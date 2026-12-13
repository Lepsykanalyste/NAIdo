import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const vide = { article_id: '', emplacement_id: '', qte: '', numero_lot: '', date_dlc: '', prix_unitaire: '', notes: '' };

// Vue V2 du stock : mêmes appels que la vue classique (inventaire, résumé, articles, emplacements, entrées et sorties).
// Lots, mouvements, emplacements et création de lot restent dans la gestion avancée.
export default function StockV2({ onAvance, financier = false }) {
  const [inventaire, setInventaire] = useState([]);
  const [resume, setResume] = useState({});
  const [articles, setArticles] = useState([]);
  const [emplacements, setEmplacements] = useState([]);
  const [erreur, setErreur] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState('tous'); // tous | alerte | rupture
  const [mouvement, setMouvement] = useState(null); // 'entree' | 'sortie' | null
  const [form, setForm] = useState(vide);
  const [occupe, setOccupe] = useState(false);

  const charger = async () => {
    try {
      const [inv, res, arts, empl] = await Promise.all([
        axios.get('/api/stock/inventaire'),
        axios.get('/api/stock/resume').catch(() => ({ data: {} })),
        axios.get('/api/articles').catch(() => ({ data: [] })),
        axios.get('/api/emplacements').catch(() => ({ data: [] })),
      ]);
      setInventaire(Array.isArray(inv.data) ? inv.data : []);
      setResume(res.data || {});
      setArticles(Array.isArray(arts.data) ? arts.data : []);
      setEmplacements(Array.isArray(empl.data) ? empl.data : []);
      setErreur(false);
    } catch {
      setErreur(true);
    }
  };
  useEffect(() => { charger(); }, []);

  const nbAlertes = resume.nb_alertes ?? inventaire.filter(a => a.alerte_stock_bas).length;
  const nbArticles = resume.nb_articles ?? inventaire.length;
  const nbExpires = resume.nb_lots_expires ?? 0;
  const nbProches = resume.nb_lots_proches ?? 0;

  const lignes = useMemo(() => inventaire.filter(a => {
    const q = Number(a.qte_disponible || 0);
    if (filtre === 'alerte' && !a.alerte_stock_bas) return false;
    if (filtre === 'rupture' && q !== 0) return false;
    if (recherche) {
      const t = `${a.article_code || a.code || ''} ${a.designation || ''} ${a.emplacement_code || ''}`.toLowerCase();
      if (!t.includes(recherche.toLowerCase())) return false;
    }
    return true;
  }), [inventaire, filtre, recherche]);

  const ouvrir = (type, article_id = '') => {
    setMouvement(type);
    setForm({ ...vide, article_id });
  };

  const enregistrer = async () => {
    if (!form.article_id) return toast.error('Sélectionnez un article');
    if (!form.qte || parseFloat(form.qte) <= 0) return toast.error('Quantité invalide');
    const entree = mouvement === 'entree';
    const payload = {
      article_id: form.article_id,
      emplacement_id: form.emplacement_id || null,
      qte: parseFloat(form.qte),
      notes: form.notes || null,
      type_mouvement: entree ? 'entree_manuelle' : 'sortie_manuelle',
    };
    if (entree) {
      payload.numero_lot = form.numero_lot || null;
      payload.date_dlc = form.date_dlc || null;
      payload.prix_unitaire = parseFloat(form.prix_unitaire) || 0;
    }
    setOccupe(true);
    try {
      await axios.post(entree ? '/api/stock/entree' : '/api/stock/sortie', payload);
      toast.success(entree ? 'Entrée enregistrée ✓' : 'Sortie enregistrée ✓');
      setMouvement(null);
      setForm(vide);
      await charger();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Erreur entrée/sortie');
    } finally {
      setOccupe(false);
    }
  };

  const entree = mouvement === 'entree';

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Stock</h1>
          <p className="v2-assist-sous">État du stock par article, alertes et entrées ou sorties.</p>
        </div>
        <button type="button" className="v2-btn" onClick={onAvance}>Gestion avancée (lots, mouvements, emplacements)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Stock indisponible.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#087eaf' }}>
          <div className="v2-stat-libelle">Articles en stock</div>
          <div className="v2-stat-valeur">{nbArticles}</div>
        </div>
        {financier && (
          <div className="v2-stat" style={{ borderTopColor: '#15803d' }}>
            <div className="v2-stat-libelle">Valeur totale</div>
            <div className="v2-stat-valeur">{`${parseFloat(resume.valeur_totale || 0).toLocaleString('fr-FR')} FCFA`}</div>
          </div>
        )}
        <div className={'v2-stat' + (nbAlertes > 0 ? ' v2-stat--alerte' : '')} style={{ borderTopColor: nbAlertes > 0 ? '#dc2626' : '#15803d' }}>
          <div className="v2-stat-libelle">Alertes stock bas</div>
          <div className="v2-stat-valeur">{nbAlertes}</div>
        </div>
        <div className={'v2-stat' + (nbExpires > 0 ? ' v2-stat--alerte' : '')} style={{ borderTopColor: nbExpires > 0 ? '#dc2626' : '#15803d' }}>
          <div className="v2-stat-libelle">Lots expirés</div>
          <div className="v2-stat-valeur">{nbExpires}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#d97706' }}>
          <div className="v2-stat-libelle">DLC dans 30 jours</div>
          <div className="v2-stat-valeur">{nbProches}</div>
        </div>
      </div>

      <div className="v2-filtres">
        <input className="v2-champ" type="search" value={recherche} onChange={e => setRecherche(e.target.value)}
          placeholder="Rechercher un article, un code, un emplacement" aria-label="Rechercher dans le stock" />
        <div className="v2-chips-periode" role="group" aria-label="Filtrer">
          {[['tous', 'Tous'], ['alerte', 'Alertes stock bas'], ['rupture', 'Ruptures']].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={filtre === id}
              className={'v2-chip' + (filtre === id ? ' v2-chip--actif' : '')} onClick={() => setFiltre(id)}>{label}</button>
          ))}
        </div>
        <button type="button" className="v2-btn v2-btn--ok" onClick={() => ouvrir('entree')}>+ Entrée</button>
        <button type="button" className="v2-btn v2-btn--ko" onClick={() => ouvrir('sortie')}>− Sortie</button>
      </div>

      {mouvement && (
        <section className={'v2-bloc v2-stock-form ' + (entree ? 'v2-stock-form--entree' : 'v2-stock-form--sortie')} aria-label={entree ? 'Entrée de stock' : 'Sortie de stock'}>
          <header className="v2-stock-form-entete">
            <b>{entree ? '+ Entrée de stock' : '− Sortie de stock'}</b>
            <button type="button" className="v2-btn" onClick={() => setMouvement(null)} aria-label="Fermer">✕</button>
          </header>
          <div className="v2-form-grille">
            <label>Article *
              <select className="v2-champ" value={form.article_id} onChange={e => setForm({ ...form, article_id: e.target.value })}>
                <option value="">Sélectionner</option>
                {articles.map(a => <option key={a.id} value={a.id}>{a.code} — {a.designation}</option>)}
              </select>
            </label>
            <label>Emplacement
              <select className="v2-champ" value={form.emplacement_id} onChange={e => setForm({ ...form, emplacement_id: e.target.value })}>
                <option value="">Non précisé</option>
                {emplacements.map(e => <option key={e.id} value={e.id}>{e.code} — {e.libelle}</option>)}
              </select>
            </label>
            <label>Quantité *
              <input className="v2-champ" type="number" min="0" step="any" value={form.qte} onChange={e => setForm({ ...form, qte: e.target.value })} />
            </label>
            {entree && (
              <>
                <label>N° de lot
                  <input className="v2-champ" value={form.numero_lot} onChange={e => setForm({ ...form, numero_lot: e.target.value })} />
                </label>
                <label>DLC
                  <input className="v2-champ" type="date" value={form.date_dlc} onChange={e => setForm({ ...form, date_dlc: e.target.value })} />
                </label>
                <label>Prix unitaire
                  <input className="v2-champ" type="number" min="0" step="any" value={form.prix_unitaire} onChange={e => setForm({ ...form, prix_unitaire: e.target.value })} />
                </label>
              </>
            )}
            <label className="v2-form-large">Motif ou référence
              <input className="v2-champ" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Motif, référence…" />
            </label>
          </div>
          <footer className="v2-user-actions">
            <button type="button" className={'v2-btn ' + (entree ? 'v2-btn--ok' : 'v2-btn--ko')} disabled={occupe} onClick={enregistrer}>
              ✓ Confirmer {entree ? "l'entrée" : 'la sortie'}
            </button>
            <button type="button" className="v2-btn" onClick={() => setMouvement(null)}>Annuler</button>
          </footer>
        </section>
      )}

      {!erreur && inventaire.length === 0 && <p className="v2-msg">Chargement du stock…</p>}
      {!erreur && inventaire.length > 0 && lignes.length === 0 && <p className="v2-msg">Aucun article ne correspond au filtre.</p>}

      <div className="v2-stock-grille">
        {lignes.map(a => {
          const q = Number(a.qte_disponible || 0);
          const rupture = q === 0;
          return (
            <article key={a.id} className={'v2-bloc v2-stock-carte' + (a.alerte_stock_bas ? ' v2-stock-carte--alerte' : '')}>
              <header className="v2-stock-carte-tete">
                <div>
                  <span className="v2-stock-code">{a.article_code || a.code}</span>
                  <b>{a.designation}</b>
                </div>
                {a.alerte_stock_bas && <span className="v2-pill v2-pill--ko">Stock bas</span>}
              </header>
              <div className={'v2-stock-quantite ' + (rupture ? 'v2-stock-quantite--ko' : 'v2-stock-quantite--ok')}>
                {q.toFixed(3)} <small>{a.unite || ''}</small>
              </div>
              <div className="v2-stock-meta">
                <span>{a.emplacement_code || 'Emplacement non défini'}{a.emplacement_libelle ? ` · ${a.emplacement_libelle}` : ''}</span>
                <span>{a.atelier_code ? `Atelier ${a.atelier_code}` : ''}</span>
                {financier && <span>Valeur : {`${parseFloat(a.valeur_stock || 0).toLocaleString('fr-FR')} FCFA`}</span>}
              </div>
              <footer className="v2-user-actions">
                <button type="button" className="v2-btn v2-btn--ok" onClick={() => ouvrir('entree', a.id)}>+ Entrée</button>
                <button type="button" className="v2-btn v2-btn--ko" onClick={() => ouvrir('sortie', a.id)}>− Sortie</button>
              </footer>
            </article>
          );
        })}
      </div>
    </div>
  );
}
