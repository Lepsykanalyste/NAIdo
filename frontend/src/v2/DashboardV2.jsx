// NAIdo V2 — tableau de bord Direction. Mêmes données que l'ancien (réponse de
// /direction/tableau-de-bord), mêmes actions (approuver / refuser une exception FIFO).
// Aucun calcul métier ici : on ne fait que présenter les chiffres reçus du serveur.
import { AnimatedCounter } from '../motion/components/Donnees.jsx';

const fcfa = n => `${Number(n || 0).toLocaleString('fr-FR')} FCFA`;

function Stat({ libelle, valeur, alerte }) {
  return (
    <div className={'v2-stat' + (alerte ? ' v2-stat--alerte' : '')}>
      <div className="v2-stat-libelle">{libelle}</div>
      <div className="v2-stat-valeur">{typeof valeur === 'number' ? <AnimatedCounter valeur={valeur} /> : valeur}</div>
    </div>
  );
}

export default function DashboardV2({ d, erreur, exceptions, decider }) {
  if (erreur) return <p className="v2-msg v2-msg--erreur">Tableau de bord de la direction indisponible.</p>;
  if (!d) return <p className="v2-msg">Chargement du tableau de bord…</p>;

  const cm = d.ce_qui_marche;
  const at = d.a_traiter;
  const postes = d.argent.depenses_mois_par_poste || [];
  const maxPoste = Math.max(1, ...postes.map(p => Number(p.montant) || 0));

  return (
    <div className="v2-dash">
      <section className="v2-bloc">
        <header className="v2-bloc-entete">
          <h2>Vue d'ensemble</h2>
          <span>{cm.of_en_retard ? `${cm.of_en_retard} OF en retard` : 'Aucun OF en retard'}</span>
        </header>
        <div className="v2-stats">
          <Stat libelle="OF en cours" valeur={Number(cm.of_en_cours) || 0} />
          <Stat libelle="OF en retard" valeur={Number(cm.of_en_retard) || 0} alerte={Number(cm.of_en_retard) > 0} />
          <Stat libelle="Taux de rebut du mois" valeur={`${cm.taux_rebut_mois_pct} %`} />
          <Stat libelle="Articles sous le stock mini" valeur={Number(cm.articles_sous_stock_mini) || 0} alerte={Number(cm.articles_sous_stock_mini) > 0} />
        </div>
      </section>

      <section className="v2-bloc">
        <header className="v2-bloc-entete"><h2>À traiter</h2></header>
        <ul className="v2-liste">
          <li><span>Bons à valider</span><small>{fcfa(at.montant_bons_a_valider)}</small><b>{at.bons_a_valider}</b></li>
          <li><span>Demandes d'achat en attente</span><b>{at.demandes_en_attente}</b></li>
          <li><span>Non-conformités ouvertes</span><b>{at.non_conformites_ouvertes}</b></li>
          <li><span>Pannes non réglées</span><b>{at.pannes_non_reglees}</b></li>
        </ul>
      </section>

      {exceptions.length > 0 && (
        <section className="v2-bloc">
          <header className="v2-bloc-entete"><h2>Exceptions FIFO à approuver</h2></header>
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
        </section>
      )}

      {at.bons_liste.length > 0 && (
        <section className="v2-bloc">
          <header className="v2-bloc-entete"><h2>Bons en attente de votre validation</h2></header>
          <ul className="v2-liste">
            {at.bons_liste.map(b => (
              <li key={b.id}>
                <span>{b.fournisseur || '—'} · {b.numero_of ? `OF ${b.numero_of}` : (b.libelle_frais || '—')}</span>
                <b>{fcfa(b.montant_ttc)}</b>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="v2-bloc">
        <header className="v2-bloc-entete">
          <h2>Dépenses du mois</h2>
          <span>{fcfa(d.argent.total_depenses_mois)}</span>
        </header>
        {postes.length === 0 && <p className="v2-msg">Aucune dépense validée ce mois.</p>}
        {postes.map(p => (
          <div key={p.poste} className="v2-barre-poste">
            <div><span>{p.poste}</span><small>{fcfa(p.montant)} · {p.n}</small></div>
            <div className="v2-piste"><div className="v2-remplissage" style={{ width: `${((Number(p.montant) || 0) / maxPoste) * 100}%` }} /></div>
          </div>
        ))}
      </section>
    </div>
  );
}
