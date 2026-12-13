import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const FILTRES = [
  ['produit_fini', 'Produits finis'],
  ['article_divers', 'Articles divers'],
  ['tous', 'Tous (hors matières premières)'],
];
const LIBELLE_TYPE = { produit_fini: 'Produit fini', article_divers: 'Article divers' };
const fcfa = (n) => `${parseFloat(n || 0).toLocaleString('fr-FR')} FCFA`;

// Vue V2 des articles : liste, recherche, filtres par type et indicateurs.
// Création, modification, composition et densité restent dans la gestion avancée (règles métier inchangées).
export default function ArticlesV2({ onAvance }) {
  const [articles, setArticles] = useState([]);
  const [erreur, setErreur] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [type, setType] = useState('produit_fini');

  const charger = async () => {
    try {
      const { data } = await axios.get('/api/articles?exclure_mp=true');
      setArticles(Array.isArray(data) ? data : []);
      setErreur(false);
    } catch {
      setErreur(true);
    }
  };
  useEffect(() => { charger(); }, []);

  const visibles = useMemo(() => articles.filter(a => {
    if (type !== 'tous' && a.type_article !== type) return false;
    if (!recherche) return true;
    return `${a.code || ''} ${a.designation || ''} ${a.famille_libelle || ''}`.toLowerCase().includes(recherche.toLowerCase());
  }), [articles, type, recherche]);

  const nbProduits = articles.filter(a => a.type_article === 'produit_fini').length;
  const nbDivers = articles.filter(a => a.type_article === 'article_divers').length;
  const nbSansDensite = articles.filter(a => a.type_article === 'produit_fini' && !a.densite).length;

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

      {!erreur && articles.length === 0 && <p className="v2-msg">Chargement des articles…</p>}
      {!erreur && articles.length > 0 && visibles.length === 0 && <p className="v2-msg">Aucun article ne correspond au filtre.</p>}

      <div className="v2-stock-grille">
        {visibles.map(a => (
          <article key={a.id} className="v2-bloc v2-stock-carte" style={{ boxShadow: `inset 4px 0 0 ${a.type_article === 'article_divers' ? '#6d28d9' : '#087eaf'}, 0 2px 10px #223a5312` }}>
            <header className="v2-stock-carte-tete">
              <div>
                <span className="v2-stock-code">{a.code}</span>
                <b>{a.designation}</b>
              </div>
              <span className="v2-pill">{LIBELLE_TYPE[a.type_article] || a.type_article}</span>
            </header>
            <div className="v2-stock-quantite" style={{ fontSize: 20 }}>{fcfa(a.prix_vente)}</div>
            <div className="v2-stock-meta">
              <span>Famille : {a.famille_libelle || '—'}</span>
              <span>Unité : {a.unite_code || a.unite || '—'}</span>
              <span>Densité : {a.densite ? parseFloat(a.densite) : 'automatique (paramètre)'}</span>
              <span>Stock mini : {parseFloat(a.stock_mini || 0)}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
