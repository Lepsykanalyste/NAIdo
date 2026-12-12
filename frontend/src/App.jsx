import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ConfirmHost } from './utils/confirmer.jsx';
import { useAuth } from './hooks/useAuth.jsx';
import Login       from './pages/Login';
import Operateur   from './pages/Operateur';
import Qualite              from './pages/Qualite';
import RondeChef            from './pages/RondeChef';
import NonConformite        from './pages/NonConformite';
import ControleAvantCession from './pages/ControleAvantCession';
import ChefAtelier from './pages/ChefAtelier';
import ReinitialiserMdp from './pages/ReinitialiserMdp';

// AT3 : le régleur et l'opérateur d'extrusion sont la même personne : les comptes régleur arrivent sur l'écran opérateur
const ROLES_OPERATEUR = ['operateur','operateur_ext','operateur_sou','operateur_imp','operateur_dec','regleur','technicien_regleur'];
const ROLES_CHEF = ['chef_atelier','super_admin','directeur','commercial','commercial_at3','magasinier',
                    'magasinier_at3','magasinier_central','achat','vente','qhse','technicien',
                    'rh','responsable_qhse','responsable_rh',
                    'controleur_qualite','comptable','responsable_stock','technicien_gmao','emballeur','magasinier_mp','transitaire'];

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null, info: null }; }
  componentDidCatch(error, info) { this.setState({ error: error.toString(), info: info.componentStack }); }
  render() {
    if (this.state.error) return (
      <div style={{padding:40,background:'#1a1a2e',color:'#e74c3c',fontFamily:'monospace',minHeight:'100vh'}}>
        <h2>🔴 Erreur React — NAIdo Debug</h2>
        <pre style={{background:'#16213e',padding:20,borderRadius:8,fontSize:12,overflow:'auto',color:'#ff6b6b'}}>{this.state.error}</pre>
        <pre style={{background:'#0f3460',padding:20,borderRadius:8,fontSize:11,overflow:'auto',color:'#a8dadc',marginTop:16}}>{this.state.info}</pre>
        <button onClick={()=>window.location.reload()} style={{marginTop:20,padding:'10px 24px',background:'#e94560',border:'none',borderRadius:8,color:'#fff',cursor:'pointer',fontSize:14}}>🔄 Recharger</button>
      </div>
    );
    return this.props.children;
  }
}

function PrivateRoute({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return children;
}

function RedirectParRole() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (ROLES_OPERATEUR.includes(user.role)) return <Navigate to="/operateur" replace />;
  if (user.role === 'qualite') return <Navigate to="/qualite" replace />;
  return <Navigate to="/chef" replace />;
}

export default function App() {
  return (
    <>
      <Toaster position="top-center" toastOptions={{ duration: 3000, className: 'naido-toast' }} />
      <ConfirmHost />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/reinitialiser" element={<ReinitialiserMdp />} />
        <Route path="/operateur/*" element={
          <PrivateRoute roles={ROLES_OPERATEUR}>
            <Operateur />
          </PrivateRoute>
        }/>
        <Route path="/regleur/*" element={<Navigate to="/operateur" replace />}/>
        <Route path="/ronde/*" element={
          <PrivateRoute roles={['chef_atelier','directeur','super_admin']}>
            <RondeChef/>
          </PrivateRoute>
        }/>
        <Route path="/non-conformite/*" element={
          <PrivateRoute roles={['qualite','chef_atelier','directeur','super_admin']}>
            <NonConformite/>
          </PrivateRoute>
        }/>
        <Route path="/cession/*" element={
          <PrivateRoute roles={['qualite','chef_atelier','directeur','super_admin']}>
            <ControleAvantCession/>
          </PrivateRoute>
        }/>
        <Route path="/qualite/*" element={
          <PrivateRoute roles={['qualite']}>
            <Qualite />
          </PrivateRoute>
        }/>
        <Route path="/chef/*" element={
          <ErrorBoundary>
            <PrivateRoute roles={ROLES_CHEF}>
              <ChefAtelier />
            </PrivateRoute>
          </ErrorBoundary>
        }/>
        <Route path="/" element={<RedirectParRole />} />
        <Route path="*" element={<RedirectParRole />} />
      </Routes>
    </>
  );
}
