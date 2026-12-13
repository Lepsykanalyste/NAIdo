import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
// Graphiques et périodes partagés avec la vue classique (même source de données)
import { Graphique, Courbe, BarresH, Anneau, PERIODES, fcfa } from '../pages/AssistantNAI.jsx';

const API = '/api';
const SUGGESTIONS_DEFAUT = ['CA du mois', 'Achats du mois', 'Combien de bons à envoyer ?', 'Graphique des ventes du mois', 'Mes droits'];
const MESSAGE_ACCUEIL = { role: 'assistant', content: "Bonjour. Je peux répondre sur votre activité : chiffre d'affaires, achats, ventes, graphiques. Précisez une période si vous voulez, par exemple « en février 2026 »." };

// Bloc de présentation : carte blanche, titre clair
function Bloc({ titre, sous, children, className = '' }) {
  return (
    <section className={'v2-bloc v2-assist-bloc ' + className}>
      <h2 className="v2-assist-titre">{titre}</h2>
      {sous && <p className="v2-assist-sous">{sous}</p>}
      {children}
    </section>
  );
}

function Vide({ texte }) {
  return <p className="v2-msg">{texte}</p>;
}

// Affiche la valeur, ou « Accès limité » si le serveur ne la fournit pas à ce rôle
function Donnee({ valeur, vide, rendu }) {
  if (valeur === null || valeur === undefined) return <Vide texte="Accès limité" />;
  if (Array.isArray(valeur) && valeur.length === 0) return <Vide texte={vide} />;
  return rendu(valeur);
}

// Indicateur chiffré
function Kpi({ titre, valeur, sous, couleur }) {
  const absent = valeur === null || valeur === undefined;
  return (
    <div className="v2-stat v2-assist-kpi" style={{ borderTopColor: couleur }}>
      <div className="v2-stat-libelle">{titre}</div>
      <div className="v2-stat-valeur">{absent ? <span className="v2-assist-acces">Accès limité</span> : valeur}</div>
      {sous && <div className="v2-stat-aide">{sous}</div>}
    </div>
  );
}

export default function AssistantV2() {
  const [periode, setPeriode] = useState('month');
  const [kpis, setKpis] = useState(null);
  const [messages, setMessages] = useState([MESSAGE_ACCUEIL]);
  const [suggestions, setSuggestions] = useState(SUGGESTIONS_DEFAUT);
  const [saisie, setSaisie] = useState('');
  const [attente, setAttente] = useState(false);
  const [historique, setHistorique] = useState(() => {
    try { return JSON.parse(localStorage.getItem('naido_assistant_questions') || '[]'); } catch { return []; }
  });
  const [afficherHistorique, setAfficherHistorique] = useState(false);
  const fin = useRef(null);

  useEffect(() => {
    axios.get(`${API}/assistant/kpis`, { params: { p: periode } }).then(({ data }) => setKpis(data)).catch(() => setKpis(null));
  }, [periode]);

  useEffect(() => { fin.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, attente]);

  const memoriser = (q) => {
    const liste = [q, ...historique.filter((x) => x !== q)].slice(0, 20);
    setHistorique(liste);
    try { localStorage.setItem('naido_assistant_questions', JSON.stringify(liste)); } catch { /* navigation privée */ }
  };

  const envoyer = async (texte) => {
    const question = (texte ?? saisie).trim();
    if (!question || attente) return;
    setSaisie('');
    setMessages((m) => [...m, { role: 'user', content: question }]);
    setAttente(true);
    memoriser(question);
    try {
      const { data } = await axios.post(`${API}/assistant/ask`, { question });
      setMessages((m) => [...m, { role: 'assistant', content: data.text, graph: data.graph || null }]);
      if (data.suggestions) setSuggestions(data.suggestions);
    } catch (e) {
      setMessages((m) => [...m, { role: 'assistant', content: `Erreur : ${e.response?.data?.error || e.message}` }]);
    } finally {
      setAttente(false);
    }
  };

  const nouvelle = () => setMessages([MESSAGE_ACCUEIL]);

  // Export PDF du rapport (mêmes droits que la vue classique)
  const exporter = async () => {
    try {
      const { data, headers } = await axios.get(`${API}/assistant/export`, { params: { p: periode }, responseType: 'blob' });
      const nom = /filename="([^"]+)"/.exec(headers['content-disposition'] || '')?.[1] || 'rapport-activite.pdf';
      const url = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = nom;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      setMessages((m) => [...m, { role: 'assistant', content: `Export impossible : ${e.response?.data?.error || e.message}` }]);
    }
  };

  const k = kpis || {};

  return (
    <div className="v2-assist">
      <header className="v2-assist-entete">
        <div>
          <h1 className="v2-assist-h1">Assistant IA</h1>
          <p className="v2-assist-sous">Calculé sur votre serveur, à partir des données de votre entreprise uniquement.</p>
        </div>
        <div className="v2-assist-actions">
          <button type="button" className="v2-btn" onClick={() => setAfficherHistorique((v) => !v)} aria-expanded={afficherHistorique}>Historique</button>
          <button type="button" className="v2-btn" onClick={exporter}>Exporter le rapport</button>
          <button type="button" className="v2-btn" onClick={nouvelle}>Nouvelle conversation</button>
        </div>
      </header>

      <div className="v2-chips-periode" role="group" aria-label="Période">
        {PERIODES.map((p) => (
          <button key={p.id} type="button" aria-pressed={periode === p.id}
            className={'v2-chip' + (periode === p.id ? ' v2-chip--actif' : '')} onClick={() => setPeriode(p.id)}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="v2-assist-grille">
        <div className="v2-assist-gauche">
          <div className="v2-stats-grille v2-assist-kpis">
            <Kpi titre="Chiffre d'affaires" valeur={k.ca == null ? null : `${fcfa(k.ca)} FCFA`} sous={k.periode} couleur="#087eaf" />
            <Kpi titre="Ventes" valeur={k.ventes == null ? null : k.ventes} couleur="#15803d" />
            <Kpi titre="Achats (TTC)" valeur={k.achats == null ? null : `${fcfa(k.achats)} FCFA`} couleur="#7c3aed" />
            <Kpi titre="Commandes d'achat" valeur={k.commandes == null ? null : k.commandes} couleur="#f59e0b" />
          </div>

          <Bloc titre="Évolution des ventes et des encaissements">
            {k.graph ? <Courbe graph={k.graph} /> : <Vide texte="Aucune donnée accessible pour cette période." />}
          </Bloc>

          <div className="v2-ligne-2">
            <Bloc titre="Produits les plus vendus">
              <Donnee valeur={k.produits} vide="Aucune vente sur la période." rendu={(v) => <BarresH items={v} />} />
            </Bloc>
            <Bloc titre="Modes de paiement">
              <Donnee valeur={k.paiements} vide="Aucune vente sur la période." rendu={(v) => <Anneau items={v} />} />
            </Bloc>
          </div>

          <div className="v2-ligne-2">
            <Bloc titre="Meilleurs clients">
              <Donnee valeur={k.clients} vide="Aucune vente sur la période." rendu={(v) => <BarresH items={v} />} />
            </Bloc>
            <Bloc titre="Statut des ventes">
              <Donnee valeur={k.statuts} vide="Aucune vente sur la période." rendu={(v) => <BarresH items={v} />} />
            </Bloc>
          </div>

          <Bloc titre="Points clés de la période">
            {k.points == null ? <Vide texte="Accès limité" /> : (
              <ul className="v2-assist-points">{k.points.map((p, i) => <li key={i}>{p}</li>)}</ul>
            )}
          </Bloc>
        </div>

        <aside className="v2-bloc v2-assist-chat" aria-label="Conversation">
          <header className="v2-assist-chat-entete">
            <span className="v2-avatar v2-avatar-ia" aria-hidden="true">N</span>
            <div>
              <b>Conversation</b>
              <small>Posez une question sur votre activité</small>
            </div>
          </header>

          {afficherHistorique && (
            <div className="v2-assist-historique">
              <b>Historique des questions</b>
              {historique.length === 0 && <p className="v2-msg">Aucune question pour l'instant.</p>}
              {historique.map((q, i) => (
                <button key={i} type="button" className="v2-lien"
                  onClick={() => { setAfficherHistorique(false); envoyer(q); }}>{q}</button>
              ))}
            </div>
          )}

          <main className="v2-assist-messages" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={'v2-msg-ligne ' + (m.role === 'user' ? 'v2-msg-ligne--moi' : '')}>
                {m.role === 'assistant' && <span className="v2-avatar v2-avatar-ia" aria-hidden="true">N</span>}
                <div className={'v2-bulle ' + (m.role === 'user' ? 'v2-bulle--moi' : 'v2-bulle--ia')}>
                  {m.content}
                  {m.graph && <Graphique graph={m.graph} />}
                </div>
              </div>
            ))}
            {attente && <div className="v2-assist-attente">Calcul en cours…</div>}
            <div ref={fin} />
          </main>

          <div className="v2-assist-suggestions">
            {suggestions.map((s) => (
              <button key={s} type="button" className="v2-chip" onClick={() => envoyer(s)}>{s}</button>
            ))}
          </div>

          <form className="v2-assist-saisie" onSubmit={(e) => { e.preventDefault(); envoyer(); }} autoComplete="off">
            <input className="v2-champ" value={saisie} onChange={(e) => setSaisie(e.target.value)} maxLength={300}
              placeholder="Posez une question sur votre activité…" aria-label="Question" />
            <button type="submit" className="v2-envoyer" aria-label="Envoyer" disabled={attente || !saisie.trim()}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
              </svg>
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
