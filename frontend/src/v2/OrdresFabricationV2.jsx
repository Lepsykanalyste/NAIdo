import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const STATUTS = [
  ['planifie', 'Planifié', '#0369a1'], ['lance', 'Lancé', '#7c3aed'], ['en_cours', 'En cours', '#d97706'],
  ['termine', 'Terminé', '#15803d'], ['annule', 'Annulé', '#dc2626'],
];
const LIBELLE = Object.fromEntries(STATUTS.map(([id, l]) => [id, l]));
const COULEUR = Object.fromEntries(STATUTS.map(([id, , c]) => [id, c]));

// Vue V2 des ordres de fabrication : synthèse cliquable par statut, avancement et livraison.
// Création, lancement, démarrage et clôture restent dans la gestion avancée (règles de production inchangées).
export default function OrdresFabricationV2({ onAvance }) {
  const [ofs, setOfs] = useState([]);
  const [erreur, setErreur] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [statut, setStatut] = useState('');

  const charger = async () => {
    try {
      const { data } = await axios.get('/api/of');
      setOfs(Array.isArray(data) ? data : []);
      setErreur(false);
    } catch {
      setErreur(true);
    }
  };
  useEffect(() => { charger(); }, []);

  const compte = (s) => ofs.filter(o => o.statut === s).length;

  const visibles = useMemo(() => ofs.filter(o => {
    if (statut && o.statut !== statut) return false;
    if (!recherche) return true;
    return `${o.numero_of || ''} ${o.article_nom || ''} ${o.client_nom || ''}`.toLowerCase().includes(recherche.toLowerCase());
  }), [ofs, statut, recherche]);

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Ordres de fabrication</h1>
          <p className="v2-assist-sous">Suivi des OF : avancement, livraison prévue et statut.</p>
        </div>
        <button type="button" className="v2-btn" onClick={onAvance}>Gestion avancée (création, lancement, clôture)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Ordres de fabrication indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        {STATUTS.map(([id, label, couleur]) => (
          <button key={id} type="button" aria-pressed={statut === id} onClick={() => setStatut(statut === id ? '' : id)}
            className={'v2-stat v2-stat--clic' + (statut === id ? ' v2-chip--actif' : '')} style={{ borderTopColor: couleur, textAlign: 'left' }}>
            <div className="v2-stat-libelle">{label}</div>
            <div className="v2-stat-valeur">{compte(id)}</div>
          </button>
        ))}
      </div>

      <div className="v2-filtres">
        <input className="v2-champ" type="search" value={recherche} onChange={e => setRecherche(e.target.value)}
          placeholder="Rechercher un N° OF, un article, un client" aria-label="Rechercher un ordre de fabrication" />
        {statut && <button type="button" className="v2-chip" onClick={() => setStatut('')}>Effacer le filtre « {LIBELLE[statut]} »</button>}
      </div>

      {!erreur && ofs.length === 0 && <p className="v2-msg">Aucun ordre de fabrication pour l’instant.</p>}
      {!erreur && ofs.length > 0 && visibles.length === 0 && <p className="v2-msg">Aucun OF ne correspond au filtre.</p>}

      <div className="v2-stock-grille">
        {visibles.map(o => {
          const cible = parseFloat(o.quantite_cible) || 0;
          const prod = parseFloat(o.quantite_produite) || 0;
          const pct = cible > 0 ? Math.min(100, Math.round((prod / cible) * 100)) : 0;
          return (
            <article key={o.id} className="v2-bloc v2-stock-carte" style={{ boxShadow: `inset 4px 0 0 ${COULEUR[o.statut] || '#6b7280'}, 0 2px 10px #223a5312` }}>
              <header className="v2-stock-carte-tete">
                <div>
                  <span className="v2-stock-code">{o.numero_of}</span>
                  <b>{o.article_nom || '—'}</b>
                </div>
                <span className="v2-pill" style={{ color: COULEUR[o.statut] || '#6b7280' }}>{LIBELLE[o.statut] || o.statut}</span>
              </header>
              <div className="v2-stock-meta">
                <span>Client : {o.client_nom || '—'}</span>
                <span>Livraison prévue : {o.date_livraison_prevue ? new Date(o.date_livraison_prevue).toLocaleDateString('fr-FR') : '—'}</span>
                <span>Avancement : {prod.toLocaleString('fr-FR')} / {cible.toLocaleString('fr-FR')} ({pct}%)</span>
              </div>
              <div className="v2-progres" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`Avancement ${o.numero_of}`}>
                <span style={{ width: `${pct}%`, background: COULEUR[o.statut] || '#087eaf' }} />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
