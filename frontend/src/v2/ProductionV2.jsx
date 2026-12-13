import { useEffect, useState } from 'react';
import axios from 'axios';

// Vues V2 : Suivi production (sessions en cours), Planning machines et Rapports journaliers.
// Lecture seule. Démarrage de session, planification et validation restent dans la gestion avancée.

const aujourdhui = () => new Date().toISOString().slice(0, 10);
const nombre = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
const fmt = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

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

// ── Suivi production : sessions actives ──
export function SuiviProductionV2({ onAvance }) {
  const [sessions, setSessions] = useState([]);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    const charger = () => axios.get('/api/sessions/actives')
      .then(({ data }) => { setSessions(Array.isArray(data) ? data : []); setErreur(false); })
      .catch(() => setErreur(true));
    charger();
    const iv = setInterval(charger, 30000);
    return () => clearInterval(iv);
  }, []);

  const validees = sessions.filter(s => s.regleur_valide).length;

  return (
    <div className="v2-stock">
      <Entete titre="Suivi production" sous="Sessions de production en cours, actualisées toutes les 30 secondes." onAvance={onAvance} libelleAvance="Gestion avancée (démarrer, arrêter)" />
      {erreur && <p className="v2-msg v2-msg--erreur">Sessions indisponibles.</p>}
      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Sessions actives</div>
          <div className="v2-stat-valeur">{sessions.length}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#15803d' }}>
          <div className="v2-stat-libelle">Régleur validé</div>
          <div className="v2-stat-valeur">{validees}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#d97706' }}>
          <div className="v2-stat-libelle">En attente régleur</div>
          <div className="v2-stat-valeur">{sessions.length - validees}</div>
        </div>
      </div>
      <div className="v2-stock-grille">
        {sessions.map((s, i) => (
          <article key={s.id ?? i} className="v2-stock-carte">
            <div className="v2-stock-carte-tete">
              <strong style={{ color: '#1d4ed8' }}>{s.numero_of || '—'}</strong>
              <span style={{ marginLeft: 'auto', background: s.regleur_valide ? '#dcfce7' : '#fef3c7', color: s.regleur_valide ? '#15803d' : '#92400e', padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700 }}>
                {s.regleur_valide ? '✓ Régleur validé' : '⏳ Attente régleur'}
              </span>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#17415d' }}>{s.article || '—'} · {s.machine_nom || '—'}</p>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#586a7e' }}>Opérateur : {s.operateur_nom || '—'} · Shift : {s.shift_nom || '—'}</p>
            {s.heure_debut && <p style={{ margin: '4px 0 0', fontSize: 11, color: '#9ca3af' }}>Depuis {new Date(s.heure_debut).toLocaleTimeString('fr-FR')}</p>}
          </article>
        ))}
        {sessions.length === 0 && !erreur && <p className="v2-msg">Aucune session de production en cours.</p>}
      </div>
    </div>
  );
}

// ── Planning machines (par jour) ──
export function PlanningMachinesV2({ onAvance }) {
  const [date, setDate] = useState(aujourdhui());
  const [planning, setPlanning] = useState([]);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    axios.get('/api/planning', { params: { date } })
      .then(({ data }) => { setPlanning(Array.isArray(data) ? data : []); setErreur(false); })
      .catch(() => setErreur(true));
  }, [date]);

  return (
    <div className="v2-stock">
      <Entete titre="Planning machines" sous="Ordres de fabrication planifiés sur les machines, par jour." onAvance={onAvance} libelleAvance="Gestion avancée (planifier)" />
      {erreur && <p className="v2-msg v2-msg--erreur">Planning indisponible.</p>}
      <div className="v2-filtres">
        <input type="date" className="v2-champ" value={date} onChange={e => setDate(e.target.value)} aria-label="Date du planning" />
      </div>
      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Planifications du jour</div>
          <div className="v2-stat-valeur">{planning.length}</div>
        </div>
      </div>
      <div className="v2-stock-grille">
        {planning.map((p, i) => (
          <article key={p.id ?? i} className="v2-stock-carte">
            <div className="v2-stock-carte-tete">
              <strong>{p.numero_of || '—'}</strong>
              {p.machine_code && <span style={{ marginLeft: 'auto', background: '#f3f4f6', padding: '2px 10px', borderRadius: 999, fontSize: 11 }}>{p.machine_code}</span>}
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#17415d' }}>{p.article_nom || '—'} · {p.client_nom || '—'}</p>
            {p.heure_debut_prevue && <p style={{ margin: '4px 0 0', fontSize: 12, color: '#586a7e' }}>Début {p.heure_debut_prevue} · {p.duree_prevue_min || '—'} min</p>}
          </article>
        ))}
        {planning.length === 0 && !erreur && <p className="v2-msg">Rien de planifié pour cette date.</p>}
      </div>
    </div>
  );
}

// ── Rapports journaliers ──
const STATUT_RAPPORT = {
  brouillon: { color: '#6b7280', bg: '#f3f4f6' },
  soumis: { color: '#92400e', bg: '#fef3c7' },
  valide: { color: '#15803d', bg: '#dcfce7' },
};

export function RapportsJournauxV2({ onAvance }) {
  const [date, setDate] = useState(aujourdhui());
  const [rapports, setRapports] = useState([]);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    axios.get('/api/rapports-journaliers', { params: { date_debut: date, date_fin: date } })
      .then(({ data }) => { setRapports(Array.isArray(data) ? data : []); setErreur(false); })
      .catch(() => setErreur(true));
  }, [date]);

  const somme = (cle) => rapports.reduce((s, r) => s + nombre(r[cle]), 0);

  return (
    <div className="v2-stock">
      <Entete titre="Rapports journaliers" sous="Production nette, déchets et pertes par atelier." onAvance={onAvance} libelleAvance="Gestion avancée (saisir, valider)" />
      {erreur && <p className="v2-msg v2-msg--erreur">Rapports indisponibles.</p>}
      <div className="v2-filtres">
        <input type="date" className="v2-champ" value={date} onChange={e => setDate(e.target.value)} aria-label="Date du rapport" />
      </div>
      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#15803d' }}>
          <div className="v2-stat-libelle">Production nette (kg)</div>
          <div className="v2-stat-valeur">{fmt(somme('poids_net_kg'))}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#d97706' }}>
          <div className="v2-stat-libelle">Déchets (kg)</div>
          <div className="v2-stat-valeur">{fmt(somme('poids_dechets_kg'))}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#dc2626' }}>
          <div className="v2-stat-libelle">Pertes (kg)</div>
          <div className="v2-stat-valeur">{fmt(somme('poids_pertes_kg'))}</div>
        </div>
      </div>
      <div className="v2-stock-grille">
        {rapports.map((r, i) => {
          const st = STATUT_RAPPORT[r.statut] || { color: '#374151', bg: '#f3f4f6' };
          return (
            <article key={r.id ?? i} className="v2-stock-carte">
              <div className="v2-stock-carte-tete">
                <strong style={{ fontFamily: 'monospace' }}>{r.numero_rapport || '—'}</strong>
                <span style={{ marginLeft: 'auto', background: st.bg, color: st.color, padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700 }}>{r.statut || '—'}</span>
              </div>
              <p style={{ margin: '6px 0 0', fontSize: 13, color: '#17415d' }}>{r.atelier_nom || '—'}</p>
              <p style={{ margin: '6px 0 0', fontSize: 13 }}>
                <span style={{ color: '#15803d', fontWeight: 700 }}>{fmt(nombre(r.poids_net_kg))} kg</span>{' · '}
                <span style={{ color: '#d97706' }}>{fmt(nombre(r.poids_dechets_kg))} kg déchets</span>{' · '}
                <span style={{ color: '#dc2626' }}>{fmt(nombre(r.poids_pertes_kg))} kg pertes</span>
              </p>
            </article>
          );
        })}
        {rapports.length === 0 && !erreur && <p className="v2-msg">Aucun rapport pour cette date.</p>}
      </div>
    </div>
  );
}
