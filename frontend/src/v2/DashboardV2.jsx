// NAIdo V2 — tableau de bord Direction / Administration.
// Données : réponse de /direction/tableau-de-bord uniquement (aucune valeur inventée).
// Les courbes d'évolution demandent un historique que le serveur ne fournit pas encore :
// elles sont signalées comme indisponibles tant que la route d'historique n'est pas validée.
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, RadialBarChart, RadialBar, LineChart, Line, CartesianGrid, Legend } from 'recharts';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { AnimatedCounter } from '../motion/components/Donnees.jsx';
import CourbesV2 from './CourbesV2.jsx';

const LIBELLES_POSTE = {
  achat: 'Service Achat', magasinier_mp: 'Magasin Matières Premières', magasinier: 'Magasin Central',
  chef_atelier: 'Chef d’atelier', regleur: 'Régleur', technicien: 'Maintenance', qualite: 'Service QHSE',
  commercial: 'Commercial', vente: 'Service Vente', comptable: 'Comptabilité', rh: 'Ressources humaines',
};

const fcfa = n => `${Number(n || 0).toLocaleString('fr-FR')} FCFA`;
const PALETTE = ['#087eaf', '#8bd6ff', '#7c3aed', '#f59e0b', '#15803d', '#dc2626', '#0f766e', '#1e40af'];

function Carte({ titre, sous, children, className = '' }) {
  return (
    <section className={'v2-bloc ' + className}>
      <header className="v2-bloc-entete"><div><h2>{titre}</h2>{sous && <small>{sous}</small>}</div></header>
      {children}
    </section>
  );
}

// Ouvre le module correspondant (id de menu), écouté par ChefAtelier
const ouvrirEcran = (id) => { if (id) window.dispatchEvent(new CustomEvent('naido:ouvrir', { detail: id })); };

// Étape du processus -> module à ouvrir
const ECRAN_PROCESSUS = { 'Devis': 'devis', 'Bons de commande': 'bc', 'Demandes de fabrication': 'df', 'Ordres de fabrication': 'of', 'Ordres de livraison': 'ol' };

function Indicateur({ libelle, valeur, couleur, alerte, aide, ecran }) {
  const contenu = (
    <>
      <div className="v2-stat-libelle">{libelle}</div>
      <div className="v2-stat-valeur">{typeof valeur === 'number' ? <AnimatedCounter valeur={valeur} /> : valeur}</div>
      {aide && <div className="v2-stat-aide">{aide}</div>}
    </>
  );
  if (!ecran) {
    return <div className={'v2-stat' + (alerte ? ' v2-stat--alerte' : '')} style={{ borderTopColor: couleur }}>{contenu}</div>;
  }
  return (
    <button type="button" onClick={() => ouvrirEcran(ecran)} aria-label={`${libelle} : ouvrir le détail`}
      className={'v2-stat v2-stat--clic' + (alerte ? ' v2-stat--alerte' : '')} style={{ borderTopColor: couleur }}>
      {contenu}
    </button>
  );
}

function Postes({ donnees, erreur }) {
  const [choisi, setChoisi] = useState(null);
  if (erreur) return <p className="v2-msg v2-msg--erreur">Indicateurs des postes indisponibles.</p>;
  if (!donnees) return <p className="v2-msg">Chargement des postes…</p>;
  const tous = [
    ...donnees.postes.map(p => ({ cle: p.poste, titre: LIBELLES_POSTE[p.poste] || p.poste, blocs: p.blocs })),
    ...(donnees.ateliers || []).map(a => ({ cle: 'atelier-' + a.poste, titre: a.libelle, blocs: a.blocs })),
  ];
  const actif = tous.find(p => p.cle === choisi);
  return (
    <div>
      <div className="v2-chips" role="tablist" aria-label="Postes">
        {tous.map(p => (
          <button key={p.cle} type="button" role="tab" aria-selected={choisi === p.cle}
            className={'v2-chip' + (choisi === p.cle ? ' v2-chip--actif' : '')}
            onClick={() => setChoisi(choisi === p.cle ? null : p.cle)}>
            {p.titre}
          </button>
        ))}
      </div>
      {!actif && <p className="v2-msg v2-chips-aide">Cliquez sur un poste pour voir ses indicateurs.</p>}
      {actif && (
        <section className="v2-bloc v2-poste v2-poste--ouvert">
          <header className="v2-bloc-entete"><div><h2>{actif.titre}</h2></div></header>
          {actif.blocs.length === 0 && <p className="v2-msg">Aucun indicateur disponible pour ce poste.</p>}
          {actif.blocs.map(b => (
            <div key={b.titre} className="v2-poste-bloc">
              <div className="v2-poste-titre">{b.titre}</div>
              <ul className="v2-liste">
                {b.indicateurs.map(i => (
                  <li key={i.label}>
                    <button type="button" className="v2-lien" onClick={() => ouvrirEcran(i.ecran)} aria-label={`${i.label} : ouvrir le détail`}>
                      <span>{i.label}</span>
                      <b style={{ color: i.couleur }}>{i.valeur}</b>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

// Courbes journalières (lecture seule) : TRS et rebut, production nette et déchets.
function Courbes({ jours = 30 }) {
  const [serie, setSerie] = useState(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    axios.get('/api/kpi/series', { params: { jours } })
      .then(({ data }) => {
        const trs = new Map((data.trs || []).map(r => [String(r.jour).slice(0, 10), r]));
        const prod = new Map((data.production || []).map(r => [String(r.jour).slice(0, 10), r]));
        const nc = new Map((data.non_conformites || []).map(r => [String(r.jour).slice(0, 10), r]));
        const dep = new Map((data.depenses || []).map(r => [String(r.jour).slice(0, 10), r]));
        const of = new Map((data.of || []).map(r => [String(r.jour).slice(0, 10), r]));
        const sm = new Map((data.stock_mini || []).map(r => [String(r.jour).slice(0, 10), r]));
        const cles = [...new Set([...trs.keys(), ...prod.keys(), ...nc.keys(), ...dep.keys(), ...of.keys(), ...sm.keys()])].sort();
        setSerie(cles.map(j => ({
          jour: j.slice(5),
          stockMini: sm.get(j) ? Number(sm.get(j).nb_sous_mini) : null,
          ofCours: of.get(j) ? Number(of.get(j).of_en_cours) : 0,
          ofRetard: of.get(j) ? Number(of.get(j).of_en_retard) : 0,
          pannes: of.get(j) ? Number(of.get(j).pannes) : 0,
          trs: trs.get(j) ? Number(trs.get(j).trs_moyen) : null,
          rebut: trs.get(j) ? Number(trs.get(j).rebus_moyen) : null,
          net: prod.get(j) ? Number(prod.get(j).poids_net_kg) : 0,
          dechets: prod.get(j) ? Number(prod.get(j).poids_dechets_kg) : 0,
          nc: nc.get(j) ? Number(nc.get(j).nb) : 0,
          depenses: dep.get(j) ? Number(dep.get(j).montant_ttc) : 0,
        })));
        setErreur(false);
      })
      .catch(() => setErreur(true));
  }, [jours]);

  if (erreur) return <p className="v2-msg v2-msg--erreur">Courbes indisponibles.</p>;
  if (serie === null) return <p className="v2-msg">Chargement des courbes…</p>;
  if (serie.length === 0) return <p className="v2-msg">Aucune donnée enregistrée sur les {jours} derniers jours.</p>;

  return (
    <div style={{ display: 'grid', gap: 18, gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
      <div style={{ height: 260 }}>
        <p className="v2-assist-sous" style={{ margin: '0 0 6px' }}>TRS moyen et rebut (%)</p>
        <ResponsiveContainer width="100%" height="90%">
          <LineChart data={serie}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="jour" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} unit="%" />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="trs" name="TRS" stroke="#087eaf" strokeWidth={2} dot={false} connectNulls />
            <Line type="monotone" dataKey="rebut" name="Rebut" stroke="#dc2626" strokeWidth={2} dot={false} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div style={{ height: 260 }}>
        <p className="v2-assist-sous" style={{ margin: '0 0 6px' }}>Production nette et déchets (kg)</p>
        <ResponsiveContainer width="100%" height="90%">
          <BarChart data={serie}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="jour" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="net" name="Net" fill="#15803d" radius={[4, 4, 0, 0]} />
            <Bar dataKey="dechets" name="Déchets" fill="#d97706" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div style={{ height: 260 }}>
        <p className="v2-assist-sous" style={{ margin: '0 0 6px' }}>Non-conformités ouvertes par jour et dépenses d'achat (FCFA TTC)</p>
        <ResponsiveContainer width="100%" height="90%">
          <BarChart data={serie}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="jour" tick={{ fontSize: 11 }} />
            <YAxis yAxisId="nc" tick={{ fontSize: 11 }} allowDecimals={false} />
            <YAxis yAxisId="dep" orientation="right" tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend />
            <Bar yAxisId="nc" dataKey="nc" name="Non-conformités" fill="#dc2626" radius={[4, 4, 0, 0]} />
            <Bar yAxisId="dep" dataKey="depenses" name="Dépenses" fill="#6d28d9" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div style={{ height: 260 }}>
        <p className="v2-assist-sous" style={{ margin: '0 0 6px' }}>OF en cours et en retard par jour</p>
        <ResponsiveContainer width="100%" height="90%">
          <LineChart data={serie}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="jour" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="ofCours" name="En cours" stroke="#15803d" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="ofRetard" name="En retard" stroke="#dc2626" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div style={{ height: 260 }}>
        <p className="v2-assist-sous" style={{ margin: '0 0 6px' }}>Pannes par jour</p>
        <ResponsiveContainer width="100%" height="90%">
          <BarChart data={serie}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="jour" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="pannes" name="Pannes" fill="#b45309" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div style={{ height: 260 }}>
        <p className="v2-assist-sous" style={{ margin: '0 0 6px' }}>Articles sous leur stock mini (photo quotidienne)</p>
        <ResponsiveContainer width="100%" height="90%">
          <LineChart data={serie}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="jour" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
            <Tooltip />
            <Line type="monotone" dataKey="stockMini" name="Sous stock mini" stroke="#d97706" strokeWidth={2} dot connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Processus({ donnees, erreur }) {
  if (erreur) return <p className="v2-msg v2-msg--erreur">Processus indisponible.</p>;
  if (!donnees) return <p className="v2-msg">Chargement du processus…</p>;
  return (
    <div className="v2-processus">
      {donnees.processus.map((e, i) => (
        <div key={e.etape} className="v2-etape">
          <button type="button" className="v2-etape-cliquable" onClick={() => ouvrirEcran(ECRAN_PROCESSUS[e.etape])} aria-label={`${e.etape} : ouvrir la liste`}>
            <div className="v2-etape-total">{e.total}</div>
            <div className="v2-etape-libelle">{e.etape}</div>
          </button>
          {e.detail && e.detail.length > 0 && (
            <ul className="v2-etape-detail">
              {e.detail.map(d => (
                <li key={d.label}>
                  <button type="button" className="v2-lien" onClick={() => ouvrirEcran(ECRAN_PROCESSUS[e.etape])}>
                    <span>{d.label}</span><b>{d.valeur}</b>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {i < donnees.processus.length - 1 && <span className="v2-fleche" aria-hidden="true">→</span>}
        </div>
      ))}
    </div>
  );
}

// Sections personnalisables (ordre et affichage), mémorisées sur ce poste
const SECTIONS = [
  { id: 'indicateurs', titre: 'Indicateurs précis (8)' },
  { id: 'graphes', titre: 'OF, rebut et dépenses (graphiques)' },
  { id: 'repartition', titre: 'Répartition des dépenses et bons en attente' },
  { id: 'exceptions', titre: 'Exceptions FIFO à approuver' },
  { id: 'processus', titre: 'Processus du devis à la livraison' },
  { id: 'postes', titre: 'Tous les postes' },
  { id: 'evolutions', titre: 'Évolutions dans le temps' },
];
const CLE_DASH = 'naido_v2_dash';
const TITRE_SECTION = Object.fromEntries(SECTIONS.map(s => [s.id, s.titre]));

function lireDash() {
  const ids = SECTIONS.map(s => s.id);
  try {
    const s = JSON.parse(localStorage.getItem(CLE_DASH) || '{}');
    const ordre = (Array.isArray(s.ordre) ? s.ordre : []).filter(i => ids.includes(i));
    ids.forEach(i => { if (!ordre.includes(i)) ordre.push(i); });
    const masques = (Array.isArray(s.masques) ? s.masques : []).filter(i => ids.includes(i));
    return { ordre, masques };
  } catch {
    return { ordre: ids, masques: [] };
  }
}

export default function DashboardV2({ d, erreur, exceptions, decider }) {
  const [dash, setDash] = useState(lireDash);
  const [perso, setPerso] = useState(false);
  useEffect(() => { localStorage.setItem(CLE_DASH, JSON.stringify(dash)); }, [dash]);
  const deplacer = (id, sens) => setDash(p => {
    const i = p.ordre.indexOf(id); const j = i + sens;
    if (i < 0 || j < 0 || j >= p.ordre.length) return p;
    const o = [...p.ordre]; [o[i], o[j]] = [o[j], o[i]];
    return { ...p, ordre: o };
  });
  const basculer = (id) => setDash(p => ({ ...p, masques: p.masques.includes(id) ? p.masques.filter(x => x !== id) : [...p.masques, id] }));
  // Glisser-déposer : la section glissée prend la place de la section visée
  const [glisse, setGlisse] = useState(null);
  const [survol, setSurvol] = useState(null);
  const deposerSur = (cible) => {
    setDash(p => {
      if (!glisse || glisse === cible) return p;
      const o = p.ordre.filter(x => x !== glisse);
      o.splice(o.indexOf(cible), 0, glisse);
      return { ...p, ordre: o };
    });
    setGlisse(null); setSurvol(null);
  };
  const glisser = {
    draggable: perso,
    onDragStart: (id) => setGlisse(id),
    onDragEnd: () => { setGlisse(null); setSurvol(null); },
  };
  const reinitialiser = () => setDash({ ordre: SECTIONS.map(s => s.id), masques: [] });

  const [tous, setTous] = useState(null);
  const [erreurTous, setErreurTous] = useState(false);
  useEffect(() => {
    axios.get('/api/poste/tous').then(r => setTous(r.data)).catch(() => setErreurTous(true));
  }, []);

  if (erreur) return <p className="v2-msg v2-msg--erreur">Tableau de bord de la direction indisponible.</p>;
  if (!d) return <p className="v2-msg">Chargement du tableau de bord…</p>;

  const cm = d.ce_qui_marche;
  const at = d.a_traiter;
  const of = Number(cm.of_en_cours) || 0;
  const retard = Number(cm.of_en_retard) || 0;
  const aLHeure = of > 0 ? Math.round(((of - retard) / of) * 100) : null;
  const rebut = Number(cm.taux_rebut_mois_pct) || 0;
  const postes = (d.argent.depenses_mois_par_poste || []).map(p => ({ ...p, montant: Number(p.montant) || 0 }));
  const totalPostes = postes.reduce((s, p) => s + p.montant, 0);
  const sousStock = Number(cm.articles_sous_stock_mini) || 0;

  const blocs = {
    indicateurs: (
      <div className="v2-stats-grille">
        <Indicateur libelle="OF en cours" valeur={of} couleur="#087eaf" ecran="of" />
        <Indicateur libelle="OF en retard" valeur={retard} couleur="#dc2626" alerte={retard > 0} ecran="of" />
        <Indicateur libelle="Taux de rebut du mois" valeur={`${rebut} %`} couleur="#7c3aed" ecran="production" />
        <Indicateur libelle="Articles sous stock mini" valeur={sousStock} couleur="#f59e0b" alerte={sousStock > 0} ecran="stock" />
        <Indicateur libelle="Bons à valider" valeur={Number(at.bons_a_valider) || 0} couleur="#dc2626" aide={fcfa(at.montant_bons_a_valider)} alerte={Number(at.bons_a_valider) > 0} ecran="achat" />
        <Indicateur libelle="Demandes d'achat" valeur={Number(at.demandes_en_attente) || 0} couleur="#f59e0b" aide="en attente" ecran="achat" />
        <Indicateur libelle="Non-conformités" valeur={Number(at.non_conformites_ouvertes) || 0} couleur="#f59e0b" aide="ouvertes" ecran="nc" />
        <Indicateur libelle="Pannes" valeur={Number(at.pannes_non_reglees) || 0} couleur="#dc2626" aide="non réglées" alerte={Number(at.pannes_non_reglees) > 0} ecran="gmao" />
      </div>
    ),
    graphes: (
      <div className="v2-ligne-2">
        <Carte titre="Situation des OF" sous="Part des OF livrés dans les délais">
          <div className="v2-graph-court">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={[{ n: 'À l’heure', v: aLHeure === null ? 0 : aLHeure }, { n: 'En retard', v: aLHeure === null ? 100 : 100 - aLHeure }]}
                  dataKey="v" innerRadius={62} outerRadius={86} startAngle={90} endAngle={-270} stroke="none">
                  <Cell fill="#087eaf" /><Cell fill="#e6eef5" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="v2-centre-anneau">{aLHeure === null ? '—' : `${aLHeure} %`}<small>à l’heure</small></div>
          </div>
        </Carte>

        <Carte titre="Taux de rebut du mois" sous="Valeur exacte, sans seuil inventé">
          <div className="v2-graph-court">
            <ResponsiveContainer width="100%" height={200}>
              <RadialBarChart innerRadius="70%" outerRadius="100%" data={[{ n: 'Rebut', v: Math.min(rebut, 100) }]} startAngle={90} endAngle={-270}>
                <RadialBar dataKey="v" fill="#7c3aed" background={{ fill: '#ede9fe' }} cornerRadius={12} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="v2-centre-anneau">{rebut} %<small>rebut</small></div>
          </div>
        </Carte>

        <Carte titre="Dépenses validées ce mois" sous={fcfa(d.argent.total_depenses_mois)}>
          {postes.length === 0
            ? <p className="v2-msg">Aucune dépense validée ce mois.</p>
            : <ResponsiveContainer width="100%" height={Math.max(180, postes.length * 40)}>
                <BarChart data={postes} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="poste" width={130} tick={{ fontSize: 12, fill: '#17415d' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v) => fcfa(v)} cursor={{ fill: '#eef6fb' }} />
                  <Bar dataKey="montant" radius={[0, 8, 8, 0]}>
                    {postes.map((p, i) => <Cell key={p.poste} fill={PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>}
        </Carte>
      </div>
    ),
    repartition: (
      <div className="v2-ligne-2">
        <Carte titre="Répartition des dépenses" sous="Part de chaque poste dans le total">
          {postes.length === 0 ? <p className="v2-msg">Aucune dépense validée.</p> : (
            <div className="v2-graph-court">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={postes} dataKey="montant" nameKey="poste" innerRadius={55} outerRadius={90} paddingAngle={2} stroke="none">
                    {postes.map((p, i) => <Cell key={p.poste} fill={PALETTE[i % PALETTE.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => fcfa(v)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <ul className="v2-legende">
            {postes.map((p, i) => (
              <li key={p.poste}><i style={{ background: PALETTE[i % PALETTE.length] }} /><span>{p.poste}</span><b>{totalPostes ? Math.round((p.montant / totalPostes) * 100) : 0} %</b></li>
            ))}
          </ul>
        </Carte>

        <Carte titre="Bons en attente de validation" sous={`${at.bons_liste.length} affiché(s)`}>
          {at.bons_liste.length === 0 ? <p className="v2-msg">Aucun bon en attente.</p> : (
            <ul className="v2-liste">
              {at.bons_liste.map(b => (
                <li key={b.id}>
                  <span>{b.fournisseur || '—'} · {b.numero_of ? `OF ${b.numero_of}` : (b.libelle_frais || '—')}</span>
                  <b>{fcfa(b.montant_ttc)}</b>
                </li>
              ))}
            </ul>
          )}
        </Carte>
      </div>
    ),
    exceptions: exceptions.length > 0 && (
        <Carte titre="Exceptions FIFO à approuver" sous={`${exceptions.length} en attente`}>
          <ul className="v2-liste">
            {exceptions.map(x => (
              <li key={x.id}>
                <span>{x.article_code || ''} · sortir {x.lot_demande} ({Number(x.qte).toLocaleString('fr-FR')} kg) au lieu de {x.lot_plus_ancien} · « {x.motif} »</span>
                <span className="v2-actions-ligne">
                  <button type="button" className="v2-btn v2-btn--ok" onClick={() => decider(x.id, true)}>Approuver</button>
                  <button type="button" className="v2-btn v2-btn--ko" onClick={() => decider(x.id, false)}>Refuser</button>
                </span>
              </li>
            ))}
          </ul>
        </Carte>
      ),
    processus: (
      <Carte titre="Processus, du devis à la livraison" sous="Nombre d'enregistrements par étape" className="v2-pleine">
        <Processus donnees={tous} erreur={erreurTous} />
      </Carte>
    ),
    postes: (
      <Carte titre="Tous les postes" sous="Indicateurs réels de chaque poste" className="v2-pleine">
        <Postes donnees={tous} erreur={erreurTous} />
      </Carte>
    ),
    evolutions: (
      <Carte titre="Évolutions dans le temps" sous="Courbes par jour et par mois" className="v2-pleine">
        <CourbesV2 jours={30} />
      </Carte>
    ),
  };

  const visibles = dash.ordre.filter(id => !dash.masques.includes(id));

  return (
    <div className="v2-dash">
      <div className="v2-perso-barre">
        <button type="button" className="v2-btn" onClick={() => setPerso(p => !p)} aria-expanded={perso}>
          {perso ? 'Terminer la personnalisation' : 'Personnaliser le tableau de bord'}
        </button>
        {perso && <button type="button" className="v2-btn" onClick={reinitialiser}>Réinitialiser</button>}
      </div>

      {perso && (
        <ul className="v2-perso-liste" aria-label="Sections du tableau de bord">
          {dash.ordre.map((id, i) => (
            <li key={id} draggable
              onDragStart={() => glisser.onDragStart(id)}
              onDragEnd={glisser.onDragEnd}
              onDragOver={ev => { ev.preventDefault(); setSurvol(id); }}
              onDrop={ev => { ev.preventDefault(); deposerSur(id); }}
              className={survol === id && glisse && glisse !== id ? 'v2-perso-cible' : undefined}
              style={{ cursor: 'grab' }}>
              <span className="v2-perso-poignee" aria-hidden="true">⋮⋮</span>
              <label>
                <input type="checkbox" checked={!dash.masques.includes(id)} onChange={() => basculer(id)} />
                <span>{TITRE_SECTION[id]}</span>
              </label>
              <span className="v2-perso-fleches">
                <button type="button" className="v2-btn" onClick={() => deplacer(id, -1)} disabled={i === 0} aria-label={`Monter : ${TITRE_SECTION[id]}`}>↑</button>
                <button type="button" className="v2-btn" onClick={() => deplacer(id, 1)} disabled={i === dash.ordre.length - 1} aria-label={`Descendre : ${TITRE_SECTION[id]}`}>↓</button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {visibles.map(id => (
        <div key={id}
          className={'v2-section' + (perso ? ' v2-section--perso' : '') + (perso && survol === id && glisse && glisse !== id ? ' v2-section--survol' : '')}
          draggable={perso}
          onDragStart={() => glisser.onDragStart(id)}
          onDragEnd={glisser.onDragEnd}
          onDragOver={perso ? (ev => { ev.preventDefault(); setSurvol(id); }) : undefined}
          onDrop={perso ? (ev => { ev.preventDefault(); deposerSur(id); }) : undefined}>
          {blocs[id]}
        </div>
      ))}
    </div>
  );
}
