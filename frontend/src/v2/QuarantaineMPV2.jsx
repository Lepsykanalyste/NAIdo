import { useEffect, useState } from 'react';
import axios from 'axios';

// Vues V2 : Quarantaine AT3 (tickets en attente de décision) et Matières premières (liste).
// Lecture seule. La validation des tickets et la création d'articles restent dans la gestion avancée.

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

// ── Quarantaine AT3 ──
export function QuarantaineV2({ onAvance }) {
  const [tickets, setTickets] = useState([]);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    axios.get('/api/at3/quarantaine-tickets')
      .then(({ data }) => { setTickets(Array.isArray(data) ? data : []); setErreur(false); })
      .catch(() => setErreur(true));
  }, []);

  const poids = tickets.reduce((s, t) => s + nombre(t.poids_net_kg), 0);

  return (
    <div className="v2-stock">
      <Entete titre="Quarantaine AT3" sous="Produits en attente de décision (validation ou destination)." onAvance={onAvance} libelleAvance="Gestion avancée (valider, destination)" />
      {erreur && <p className="v2-msg v2-msg--erreur">Quarantaine indisponible.</p>}
      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: tickets.length > 0 ? '#d97706' : '#15803d' }}>
          <div className="v2-stat-libelle">Tickets en quarantaine</div>
          <div className="v2-stat-valeur">{tickets.length}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Poids net (kg)</div>
          <div className="v2-stat-valeur">{fmt(poids)}</div>
        </div>
      </div>
      <div className="v2-stock-grille">
        {tickets.map((t, i) => (
          <article key={t.id ?? i} className="v2-stock-carte" style={{ borderColor: '#fcd34d' }}>
            <div className="v2-stock-carte-tete">
              <strong>{t.numero_ticket || `Ticket #${t.id ?? i + 1}`}</strong>
              {t.numero_of && <small style={{ marginLeft: 'auto', color: '#586a7e' }}>OF {t.numero_of}</small>}
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#17415d' }}>{t.machine_code ? `Machine ${t.machine_code}` : '—'}</p>
            <p style={{ margin: '8px 0 0', fontSize: 18, fontWeight: 800, color: '#92400e' }}>{fmt(nombre(t.poids_net_kg))} kg</p>
          </article>
        ))}
        {tickets.length === 0 && !erreur && <p className="v2-msg">Aucun produit en quarantaine.</p>}
      </div>
    </div>
  );
}

// ── Matières premières (articles) ──
export function MatieresPremieresV2({ onAvance }) {
  const [articles, setArticles] = useState([]);
  const [erreur, setErreur] = useState(false);
  const [recherche, setRecherche] = useState('');

  useEffect(() => {
    axios.get('/api/articles', { params: { type_article: 'matiere_premiere' } })
      .then(({ data }) => { setArticles(Array.isArray(data) ? data : []); setErreur(false); })
      .catch(() => setErreur(true));
  }, []);

  const filtres = articles.filter(a => {
    const t = `${a.code || ''} ${a.designation || ''} ${a.famille_libelle || ''}`.toLowerCase();
    return !recherche || t.includes(recherche.toLowerCase());
  });

  return (
    <div className="v2-stock">
      <Entete titre="Matières premières" sous="Référentiel des matières premières." onAvance={onAvance} libelleAvance="Gestion avancée (créer, modifier)" />
      {erreur && <p className="v2-msg v2-msg--erreur">Matières premières indisponibles.</p>}
      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Matières premières</div>
          <div className="v2-stat-valeur">{articles.length}</div>
        </div>
      </div>
      <div className="v2-filtres">
        <input className="v2-champ" placeholder="Rechercher un code, une désignation ou une famille" value={recherche} onChange={e => setRecherche(e.target.value)} />
      </div>
      <div className="v2-stock-grille">
        {filtres.map(a => (
          <article key={a.id} className="v2-stock-carte" style={{ boxShadow: 'inset 6px 0 0 #b45309, 0 2px 10px #223a5312' }}>
            <div className="v2-stock-carte-tete">
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <span aria-hidden="true" style={{ width: 36, height: 36, borderRadius: 10, background: '#fef3c7', display: 'grid', placeItems: 'center', fontSize: 18 }}>🧱</span>
                <strong>{a.code || '—'}</strong>
              </div>
              <span className="v2-pill" style={{ background: '#fef3c7', color: '#b45309', borderColor: '#b45309' }}>Matière première</span>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#17415d' }}>{a.designation || '—'}</p>
          </article>
        ))}
        {filtres.length === 0 && <p className="v2-msg">Aucune matière première trouvée.</p>}
      </div>
    </div>
  );
}
