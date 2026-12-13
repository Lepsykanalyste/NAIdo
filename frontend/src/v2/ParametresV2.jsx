import { useEffect, useState } from 'react';
import axios from 'axios';

// Vue V2 Paramètres : consultation des paramètres système (lecture seule).
// Les mots de passe, secrets et clés ne sont jamais affichés. La matrice des droits,
// les modifications et le journal restent dans la gestion avancée.

const SENSIBLE = /pass|secret|token|cle_api|api_key|smtp|motdepasse|mot_de_passe/i;

export default function ParametresV2({ onAvance }) {
  const [lignes, setLignes] = useState([]);
  const [erreur, setErreur] = useState(false);
  const [recherche, setRecherche] = useState('');

  useEffect(() => {
    axios.get('/api/parametres')
      .then(({ data }) => {
        const brut = Array.isArray(data)
          ? data.map(p => [p.cle || p.nom || p.code || '—', p.valeur ?? p.value ?? ''])
          : Object.entries(data || {});
        setLignes(brut.filter(([cle]) => !SENSIBLE.test(String(cle))));
        setErreur(false);
      })
      .catch(() => setErreur(true));
  }, []);

  const filtres = lignes.filter(([cle, val]) => {
    const t = `${cle} ${typeof val === 'object' ? JSON.stringify(val) : val}`.toLowerCase();
    return !recherche || t.includes(recherche.toLowerCase());
  });

  const texte = (v) => (v === null || v === undefined || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v));

  return (
    <div className="v2-stock">
      <div className="v2-stock-entete">
        <div>
          <h1 className="v2-assist-h1">Paramètres</h1>
          <p className="v2-assist-sous">Valeurs actuelles des paramètres du système. Consultation uniquement.</p>
        </div>
        <button type="button" className="v2-btn" onClick={onAvance}>Gestion avancée (modifier, droits, journal)</button>
      </div>

      {erreur && <p className="v2-msg v2-msg--erreur">Paramètres indisponibles.</p>}

      <div className="v2-filtres">
        <input className="v2-champ" placeholder="Rechercher un paramètre" value={recherche} onChange={e => setRecherche(e.target.value)} />
      </div>

      <div className="v2-stock-grille">
        {filtres.map(([cle, val]) => (
          <article key={cle} className="v2-stock-carte">
            <div className="v2-stock-carte-tete"><strong style={{ fontSize: 13 }}>{cle}</strong></div>
            <p style={{ margin: '6px 0 0', fontSize: 14, color: '#17415d', wordBreak: 'break-word' }}>{texte(val)}</p>
          </article>
        ))}
        {filtres.length === 0 && !erreur && <p className="v2-msg">Aucun paramètre à afficher.</p>}
      </div>
    </div>
  );
}
