import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

// Page ouverte depuis le lien recu par e-mail : l'utilisateur choisit son mot de passe
export default function ReinitialiserMdp() {
  const [params] = useSearchParams();
  const jeton = params.get('jeton') || '';
  const [mdp, setMdp] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [fait, setFait] = useState(false);

  const enregistrer = async (e) => {
    e.preventDefault();
    if (mdp.length < 8) return toast.error('Mot de passe : 8 caractères minimum');
    if (mdp !== confirmation) return toast.error('Les deux mots de passe ne correspondent pas');
    setEnvoi(true);
    try {
      await axios.post('/api/auth/reinitialiser', { jeton, mot_de_passe: mdp });
      setFait(true);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur, réessayez');
    } finally {
      setEnvoi(false);
    }
  };

  const page = {
    minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: '#f0f4ff', fontFamily: 'Arial, sans-serif', padding: 16,
  };
  const carte = {
    background: '#fff', borderRadius: 12, padding: '32px 28px', width: '100%', maxWidth: 400,
    boxShadow: '0 10px 40px rgba(26,107,255,0.12)', color: '#0a1628',
  };
  const champ = { width: '100%', boxSizing: 'border-box', border: '1px solid #cbd5e1', borderRadius: 8, padding: '10px 12px', fontSize: 14, marginBottom: 14 };
  const bouton = { width: '100%', background: '#1A6BFF', color: '#fff', border: 'none', borderRadius: 8, padding: '12px', fontWeight: 700, fontSize: 14, cursor: 'pointer' };

  if (!jeton) {
    return (
      <div style={page}><div style={carte}>
        <h2 style={{ marginTop: 0 }}>Lien incomplet</h2>
        <p>Ce lien ne contient pas de jeton. Refaites une demande depuis la page de connexion.</p>
        <Link to="/login">Retour à la connexion</Link>
      </div></div>
    );
  }

  if (fait) {
    return (
      <div style={page}><div style={carte}>
        <h2 style={{ marginTop: 0 }}>Mot de passe enregistré</h2>
        <p>Vous pouvez maintenant vous connecter avec votre identifiant et le mot de passe choisi.</p>
        <Link to="/login">Aller à la connexion</Link>
      </div></div>
    );
  }

  return (
    <div style={page}>
      <form style={carte} onSubmit={enregistrer}>
        <h2 style={{ marginTop: 0 }}>Choisissez votre mot de passe</h2>
        <p style={{ fontSize: 13, color: '#4b5563', marginTop: 0 }}>8 caractères minimum. Ce lien ne fonctionne qu'une seule fois et expire au bout d'une heure.</p>
        <label style={{ fontSize: 12, fontWeight: 700 }}>Nouveau mot de passe</label>
        <input style={champ} type="password" value={mdp} onChange={(e) => setMdp(e.target.value)} autoComplete="new-password" required />
        <label style={{ fontSize: 12, fontWeight: 700 }}>Confirmer le mot de passe</label>
        <input style={champ} type="password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoComplete="new-password" required />
        <button style={bouton} type="submit" disabled={envoi}>{envoi ? 'Enregistrement...' : 'Enregistrer mon mot de passe'}</button>
      </form>
    </div>
  );
}
