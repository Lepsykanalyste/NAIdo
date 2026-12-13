import { useEffect, useState } from 'react';
import axios from 'axios';

const FILTRES = [
  ['produit_fini', 'Produits finis'],
  ['article_divers', 'Articles divers'],
  ['tous', 'Tous (hors matières premières)'],
];
const LIBELLE_TYPE = { produit_fini: 'Produit fini', article_divers: 'Article divers' };
// Apparence propre à chaque type : couleur d'accent, fond d'icône et icône.
const STYLE_TYPE = {
  produit_fini: { c: '#087eaf', bg: '#e0f2fe', icone: '📦' },
  article_divers: { c: '#6d28d9', bg: '#ede9fe', icone: '🧰' },
  matiere_premiere: { c: '#b45309', bg: '#fef3c7', icone: '🧱' },
};
const PAGE = 60;
const fcfa = (n) => `${parseFloat(n || 0).toLocaleString('fr-FR')} FCFA`;

// Vue V2 des articles : liste, recherche, filtres par type et indicateurs.
// Création, modification, composition et densité restent dans la gestion avancée (règles métier inchangées).
export default function ArticlesV2({ onAvance }) {
  const [articles, setArticles] = useState([]);
  const [total, setTotal] = useState(0);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [type, setType] = useState('produit_fini');
  const [compteurs, setCompteurs] = useState({ produits: 0, divers: 0, sansDensite: 0 });

  // Requête paginée côté serveur : filtres par type et recherche appliqués par l'API.
  const parametres = (offset) => {
    const p = { exclure_mp: 'true', limit: PAGE, offset };
    if (type !== 'tous') p.type_article = type;
    if (recherche.trim()) p.search = recherche.trim();
    return p;
  };

  const charger = async (reinitialiser) => {
    const offset = reinitialiser ? 0 : articles.length;
    setChargement(true);
    try {
      const { data } = await axios.get('/api/articles', { params: parametres(offset) });
      const lignes = Array.isArray(data) ? data : [];
      setArticles(reinitialiser ? lignes : [...articles, ...lignes]);
      setTotal(lignes.length ? parseInt(lignes[0].total_count, 10) || 0 : (reinitialiser ? 0 : total));
      setErreur(false);
    } catch {
      setErreur(true);
    } finally {
      setChargement(false);
    }
  };

  // Recharge la première page à chaque changement de filtre ou de recherche.
  useEffect(() => { charger(true); }, [type, recherche]); // eslint-disable-line react-hooks/exhaustive-deps

  // Indicateurs : totaux exacts demandés au serveur (limit=1 ne renvoie qu'une ligne, mais total_count compte tout).
  useEffect(() => {
    const compter = async (params) => {
      const { data } = await axios.get('/api/articles', { params: { exclure_mp: 'true', limit: 1, offset: 0, ...params } });
      return Array.isArray(data) && data.length ? parseInt(data[0].total_count, 10) || 0 : 0;
    };
    Promise.all([
      compter({ type_article: 'produit_fini' }),
      compter({ type_article: 'article_divers' }),
      compter({ type_article: 'produit_fini', sans_densite: 'true' }),
    ]).then(([produits, divers, sansDensite]) => setCompteurs({ produits, divers, sansDensite }))
      .catch(() => {});
  }, []);

  const nbProduits = compteurs.produits;
  const nbDivers = compteurs.divers;
  const nbSansDensite = compteurs.sansDensite;

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Articles</h1>
          <p className="v2-assist-sous">Produits finis et articles divers. Les matières premières ont leur propre module.</p>
        </div>
        <button type="button" className="v2-btn v2-btn--ok" onClick={onAvance}>Créer ou modifier un article (gestion avancée)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Articles indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#087eaf' }}>
          <div className="v2-stat-libelle">Produits finis</div>
          <div className="v2-stat-valeur">{nbProduits}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#6d28d9' }}>
          <div className="v2-stat-libelle">Articles divers</div>
          <div className="v2-stat-valeur">{nbDivers}</div>
        </div>
        <div className={'v2-stat' + (nbSansDensite > 0 ? ' v2-stat--alerte' : '')} style={{ borderTopColor: nbSansDensite > 0 ? '#d97706' : '#15803d' }}>
          <div className="v2-stat-libelle">Produits sans densité</div>
          <div className="v2-stat-valeur">{nbSansDensite}</div>
        </div>
      </div>

      <div className="v2-filtres">
        <input className="v2-champ" type="search" value={recherche} onChange={e => setRecherche(e.target.value)}
          placeholder="Rechercher un code, une désignation, une famille" aria-label="Rechercher un article" />
        <div className="v2-chips-periode" role="group" aria-label="Filtrer par type">
          {FILTRES.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={type === id}
              className={'v2-chip' + (type === id ? ' v2-chip--actif' : '')} onClick={() => setType(id)}>{label}</button>
          ))}
        </div>
      </div>

      {!erreur && chargement && articles.length === 0 && <p className="v2-msg">Chargement des articles…</p>}
      {!erreur && !chargement && articles.length === 0 && <p className="v2-msg">Aucun article ne correspond au filtre.</p>}

      <div className="v2-stock-grille">
        {articles.map(a => {
          const st = STYLE_TYPE[a.type_article] || STYLE_TYPE.produit_fini;
          return (
          <article key={a.id} className="v2-bloc v2-stock-carte" style={{ boxShadow: `inset 6px 0 0 ${st.c}, 0 2px 10px #223a5312` }}>
            <header className="v2-stock-carte-tete">
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <span aria-hidden="true" style={{ width: 36, height: 36, borderRadius: 10, background: st.bg, display: 'grid', placeItems: 'center', fontSize: 18 }}>{st.icone}</span>
                <div>
                  <span className="v2-stock-code">{a.code}</span>
                  <b style={{ display: 'block' }}>{a.designation}</b>
                </div>
              </div>
              <span className="v2-pill" style={{ background: st.bg, color: st.c, borderColor: st.c }}>{LIBELLE_TYPE[a.type_article] || a.type_article}</span>
            </header>
            <div className="v2-stock-quantite" style={{ fontSize: 20 }}>{fcfa(a.prix_vente)}</div>
            <div className="v2-stock-meta">
              <span>Famille : {a.famille_libelle || '—'}</span>
              <span>Unité : {a.unite_code || a.unite || '—'}</span>
              <span>Densité : {a.densite ? parseFloat(a.densite) : 'automatique (paramètre)'}</span>
              <span>Stock mini : {parseFloat(a.stock_mini || 0)}</span>
            </div>
          </article>
          );
        })}
      </div>
      {articles.length < total && (
        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <button type="button" className="v2-btn" disabled={chargement} onClick={() => charger(false)}>
            {chargement ? 'Chargement…' : `Afficher plus (${total - articles.length} restants)`}
          </button>
        </div>
      )}
    </div>
  );
}
