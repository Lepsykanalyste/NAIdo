import { useEffect, useState } from 'react';
import axios from 'axios';

// Vues V2 : Non-conformités, Rondes chef de quart et Contrôle avant cession.
// Lecture seule. Création, décisions et signatures restent dans la gestion avancée.

const dateFr = (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—');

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

function useListe(url) {
  const [liste, setListe] = useState([]);
  const [erreur, setErreur] = useState(false);
  useEffect(() => {
    axios.get(url)
      .then(({ data }) => { setListe(Array.isArray(data) ? data : []); setErreur(false); })
      .catch(() => setErreur(true));
  }, [url]);
  return [liste, erreur];
}

// ── Non-conformités ──
export function NonConformitesV2({ onAvance }) {
  const [ncs, erreur] = useListe('/api/non-conformites');
  return (
    <div className="v2-stock">
      <Entete titre="Non-conformités" sous="Produits ou lots non conformes et leur décision." onAvance={onAvance} libelleAvance="Gestion avancée (déclarer, décider)" />
      {erreur && <p className="v2-msg v2-msg--erreur">Non-conformités indisponibles.</p>}
      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Total</div>
          <div className="v2-stat-valeur">{ncs.length}</div>
        </div>
      </div>
      <div className="v2-stock-grille">
        {ncs.map((nc, i) => (
          <article key={nc.id ?? i} className="v2-stock-carte" style={{ borderColor: '#fca5a5' }}>
            <div className="v2-stock-carte-tete">
              <strong>{nc.designation || 'Non-conformité'}</strong>
              <small style={{ marginLeft: 'auto', color: '#586a7e' }}>{dateFr(nc.created_at)}</small>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#dc2626', fontWeight: 600 }}>{nc.motif || '—'}</p>
            {nc.numero_lot && <p style={{ margin: '4px 0 0', fontSize: 12, color: '#586a7e' }}>Lot {nc.numero_lot}</p>}
            {nc.decision && <p style={{ margin: '4px 0 0', fontSize: 12, color: '#17415d' }}>Décision : {nc.decision}</p>}
          </article>
        ))}
        {ncs.length === 0 && !erreur && <p className="v2-msg">Aucune non-conformité enregistrée.</p>}
      </div>
    </div>
  );
}

// ── Rondes chef de quart ──
export function RondesV2({ onAvance }) {
  const [rondes, erreur] = useListe('/api/rondes');
  return (
    <div className="v2-stock">
      <Entete titre="Ronde chef de quart" sous="Rondes de contrôle effectuées pendant le quart." onAvance={onAvance} libelleAvance="Gestion avancée (nouvelle ronde)" />
      {erreur && <p className="v2-msg v2-msg--erreur">Rondes indisponibles.</p>}
      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Rondes</div>
          <div className="v2-stat-valeur">{rondes.length}</div>
        </div>
      </div>
      <div className="v2-stock-grille">
        {rondes.map((r, i) => (
          <article key={r.id ?? i} className="v2-stock-carte">
            <div className="v2-stock-carte-tete">
              <strong>OF {r.numero_of || '—'}</strong>
              <small style={{ marginLeft: 'auto', color: '#586a7e' }}>{dateFr(r.created_at)}</small>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#17415d' }}>Machine : {r.machine || '—'}</p>
            {r.chef_nom && <p style={{ margin: '4px 0 0', fontSize: 12, color: '#586a7e' }}>Chef de quart : {r.chef_nom}</p>}
          </article>
        ))}
        {rondes.length === 0 && !erreur && <p className="v2-msg">Aucune ronde enregistrée.</p>}
      </div>
    </div>
  );
}

// ── Contrôle avant cession ──
export function ControleCessionV2({ onAvance }) {
  const [cessions, erreur] = useListe('/api/cessions');
  return (
    <div className="v2-stock">
      <Entete titre="Contrôle avant cession" sous="Contrôles effectués avant la cession des produits." onAvance={onAvance} libelleAvance="Gestion avancée (nouveau contrôle)" />
      {erreur && <p className="v2-msg v2-msg--erreur">Contrôles indisponibles.</p>}
      <div className="v2-stats-grille v2-stock-kpis">
        <div className="v2-stat" style={{ borderTopColor: '#0369a1' }}>
          <div className="v2-stat-libelle">Contrôles</div>
          <div className="v2-stat-valeur">{cessions.length}</div>
        </div>
      </div>
      <div className="v2-stock-grille">
        {cessions.map((c, i) => (
          <article key={c.id ?? i} className="v2-stock-carte">
            <div className="v2-stock-carte-tete"><strong>OF {c.numero_of || '—'}</strong></div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#17415d' }}>{c.article || '—'}</p>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#586a7e' }}>{c.client_nom || '—'}</p>
          </article>
        ))}
        {cessions.length === 0 && !erreur && <p className="v2-msg">Aucun contrôle avant cession.</p>}
      </div>
    </div>
  );
}
