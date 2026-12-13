import { useEffect, useState } from 'react';
import axios from 'axios';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const couleurTrs = (v) => (v >= 85 ? '#15803d' : v >= 60 ? '#d97706' : '#dc2626');

// Vue V2 KPI : TRS par machine (graphique) et derniers rapports.
// La génération de rapports et les calculs restent dans la gestion avancée (règles de calcul inchangées).
export default function KpiV2({ onAvance }) {
  const [trs, setTrs] = useState([]);
  const [rapports, setRapports] = useState([]);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    Promise.all([axios.get('/api/kpi/trs'), axios.get('/api/rapports')])
      .then(([t, r]) => {
        setTrs(Array.isArray(t.data) ? t.data : []);
        setRapports(Array.isArray(r.data) ? r.data : []);
      })
      .catch(() => setErreur(true));
  }, []);

  const moyenne = trs.length ? trs.reduce((s, m) => s + (parseFloat(m.trs_pct) || 0), 0) / trs.length : null;

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">KPI et rapports</h1>
          <p className="v2-assist-sous">Taux de rendement synthétique (TRS) par machine et rapports de production.</p>
        </div>
        <button type="button" className="v2-btn v2-btn--ok" onClick={onAvance}>Générer un rapport (gestion avancée)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Indicateurs indisponibles.</p>}

      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#15803d' }}>
          <div className="v2-stat-libelle">TRS moyen</div>
          <div className="v2-stat-valeur">{moyenne === null ? '—' : `${moyenne.toFixed(1)} %`}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Machines suivies</div>
          <div className="v2-stat-valeur">{trs.length}</div>
        </div>
        <div className="v2-stat" style={{ borderTopColor: '#7c3aed' }}>
          <div className="v2-stat-libelle">Rapports générés</div>
          <div className="v2-stat-valeur">{rapports.length}</div>
        </div>
      </div>

      {trs.length > 0 && (
        <section className="v2-bloc" aria-label="TRS par machine">
          <h2 className="v2-assist-titre">TRS par machine</h2>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trs.slice(0, 12)} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <XAxis dataKey="machine_code" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => `${v} %`} />
                <Bar dataKey="trs_pct" radius={[6, 6, 0, 0]}>
                  {trs.slice(0, 12).map((m, i) => <Cell key={i} fill={couleurTrs(parseFloat(m.trs_pct) || 0)} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {!erreur && rapports.length === 0 && <p className="v2-msg">Aucun rapport généré pour l’instant.</p>}

      <div className="v2-stock-grille">
        {rapports.slice(0, 12).map(r => (
          <article key={r.id || `${r.periode_debut}_${r.periode_fin}_${r.type}`} className="v2-bloc v2-stock-carte">
            <header className="v2-stock-carte-tete">
              <div>
                <span className="v2-stock-code">{r.periode_debut} → {r.periode_fin}</span>
                <b>Rapport {r.type || ''}</b>
              </div>
            </header>
            <div className="v2-stock-meta">
              <span>Généré le {r.created_at ? new Date(r.created_at).toLocaleString('fr-FR') : '—'}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
