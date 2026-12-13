import { useEffect, useState } from 'react';
import axios from 'axios';
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

// Courbes du tableau de bord « 2 en 1 » : chaque carte affiche la valeur du dernier jour
// et sa courbe. Un clic (ou Entrée) agrandit la courbe ; un second clic la réduit.

// ecran : identifiant de l'écran ouvert par le bouton « Ouvrir le module » (même événement que le reste du tableau de bord).
const DEFINITIONS = [
  { id: 'trs', titre: 'TRS moyen', unite: ' %', type: 'ligne', k: 'trs', n: 'TRS', c: '#087eaf', ecran: 'production', module: 'Suivi production' },
  { id: 'rebut', titre: 'Taux de rebut', unite: ' %', type: 'ligne', k: 'rebut', n: 'Rebut', c: '#dc2626', ecran: 'production', module: 'Suivi production' },
  { id: 'net', titre: 'Production nette', unite: ' kg', type: 'barre', k: 'net', n: 'Net (kg)', c: '#15803d', ecran: 'production', module: 'Suivi production' },
  { id: 'dechets', titre: 'Déchets', unite: ' kg', type: 'barre', k: 'dechets', n: 'Déchets (kg)', c: '#d97706', ecran: 'production', module: 'Suivi production' },
  { id: 'nc', titre: 'Non-conformités', unite: '', type: 'barre', k: 'nc', n: 'Non-conformités', c: '#dc2626', ecran: 'nc', module: 'Non-conformités' },
  { id: 'dep', titre: 'Dépenses d\'achat', unite: ' FCFA', type: 'barre', k: 'depenses', n: 'Dépenses (FCFA)', c: '#6d28d9', ecran: 'achat', module: 'Commandes d\'achat' },
  { id: 'ofc', titre: 'OF en cours', unite: '', type: 'ligne', k: 'ofCours', n: 'OF en cours', c: '#15803d', ecran: 'production', module: 'Suivi production' },
  { id: 'ofr', titre: 'OF en retard', unite: '', type: 'ligne', k: 'ofRetard', n: 'OF en retard', c: '#dc2626', ecran: 'production', module: 'Suivi production' },
  { id: 'pannes', titre: 'Pannes', unite: '', type: 'barre', k: 'pannes', n: 'Pannes', c: '#b45309', ecran: 'gmao', module: 'GMAO / Maintenance' },
  { id: 'stock', titre: 'Articles sous stock mini', unite: '', type: 'ligne', k: 'stockMini', n: 'Sous stock mini', c: '#d97706', ecran: 'stock', module: 'Stock' },
];

// Même mécanisme que le reste du tableau de bord : demande au menu d'ouvrir l'écran.
const ouvrirModule = (e, id) => {
  e.stopPropagation();
  window.dispatchEvent(new CustomEvent('naido:ouvrir', { detail: id }));
};

const fmt = (v) => Number(v).toLocaleString('fr-FR', { maximumFractionDigits: 1 });

// Dernière valeur connue d'une série (les jours sans donnée sont ignorés).
function derniereValeur(serie, k) {
  for (let i = serie.length - 1; i >= 0; i -= 1) {
    if (serie[i][k] !== null && serie[i][k] !== undefined) return serie[i][k];
  }
  return null;
}

export default function CourbesV2({ jours = 30 }) {
  const [serie, setSerie] = useState(null);
  const [erreur, setErreur] = useState(false);
  const [ouverte, setOuverte] = useState(null);

  useEffect(() => {
    axios.get('/api/kpi/series', { params: { jours } })
      .then(({ data }) => {
        const index = (liste) => new Map((liste || []).map(r => [String(r.jour).slice(0, 10), r]));
        const trs = index(data.trs);
        const prod = index(data.production);
        const nc = index(data.non_conformites);
        const dep = index(data.depenses);
        const of = index(data.of);
        const sm = index(data.stock_mini);
        // Une entrée par jour sur toute la période (même sans donnée), pour un axe régulier.
        // Fin de période = date du serveur (même référence que les données), et non l'horloge du navigateur.
        const [an, mo, jo] = String(data.aujourdhui || new Date().toISOString().slice(0, 10)).split('-').map(Number);
        const cles = [];
        for (let i = jours - 1; i >= 0; i -= 1) {
          const d = new Date(an, mo - 1, jo - i);
          cles.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
        }
        setSerie(cles.map(j => ({
          jour: `${j.slice(8)}/${j.slice(5, 7)}`,
          trs: trs.get(j) ? Number(trs.get(j).trs_moyen) : null,
          rebut: trs.get(j) ? Number(trs.get(j).rebus_moyen) : null,
          net: prod.get(j) ? Number(prod.get(j).poids_net_kg) : 0,
          dechets: prod.get(j) ? Number(prod.get(j).poids_dechets_kg) : 0,
          nc: nc.get(j) ? Number(nc.get(j).nb) : 0,
          depenses: dep.get(j) ? Number(dep.get(j).montant_ttc) : 0,
          ofCours: of.get(j) ? Number(of.get(j).of_en_cours) : 0,
          ofRetard: of.get(j) ? Number(of.get(j).of_en_retard) : 0,
          pannes: of.get(j) ? Number(of.get(j).pannes) : 0,
          stockMini: sm.get(j) ? Number(sm.get(j).nb_sous_mini) : null,
        })));
        setErreur(false);
      })
      .catch(() => setErreur(true));
  }, [jours]);

  if (erreur) return <p className="v2-msg v2-msg--erreur">Courbes indisponibles.</p>;
  if (serie === null) return <p className="v2-msg">Chargement des courbes…</p>;
  if (serie.length === 0) return <p className="v2-msg">Aucune donnée enregistrée sur les {jours} derniers jours.</p>;

  const basculer = (id) => setOuverte(ouverte === id ? null : id);

  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
      {DEFINITIONS.map(d => {
        const estOuverte = ouverte === d.id;
        const valeur = derniereValeur(serie, d.k);
        return (
          <div
            key={d.id}
            role="button"
            tabIndex={0}
            aria-expanded={estOuverte}
            onClick={() => basculer(d.id)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); basculer(d.id); } }}
            style={{
              gridColumn: estOuverte ? '1 / -1' : undefined,
              border: `1px solid ${estOuverte ? d.c : '#e2e8f0'}`,
              borderRadius: 14, padding: 12, background: '#fff', cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontSize: 13, color: '#586a7e' }}>{d.titre}</span>
              <strong style={{ fontSize: 22, color: d.c }}>{valeur === null ? '—' : `${fmt(valeur)}${d.unite}`}</strong>
            </div>
            <div style={{ height: estOuverte ? 340 : 120, marginTop: 8 }}>
              <ResponsiveContainer width="100%" height="100%">
                {d.type === 'ligne' ? (
                  <LineChart data={serie}>
                    {estOuverte && <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />}
                    <XAxis dataKey="jour" hide={!estOuverte} tick={{ fontSize: 11 }} />
                    <YAxis hide={!estOuverte} tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey={d.k} name={d.n} stroke={d.c} strokeWidth={2} dot={estOuverte} connectNulls />
                  </LineChart>
                ) : (
                  <BarChart data={serie}>
                    {estOuverte && <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />}
                    <XAxis dataKey="jour" hide={!estOuverte} tick={{ fontSize: 11 }} />
                    <YAxis hide={!estOuverte} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey={d.k} name={d.n} fill={d.c} radius={[4, 4, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <span style={{ fontSize: 11, color: '#9ca3af' }}>
                {estOuverte ? 'Cliquer pour réduire' : 'Cliquer pour agrandir'}
              </span>
              <button
                type="button"
                className="v2-btn"
                onClick={(e) => ouvrirModule(e, d.ecran)}
                style={{ fontSize: 12, padding: '4px 10px' }}
              >
                Ouvrir : {d.module} →
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
