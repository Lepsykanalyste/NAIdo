import { useEffect, useState } from 'react';
import axios from 'axios';

// Vues V2 des magasins : stock matières premières, stock interne AT3 et bons DBM.
// Lecture seule. Les entrées, lots, FIFO, exceptions et livraisons restent dans la gestion avancée.

const nombre = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
const fmt = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });

function Entete({ titre, sous, onAvance, libelleAvance }) {
  return (
    <div className="v2-stock-entete">
      <div>
        <h1 className="v2-assist-h1">{titre}</h1>
        <p className="v2-assist-sous">{sous}</p>
      </div>
      <button type="button" className="v2-btn" onClick={onAvance}>{libelleAvance}</button>
    </div>
  );
}

function Indicateurs({ items }) {
  return (
    <div className="v2-stats-grille v2-stock-kpis">
      {items.map(([libelle, valeur, couleur]) => (
        <div key={libelle} className="v2-stat" style={{ borderTopColor: couleur }}>
          <div className="v2-stat-libelle">{libelle}</div>
          <div className="v2-stat-valeur">{valeur}</div>
        </div>
      ))}
    </div>
  );
}

// ── Stock matières premières (magasin MP) ──
export function StockMPV2({ onAvance }) {
  const [articles, setArticles] = useState([]);
  const [erreur, setErreur] = useState(false);
  const [recherche, setRecherche] = useState('');

  useEffect(() => {
    axios.get('/api/dbm/stock-mp/liste')
      .then(({ data }) => { setArticles(Array.isArray(data) ? data : []); setErreur(false); })
      .catch(() => setErreur(true));
  }, []);

  const qte = (a) => nombre(a.qte_disponible ?? a.stock ?? a.quantite);
  const filtres = articles.filter(a => {
    const t = `${a.code || ''} ${a.designation || ''}`.toLowerCase();
    return !recherche || t.includes(recherche.toLowerCase());
  });
  const ruptures = articles.filter(a => qte(a) <= 0).length;

  return (
    <div className="v2-stock">
      <Entete titre="Stock matières premières" sous="Quantités disponibles au magasin MP." onAvance={onAvance} libelleAvance="Gestion avancée (lots, entrées)" />
      {erreur && <p className="v2-msg v2-msg--erreur">Stock MP indisponible.</p>}
      <Indicateurs items={[
        ['Articles', articles.length, '#0369a1'],
        ['En rupture', ruptures, ruptures > 0 ? '#dc2626' : '#15803d'],
        ['Quantité totale (kg)', fmt(articles.reduce((s, a) => s + qte(a), 0)), '#15803d'],
      ]} />
      <div className="v2-filtres">
        <input className="v2-champ" placeholder="Rechercher un code ou une désignation" value={recherche} onChange={e => setRecherche(e.target.value)} />
      </div>
      <div className="v2-stock-grille">
        {filtres.map(a => (
          <article key={a.id} className="v2-stock-carte" style={{ borderColor: qte(a) <= 0 ? '#fca5a5' : undefined }}>
            <div className="v2-stock-carte-tete"><strong>{a.code || '—'}</strong></div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#17415d' }}>{a.designation || '—'}</p>
            <p style={{ margin: '8px 0 0', fontSize: 20, fontWeight: 800, color: qte(a) <= 0 ? '#dc2626' : '#15803d' }}>{fmt(qte(a))} kg</p>
          </article>
        ))}
        {filtres.length === 0 && <p className="v2-msg">Aucune matière première trouvée.</p>}
      </div>
    </div>
  );
}

// ── Stock interne AT3 ──
export function StockAT3V2({ onAvance }) {
  const [stock, setStock] = useState([]);
  const [erreur, setErreur] = useState(false);
  const [recherche, setRecherche] = useState('');

  useEffect(() => {
    axios.get('/api/dbm/stock-at3/liste')
      .then(({ data }) => { setStock(Array.isArray(data) ? data : []); setErreur(false); })
      .catch(() => setErreur(true));
  }, []);

  const qte = (a) => nombre(a.quantite ?? a.stock ?? a.qte_disponible);
  const filtres = stock.filter(a => {
    const t = `${a.code || ''} ${a.designation || a.famille_libelle || ''}`.toLowerCase();
    return !recherche || t.includes(recherche.toLowerCase());
  });

  return (
    <div className="v2-stock">
      <Entete titre="Stock interne AT3" sous="Matières et produits en stock dans l'atelier 3." onAvance={onAvance} libelleAvance="Gestion avancée (mouvements, inventaire)" />
      {erreur && <p className="v2-msg v2-msg--erreur">Stock AT3 indisponible.</p>}
      <Indicateurs items={[
        ['Lignes en stock', stock.length, '#15803d'],
        ['Quantité totale (kg)', fmt(stock.reduce((s, a) => s + qte(a), 0)), '#0369a1'],
      ]} />
      <div className="v2-filtres">
        <input className="v2-champ" placeholder="Rechercher un code ou une désignation" value={recherche} onChange={e => setRecherche(e.target.value)} />
      </div>
      <div className="v2-stock-grille">
        {filtres.map((a, i) => (
          <article key={a.id ?? i} className="v2-stock-carte">
            <div className="v2-stock-carte-tete"><strong>{a.code || a.famille_libelle || '—'}</strong></div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#17415d' }}>{a.designation || '—'}</p>
            <p style={{ margin: '8px 0 0', fontSize: 20, fontWeight: 800, color: '#15803d' }}>{fmt(qte(a))} kg</p>
          </article>
        ))}
        {filtres.length === 0 && <p className="v2-msg">Aucun stock AT3 à afficher.</p>}
      </div>
    </div>
  );
}

// ── Bons DBM (demandes de besoins matières) ──
const STATUTS_DBM = {
  en_attente: { label: 'En attente', color: '#d97706', bg: '#fef3c7' },
  partiel: { label: 'Partiel', color: '#7c3aed', bg: '#f5f3ff' },
  en_preparation: { label: 'En préparation', color: '#0369a1', bg: '#e0f2fe' },
  livre: { label: 'Livré', color: '#15803d', bg: '#dcfce7' },
  annule: { label: 'Annulé', color: '#dc2626', bg: '#fee2e2' },
};

export function DbmV2({ onAvance }) {
  const [dbms, setDbms] = useState([]);
  const [filtre, setFiltre] = useState('tous');
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    axios.get('/api/dbm')
      .then(({ data }) => { setDbms(Array.isArray(data) ? data : []); setErreur(false); })
      .catch(() => setErreur(true));
  }, []);

  const compte = (s) => dbms.filter(d => d.statut === s).length;
  const visibles = filtre === 'tous' ? dbms : dbms.filter(d => d.statut === filtre);

  return (
    <div className="v2-stock">
      <Entete titre="Bons DBM" sous="Demandes de besoins matières : préparation et livraison." onAvance={onAvance} libelleAvance="Gestion avancée (créer, livrer, FIFO)" />
      {erreur && <p className="v2-msg v2-msg--erreur">Bons DBM indisponibles.</p>}
      <Indicateurs items={[
        ['Total', dbms.length, '#0369a1'],
        ...Object.entries(STATUTS_DBM).map(([cle, c]) => [c.label, compte(cle), c.color]),
      ]} />
      <div className="v2-filtres">
        <div className="v2-chips-periode">
          <button type="button" className={'v2-chip' + (filtre === 'tous' ? ' v2-chip--actif' : '')} onClick={() => setFiltre('tous')}>Tous</button>
          {Object.entries(STATUTS_DBM).map(([cle, c]) => (
            <button key={cle} type="button" className={'v2-chip' + (filtre === cle ? ' v2-chip--actif' : '')} onClick={() => setFiltre(cle)}>{c.label}</button>
          ))}
        </div>
      </div>
      <div className="v2-stock-grille">
        {visibles.map(d => {
          const cfg = STATUTS_DBM[d.statut] || { label: d.statut, color: '#6b7280', bg: '#f3f4f6' };
          return (
            <article key={d.id} className="v2-stock-carte">
              <div className="v2-stock-carte-tete">
                <strong>{d.numero_dbm || `DBM #${d.id}`}</strong>
                <span style={{ marginLeft: 'auto', background: cfg.bg, color: cfg.color, padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700 }}>{cfg.label}</span>
              </div>
              <p style={{ margin: '8px 0 0', fontSize: 12, color: '#586a7e' }}>
                {d.date_dbm || d.created_at ? new Date(d.date_dbm || d.created_at).toLocaleDateString('fr-FR') : ''}
              </p>
            </article>
          );
        })}
        {visibles.length === 0 && <p className="v2-msg">Aucun bon DBM pour ce filtre.</p>}
      </div>
    </div>
  );
}
