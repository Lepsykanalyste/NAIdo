import React, { useState, useEffect } from 'react';
import axios from 'axios';
import JournalActivite from './JournalActivite';
import { ouvrirFichier, ImageFichier } from '../utils/fichiers.jsx';
import AssistantNAI from './AssistantNAI.jsx';
import AssistantV2 from '../v2/AssistantV2.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useMotion } from '../motion/MotionProvider.jsx';
import { themeResolu } from '../motion/theme.js';
import { changerVueAnime } from '../motion/transitions.js';
import { AnimatedPage } from '../motion/components/index.jsx';
import SidebarV2 from '../v2/SidebarV2.jsx';
import HeaderV2 from '../v2/HeaderV2.jsx';
import DashboardV2 from '../v2/DashboardV2.jsx';
import UtilisateursV2 from '../v2/UtilisateursV2.jsx';
import StockV2 from '../v2/StockV2.jsx';
import VentesV2 from '../v2/VentesV2.jsx';
import ClientsV2 from '../v2/ClientsV2.jsx';
import FournisseursV2 from '../v2/FournisseursV2.jsx';
import ArticlesV2 from '../v2/ArticlesV2.jsx';
import BonsCommandeV2 from '../v2/BonsCommandeV2.jsx';
import OrdresFabricationV2 from '../v2/OrdresFabricationV2.jsx';
import DevisV2 from '../v2/DevisV2.jsx';
import DemandesFabricationV2 from '../v2/DemandesFabricationV2.jsx';
import QhseV2 from '../v2/QhseV2.jsx';
import AlertesV2 from '../v2/AlertesV2.jsx';
import OrdresLivraisonV2 from '../v2/OrdresLivraisonV2.jsx';
import BonsCessionV2 from '../v2/BonsCessionV2.jsx';
import { StockMPV2, StockAT3V2, DbmV2 } from '../v2/StocksMagasinV2.jsx';
import { QuarantaineV2, MatieresPremieresV2 } from '../v2/QuarantaineMPV2.jsx';
import { NonConformitesV2, RondesV2, ControleCessionV2 } from '../v2/QualiteV2.jsx';
import { SuiviProductionV2, PlanningMachinesV2, RapportsJournauxV2 } from '../v2/ProductionV2.jsx';
import ParametresV2 from '../v2/ParametresV2.jsx';
import CommandesAchatV2 from '../v2/CommandesAchatV2.jsx';
import GmaoV2 from '../v2/GmaoV2.jsx';
import RhV2 from '../v2/RhV2.jsx';
import KpiV2 from '../v2/KpiV2.jsx';
import JournalV2 from '../v2/JournalV2.jsx';
import ReferentielsV2 from '../v2/ReferentielsV2.jsx';
// Lecture de la préférence d'interface (V2 ou classique), mémorisée sur ce poste
// V2 = seule interface de l'application
const interfaceV2Active = () => true;
import { AnimatedCounter, BarreAnimee } from '../motion/components/Donnees.jsx';
import { AnimatedSearch, AnimatedEmptyState, AnimatedSkeleton } from '../motion/components/Bibliotheque.jsx';
import { AnimatedCard } from '../motion/components/index.jsx';
import { COURBE, DUREES, DEPLACEMENT } from '../motion/config.js';

import Atelier3Flux from './Atelier3Flux';
import DBM_StockAT3, { DashboardMagasinMP, ModuleStockMP, ModuleStockAT3 } from './DBM_StockAT3';
import RondeChef from './RondeChef';
import NonConformite from './NonConformite';
import NcMatieresPanel from './NcMatieres.jsx';
import ControleAvantCession from './ControleAvantCession';
import { CompositionFicheArticle, CompositionOF } from './CompositionArticle';
import AchatsV2, { ArticlesDivers, DashboardAchat, DemandesAchatAtelier, SectionStockBas } from './Achats';
import toast from 'react-hot-toast';
import { confirmer, saisir } from '../utils/confirmer.jsx';
import { ouvrirPdfSecurise, telechargerSecurise } from '../utils/pdf';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const API = '/api';
const PermissionsContext = React.createContext({});
const usePerms = () => React.useContext(PermissionsContext);

// ══════════════════════════════════════════════════════════════
// COMPOSANTS PARTAGÉS — évite le re-render / perte de focus
// ══════════════════════════════════════════════════════════════

const InputField = ({ label, value, onChange, type='text', placeholder='', note='', required=false }) => (
  <div>
    <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>
      {label}
      {required && <span style={{ color:'#dc2626' }}> *</span>}
      {note && <span style={{ fontSize:10, color:'#9ca3af', marginLeft:5 }}>{note}</span>}
    </label>
    <input
      type={type}
      value={value||''}
      placeholder={placeholder}
      onChange={onChange}
      style={{
        width:'100%', border:'1px solid #d1d5db', borderRadius:8,
        padding:'9px', fontSize:13, boxSizing:'border-box',
        textAlign: type==='number' ? 'center' : 'left'
      }}
    />
  </div>
);

const SelectField = ({ label, value, onChange, options, required=false }) => (
  <div>
    <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>
      {label}
      {required && <span style={{ color:'#dc2626' }}> *</span>}
      {required && !value && <span style={{ fontSize:10, color:'#dc2626', marginLeft:4 }}>requis</span>}
    </label>
    <select
      value={value||''}
      onChange={onChange}
      style={{
        width:'100%', border:`1px solid ${required&&!value?'#fca5a5':'#d1d5db'}`,
        borderRadius:8, padding:'9px', fontSize:13, background:'#fff'
      }}
    >
      <option value="">-- Sélectionner --</option>
      {options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
    </select>
  </div>
);

const FileField = ({ label, file, onFile, accept, icon }) => (
  <div>
    <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>{icon} {label}</label>
    <label style={{
      display:'block', border:`2px dashed ${file ? '#16a34a' : '#d1d5db'}`,
      borderRadius:8, padding:'10px 14px', cursor:'pointer',
      background: file ? '#f0fdf4' : '#fafafa',
      fontSize:12, color: file ? '#15803d' : '#6b7280', textAlign:'center'
    }}>
      {file ? `✓ ${file.name}` : `Cliquez pour choisir (${accept})`}
      <input type="file" accept={accept} style={{ display:'none' }}
        onChange={e => onFile(e.target.files[0])}/>
    </label>
  </div>
);


// ── ICÔNES SVG ───────────────────────────────────────────────
const Icon = ({ d, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d}/>
  </svg>
);

const ICONS = {
  dashboard:  "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  production: "M2 20h20M4 20V10l8-6 8 6v10",
  planning:   "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  articles:   "M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zM16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16",
  stock:      "M5 8h14M5 8a2 2 0 1 0-4 0v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8m-4 0V5a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v3",
  cession:    "M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4",
  rapport:    "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z",
  qhse:       "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  gmao:       "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
  ia:         "M7 7h10v10H7zM10 2v5M14 2v5M10 17v5M14 17v5M2 10h5M2 14h5M17 10h5M17 14h5",
  users:      "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm14 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  import:     "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
  alertes:    "M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0",
  kpi:        "M18 20V10M12 20V4M6 20v-6",
  logout:     "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  clipboard:  "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z",
  devis:      "M6 2h8l5 5v15H6zM14 2v5h5M9 12h7M9 16h7",
  bc:         "M3 4h2l2.5 11h10.5l2-7H7M8 19a1 1 0 1 0 2 0 1 1 0 1 0-2 0M16 19a1 1 0 1 0 2 0 1 1 0 1 0-2 0",
  df:         "M14 2H6v20h12V8zM14 2v6h6M12 11v6M9 14h6",
  of:         "M2 20h20M4 20V10l5 4V10l5 4V6h6v14",
  quarantaine:"M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5zM12 8v5M12 16v.5",
  rapportjour:"M7 3h10v18H7zM10 7h4M10 11h4M10 15h2",
  matieres:   "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5",
  articles_divers:"M3 12V3h9l9 9-9 9zM7.5 7.5h.01",
  dbm:        "M12 3v18M6 21h12M4 7h16M4 7l-2 6a2 2 0 0 0 4 0zM20 7l-2 6a2 2 0 0 0 4 0z",
  stock_at3:  "M4 5c0-1.7 3.6-3 8-3s8 1.3 8 3v14c0 1.7-3.6 3-8 3s-8-1.3-8-3zM4 5c0 1.7 3.6 3 8 3s8-1.3 8-3M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  stock_mp:   "M2 8h20v11H2zM6 8V5h12v3M2 12h20",
  ol:         "M2 6h12v10H2zM14 10h4l4 3v3h-8M4 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  clients:    "M3 7h18v13H3zM9 7V4h6v3M3 12h18",
  vente:      "M3 17l6-6 4 4 8-8M15 7h6v6",
  fournisseurs:"M4 21V4h10v17M14 9h6v12M3 21h18M7 8h2M7 12h2M7 16h2",
  achat:      "M5 7h14l-1 13H6zM9 7V5a3 3 0 0 1 6 0v2",
  ronde:      "M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12zM10 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  nc:         "M12 3l10 18H2zM12 10v5M12 18v.5",
  cession_ctrl:"M3 3h18v18H3zM7 12l3 3 7-7",
  rh:         "M3 5h18v14H3zM8 11a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5 16a3 3 0 0 1 6 0M15 10h3M15 14h3",
  journal:    "M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2zM22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z",
  referentiels:"M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4zM8 4v12",
  settings:   "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
};

// Chaque entrée de menu a son propre symbole (clé = id du menu), sinon l'icône de sa famille
const iconeItem = (item) => ICONS[item.id] || ICONS[item.icon];

const MENU = [
  { id:'dashboard',   label:'Tableau de bord',    icon:'dashboard',   color:'#14532d' },
  { id:'separator1',  label:'PRODUCTION',          separator:true },
  { id:'devis',       label:'Devis',                   icon:'clipboard', color:'#0891b2' },
  { id:'bc',          label:'Bons de Commande',        icon:'clipboard', color:'#0369a1' },
  { id:'df',          label:'Demandes de Fabrication', icon:'clipboard', color:'#7c3aed' },
  { id:'of',          label:'Ordres de Fabrication', icon:'clipboard', color:'#0369a1' },
  { id:'quarantaine',  label:'Quarantaine',    icon:'clipboard',  color:'#d97706' },
  { id:'production',  label:'Suivi Production',    icon:'production',  color:'#1d4ed8' },
  { id:'planning',    label:'Planning Machines',   icon:'planning',    color:'#0369a1' },
  { id:'rapportjour', label:'Rapports Journaliers',icon:'rapport',     color:'#0f766e' },
  { id:'separator2',  label:'STOCKS & ARTICLES',   separator:true },
  { id:'articles',    label:'Articles (Produits)',  icon:'articles',    color:'#7e22ce' },
  { id:'matieres',    label:'Matières Premières',   icon:'articles',    color:'#1d4ed8' },
  { id:'articles_divers', label:'Articles Divers',  icon:'articles',    color:'#0369a1' },
  { id:'stock',       label:'Stock',               icon:'stock',       color:'#6d28d9' },
  { id:'dbm',         label:'DBM — Matières',       icon:'stock',       color:'#92400e' },
  { id:'stock_at3',   label:'Stock AT3',            icon:'stock',       color:'#15803d' },
  { id:'stock_mp',    label:'Stock MP',             icon:'stock',       color:'#0369a1' },
  { id:'cession',     label:'Bons de Cession',     icon:'cession',     color:'#4338ca' },
  { id:'ol',          label:'Ordres de Livraison', icon:'cession',     color:'#15803d' },
  { id:'separator2b', label:'VENTE & ACHAT',        separator:true },
  { id:'clients',     label:'Clients',             icon:'articles',    color:'#0369a1' },
  { id:'vente',       label:'Ventes',              icon:'stock',       color:'#15803d' },
  { id:'fournisseurs',label:'Fournisseurs',         icon:'articles',    color:'#6d28d9' },
  { id:'achat',       label:'Commandes Achat',     icon:'stock',       color:'#9333ea' },
  { id:'separator3',  label:'QHSE & MAINTENANCE',  separator:true },
  { id:'ronde',       label:'Ronde Chef de Quart',  icon:'qhse',        color:'#d97706' },
  { id:'nc',          label:'Non-Conformités',       icon:'qhse',        color:'#dc2626' },
  { id:'cession_ctrl',label:'Contrôle Avant Cession',icon:'cession',    color:'#059669' },
  { id:'qhse',        label:'QHSE',                icon:'qhse',        color:'#16a34a' },
  { id:'gmao',        label:'GMAO / Maintenance',  icon:'gmao',        color:'#92400e' },

  { id:'separator4b', label:'RESSOURCES HUMAINES', separator:true },
  { id:'rh',          label:'RH — Employés & Paie',  icon:'users',       color:'#0891b2' },
  { id:'separator4',  label:'ADMIN & IA',          separator:true },
  { id:'kpi',         label:'KPI & Rapports',      icon:'kpi',         color:'#be185d' },
  { id:'ia',          label:'Assistant IA',        icon:'ia',          color:'#1e40af' },
  { id:'users',       label:'Utilisateurs',        icon:'users',       color:'#374151' },
  { id:'alertes',     label:'Alertes',             icon:'alertes',     color:'#dc2626' },


  { id:'journal',     label:'Journal',             icon:'file-text',   color:'#475569' },
  { id:'parametres',  label:'Paramètres', icon:'settings', color:'#1e1b4b' },
  { id:'referentiels',label:'Référentiels',        icon:'articles',    color:'#6b7280' },
];

// ══════════════════════════════════════════════════════════════
// MENU PAR RÔLE
// ══════════════════════════════════════════════════════════════
const MENU_PAR_ROLE = {
  super_admin:   null, // tout
  directeur:     null, // tout
  chef_atelier:  ['dashboard','separator1','at3flux','of','quarantaine','production','planning','separator2','dbm','stock_at3','cession','demandes_achat','separator3','ronde','nc','cession_ctrl','gmao','alertes'],
  regleur:       ['dashboard','separator1','of','production','planning','alertes'],
  commercial:    ['dashboard','separator1','devis','bc','df','ol','separator2b','clients','vente','alertes'],
  commercial_at3: ['dashboard','devis','bc','df','ol','separator1','production','separator2','articles','stock','separator2b','clients','vente','cession','separator3','nc','alertes','ia'],
  operateur:     ['dashboard','separator1','of','production','alertes'],
  operateur_ext: ['dashboard','separator1','of','production','alertes'],
  operateur_sou: ['dashboard','separator1','of','production','alertes'],
  operateur_imp: ['dashboard','separator1','of','production','alertes'],
  operateur_dec: ['dashboard','separator1','of','production','cession','alertes'],
  magasinier:    ['dashboard','separator2','stock','cession','alertes'],
  magasinier_at3:['dashboard','separator2','stock','cession','alertes'],
  magasinier_mp: ['dashboard','dbm','stock_mp','alertes'],
  magasinier_central:['dashboard','separator2','stock','cession','separator2b','vente','alertes'],
  qualite:       ['dashboard','separator1','of','production','separator3','ronde','nc','cession_ctrl','qhse','alertes'],
  qhse:          ['dashboard','separator3','qhse','gmao','alertes'],
  rh:            ['dashboard','separator4b','rh','alertes'],
  technicien:    ['dashboard','separator3','gmao','alertes'],
  achat:         ['dashboard','separator2','matieres','articles_divers','referentiels','fournisseurs','achat','alertes'],
  vente:         ['dashboard','separator2b','clients','vente','alertes'],
  responsable_qhse:  ['dashboard','separator3','qhse','gmao','alertes'],
  responsable_rh:    ['dashboard','separator4b','rh','alertes'],
  technicien_gmao:   ['dashboard','separator3','gmao','alertes'],
  responsable_stock: ['dashboard','separator2','stock','cession','alertes'],
  comptable:         ['dashboard','separator2','stock','separator2b','vente','achat','alertes'],
  transitaire:       ['dashboard','separator2b','achat','alertes'],
};

const btnMenuPerso = { width:'100%', padding:'6px 10px', borderRadius:6, border:'1px solid #374151', background:'#1f2937', color:'#e5e7eb', cursor:'pointer', fontSize:12, textAlign:'left' };
const flechePerso = { background:'#1f2937', border:'1px solid #374151', color:'#e5e7eb', borderRadius:4, width:20, height:20, cursor:'pointer', fontSize:11, padding:0, lineHeight:1 };

// Menu de la personne : seuls les ecrans coches dans la matrice restent (les separateurs vides sont retires)
function menuPourMoi(menu, ecrans) {
  if (!ecrans || ecrans.tout) return menu;
  const voir = new Set(ecrans.ecrans);
  const filtre = menu.filter(i => i.id.startsWith('separator') || voir.has(i.id) || i.id === 'journal');
  return filtre.filter((item, idx) => {
    if (!item.id.startsWith('separator')) return true;
    const suivant = filtre[idx + 1];
    return !!suivant && !suivant.id.startsWith('separator');
  });
}

function getMenuFiltre(role) {
  const autorise = MENU_PAR_ROLE[role];
  // Paramètres : reserve au super administrateur, invisible pour les autres roles
  const sansParametres = liste => (role === 'super_admin' ? liste : liste.filter(item => item.id !== 'parametres'));
  if (autorise === null) return sansParametres(MENU); // super_admin et directeur voient tout
  if (!autorise) return sansParametres(MENU.filter(item => ['dashboard', 'alertes', 'journal'].includes(item.id))); // role inconnu : acces minimal
  return sansParametres(MENU.filter(item => autorise.includes(item.id) || item.id === 'journal'));
}

// ══════════════════════════════════════════════════════════════
// COMPOSANTS DE SECTION
// ══════════════════════════════════════════════════════════════



// ══════════════════════════════════════════════════════════════
// MODULE DEMANDES DE FABRICATION
// ══════════════════════════════════════════════════════════════


// ══════════════════════════════════════════════════════════════
// MODULE DEVIS
// ══════════════════════════════════════════════════════════════
// Module Devis : vue V2 par défaut, gestion avancée (classique) pour créer et faire évoluer les devis
function DevisModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <DevisV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <GestionDevis />
    </div>
  );
}

function GestionDevis() {
  const { user } = useAuth();
  const [vue, setVue] = useState('liste');
  const [devis, setDevis] = useState([]);
  const [articles, setArticles] = useState([]);
  const [clients, setClients] = useState([]);
  const [searchArt, setSearchArt] = useState('');
  const [pageProd, setPageProd] = useState(1);
  const [showTransfo, setShowTransfo] = useState(null);
  const [showEmail, setShowEmail] = useState(null);
  const [emailConfig, setEmailConfig] = useState({host:'smtp.gmail.com',port:'587',user:'',pass:''});
  const [sendingEmail, setSendingEmail] = useState(false);
  const [lignes, setLignes] = useState([]);
  const [clientInfo, setClientInfo] = useState(null);
  const [form, setForm] = useState({
    client_id:'', date_validite:'', conditions_livraison:'',
    notes:'', remise_pct:'0', remise_amt:'', taux_tva:'18'
  });
  const [tfForm, setTfForm] = useState({
    date_livraison_souhaitee:'', reference_client:'', adresse_livraison:'', notes:''
  });
  const [tfFichier, setTfFichier] = useState(null);
  const [tfAVenir, setTfAVenir] = useState(false);
  const [tfAL, setTfAL] = useState({ ref:'', date:'', aVenir:false });   // appel à livraison du client
  const PER_PAGE = 10;

  const charger = async () => {
    try {
      const [d,a,c] = await Promise.all([
        axios.get(`${API}/devis`).catch(()=>({data:[]})),
        axios.get(`${API}/articles`).catch(()=>({data:[]})),
        axios.get(`${API}/vente/clients`).catch(()=>({data:[]})),
      ]);
      setDevis(Array.isArray(d.data)?d.data:[]);
      setArticles(Array.isArray(a.data)?a.data:[]);
      setClients(Array.isArray(c.data)?c.data:[]);
    } catch {}
  };

  useEffect(()=>{ charger(); },[]);

  const artPF = articles.filter(a=>a.type_article==='produit_fini'&&
    (!searchArt||a.designation.toLowerCase().includes(searchArt.toLowerCase())||
     a.code.toLowerCase().includes(searchArt.toLowerCase())));
  const artPage = artPF.slice((pageProd-1)*PER_PAGE, pageProd*PER_PAGE);
  const totalPages = Math.ceil(artPF.length/PER_PAGE);

  const calcLigne = (l) => {
    const pu = parseFloat(l.prix_unitaire_ht||0);
    const qte = parseFloat(l.quantite_pieces||0);
    const rem = parseFloat(l.remise_pct||0);
    const tva = parseFloat(l.taux_tva||18);
    const ht = pu * qte * (1 - rem/100);
    const tva_amt = ht * tva / 100;
    return {ht, tva: tva_amt, ttc: ht + tva_amt};
  };

  const subtotalHT = lignes.reduce((s,l)=>s+calcLigne(l).ht,0);
  const totalTVA = lignes.reduce((s,l)=>s+calcLigne(l).tva,0);
  const discAmt = parseFloat(form.remise_amt)||subtotalHT*parseFloat(form.remise_pct||0)/100;
  const totalTTC = subtotalHT+totalTVA-discAmt;

  const addLigne = (art) => {
    if(lignes.find(l=>l.article_id===art.id)) return;
    setLignes(prev=>[...prev,{
      article_id:art.id, designation:art.designation, article_code:art.code,
      quantite_pieces:'1', quantite_kg:String(art.poids_theorique_kg||0),
      prix_unitaire_ht:String(art.prix_vente_fcfa||''), remise_pct:'0', taux_tva:'18',
    }]);
  };

  const updateLigne = (i,field,val) => {
    setLignes(prev=>{
      const next=[...prev];
      next[i]={...next[i],[field]:val};
      // Recalculer quantite_kg si on change quantite_pieces
      if(field==='quantite_pieces'){
        const art = next[i];
        const poids = parseFloat(art.poids_piece_kg||art.poids_theorique_kg||0);
        if(poids>0) next[i].quantite_kg = String((parseFloat(val||0)*poids).toFixed(3));
      }
      return next;
    });
  };

  const reset = () => {
    setLignes([]);
    setForm({client_id:'',date_validite:'',conditions_livraison:'',notes:'',remise_pct:'0',remise_amt:'',taux_tva:'18'});
    setClientInfo(null); setSearchArt('');
  };

  const sauver = async (statut) => {
    if(!form.client_id){toast.error('Client requis');return;}
    if(lignes.length===0){toast.error('Ajoutez au moins un article');return;}
    try {
      await axios.post(`${API}/devis`,{...form,lignes,statut_initial:statut});
      toast.success(statut==='brouillon'?'Brouillon sauvegardé !':'Devis créé !');
      setVue('liste'); reset(); charger();
    } catch(e){toast.error(e.response?.data?.error||'Erreur');}
  };

  const ouvrirModalEdit = async (ol) => {
    setMode('bc'); setStep(2); setShowModal(true); setSearchBC('');
    setBcChoisi({id:ol.bc_id,numero_bc:ol.numero_bc,client_nom:ol.client_nom,client_id:ol.client_id,reference_client:ol.reference_client});
    setFormInfo({date_livraison_prevue:ol.date_livraison_prevue?ol.date_livraison_prevue.slice(0,10):'',adresse_livraison:ol.adresse_livraison||'',transporteur:ol.transporteur||'',notes:ol.notes||'',est_derogatoire:ol.est_derogatoire||false});
    try {
      const {data:lignes} = await axios.get(API+'/ol/'+ol.id+'/lignes');
      setLignesOL(lignes.map(l=>({...l,bc_ligne_id:l.bc_ligne_id,quantite_commandee:parseFloat(l.quantite_commandee||0),quantite_livrer:parseFloat(l.quantite_livrer||0),stock_dispo:getStock(l.article_id),inclure:true})));
    } catch { toast.error('Erreur chargement lignes'); }
  };
  const modifierOL = async () => {
    const lignesActives=lignesOL.filter(l=>l.inclure&&parseFloat(l.quantite_livrer)>0);
    if(!lignesActives.length){toast.error('Au moins une ligne requise');return;}
    try {
      await axios.put(API+'/ol/'+olEdit.id,{client_id:bcChoisi.client_id,date_livraison_prevue:formInfo.date_livraison_prevue||null,adresse_livraison:formInfo.adresse_livraison||null,notes:formInfo.notes||null,transporteur:formInfo.transporteur||null,est_derogatoire:formInfo.est_derogatoire,lignes:lignesActives.map(l=>({bc_ligne_id:l.bc_ligne_id,article_id:l.article_id,designation:l.designation||l.article_nom||'',quantite_commandee:l.quantite_commandee,quantite_livrer:parseFloat(l.quantite_livrer)}))});
      toast.success('OL modifié !'); setShowModal(false); setOlEdit(null); charger();
    } catch(e){toast.error(e.response?.data?.error||'Erreur modification OL');}
  };
  const changerStatut = async (id,statut) => {
    try{await axios.put(`${API}/devis/${id}/statut`,{statut});toast.success('Statut mis à jour');charger();}
    catch{toast.error('Erreur');}
  };
  // Validation des devis : direction commerciale, puis direction générale
  const estDG = ['directeur','super_admin'].includes(user?.role);
  const devisValide = d => !d.validation || d.validation==='validee';   // les anciens devis (sans validation) restent utilisables
  const validerDevis = async (d, final) => {
    try{await axios.post(`${API}/devis/${d.id}/validation`,{final:!!final});toast.success('Devis validé');charger();}
    catch(e){toast.error(e.response?.data?.error||'Erreur validation');}
  };
  const refuserDevis = async (d) => {
    const motif = (await saisir(`Motif du refus du devis ${d.numero_devis} :`));
    if(!motif) return;
    try{await axios.post(`${API}/devis/${d.id}/refus-validation`,{motif});toast.success('Devis refusé');charger();}
    catch(e){toast.error(e.response?.data?.error||'Erreur');}
  };
  const labelValidation = d => ({en_attente_commerciale:'⏳ À valider : direction commerciale',en_attente_direction:'⏳ À valider : direction générale',refusee:'✗ Validation refusée'}[d.validation]||'');
  const envoyerEmail = async () => {
    setSendingEmail(true);
    try {
      const res = await axios.post(`${API}/devis/${showEmail.id}/envoyer-email`, {email_config: emailConfig});
      toast.success(res.data.message);
      setShowEmail(null);
      charger();
    } catch(e) { toast.error(e.response?.data?.error||'Erreur envoi email'); }
    finally { setSendingEmail(false); }
  };

  const transformerBC = async () => {
    if (!tfFichier && !tfAVenir) return toast.error('Joignez le bon de commande du client, ou cochez « À VENIR »');
    if (!tfAL.ref.trim() && !tfAL.aVenir) return toast.error("Indiquez la référence de l'appel à livraison, ou cochez « À VENIR »");
    const fd = new FormData();
    Object.entries(tfForm).forEach(([k,v])=>fd.append(k, v||''));
    if (tfFichier) fd.append('fichier_bc', tfFichier);
    fd.append('bc_a_venir', tfAVenir ? 'true' : 'false');
    fd.append('appel_livraison_ref', tfAL.ref); fd.append('appel_livraison_date', tfAL.date); fd.append('al_a_venir', tfAL.aVenir ? 'true' : 'false');
    try{
      await axios.post(`${API}/devis/${showTransfo.id}/transformer-bc`, fd);
      toast.success('BC créé !');setShowTransfo(null);setTfFichier(null);setTfAVenir(false);setTfAL({ref:'',date:'',aVenir:false});charger();
    }catch(e){toast.error(e.response?.data?.error||'Erreur');}
  };

  const couleurStatut = s=>({brouillon:'#6b7280',envoye:'#0369a1',accepte:'#15803d',refuse:'#dc2626',expire:'#9ca3af',transforme:'#7c3aed'}[s]||'#6b7280');
  const bgStatut = s=>({brouillon:'#f3f4f6',envoye:'#e0f2fe',accepte:'#dcfce7',refuse:'#fee2e2',expire:'#f3f4f6',transforme:'#f5f3ff'}[s]||'#f3f4f6');
  const labelStatut = s=>({brouillon:'Brouillon',envoye:'Envoyé',accepte:'Accepté',refuse:'Refusé',expire:'Expiré',transforme:'→ BC créé'}[s]||s);
  const inp = (extra={})=>({width:'100%',padding:'8px 10px',borderRadius:7,border:'1px solid #d1d5db',fontSize:13,...extra});

  // ── LISTE ──
  if(vue==='liste') return (
    <div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12,flex:1,marginRight:16}}>
          {[
            {label:'Total',value:devis.length,color:'#0891b2',fond:'#e0f2fe',icon:'📋'},
            {label:'Envoyés',value:devis.filter(d=>d.statut==='envoye').length,color:'#0369a1',fond:'#dbeafe',icon:'📤'},
            {label:'Acceptés',value:devis.filter(d=>d.statut==='accepte').length,color:'#15803d',fond:'#dcfce7',icon:'✅'},
          ].map(k=>(
            <AnimatedCard key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:14}}>
              <span className="naido-pastille" style={{background:k.fond}}>{k.icon}</span>
              <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginTop:8}}>{k.label}</div>
              <div style={{fontSize:26,fontWeight:800,color:k.color,marginTop:2,fontVariantNumeric:'tabular-nums'}}><AnimatedCounter valeur={k.value}/></div>
            </AnimatedCard>
          ))}
        </div>
        <button onClick={()=>setVue('nouveau')} style={{background:'#0891b2',color:'#fff',border:'none',borderRadius:8,padding:'10px 20px',cursor:'pointer',fontWeight:700,fontSize:13}}>
          + Nouveau devis
        </button>
      </div>
      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'hidden'}}>
        {devis.length===0?(
          <div style={{padding:40,textAlign:'center',color:'#6b7280'}}>
            <div style={{fontSize:32,marginBottom:8}}>📋</div>Aucun devis
          </div>
        ):(
          <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
            <thead><tr style={{background:'#f0f9ff'}}>
              {['N° Devis','Client','Articles','Montant TTC','Validité','Statut','Actions'].map(h=>(
                <th key={h} style={{padding:'10px 12px',textAlign:'left',fontWeight:600,color:'#0891b2',borderBottom:'2px solid #bae6fd'}}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {devis.map((d,i)=>(
                <tr key={d.id} style={{borderBottom:'1px solid #f3f4f6',background:i%2===0?'#fff':'#fafafa'}}>
                  <td style={{padding:'9px 12px',fontWeight:700,color:'#0891b2'}}>{d.numero_devis}</td>
                  <td style={{padding:'9px 12px'}}>{d.client_nom||'—'}</td>
                  <td style={{padding:'9px 12px',textAlign:'center'}}>{d.nb_lignes||0}</td>
                  <td style={{padding:'9px 12px',fontWeight:600}}>{d.montant_total_fcfa?parseFloat(d.montant_total_fcfa).toLocaleString('fr-FR')+' FCFA':'—'}</td>
                  <td style={{padding:'9px 12px',fontSize:12,color:d.date_validite&&new Date(d.date_validite)<new Date()?'#dc2626':'#374151'}}>
                    {d.date_validite?new Date(d.date_validite).toLocaleDateString('fr-FR'):'—'}
                  </td>
                  <td style={{padding:'9px 12px'}}>
                    <span style={{background:bgStatut(d.statut),color:couleurStatut(d.statut),padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>{labelStatut(d.statut)}</span>
                    {labelValidation(d)&&<div style={{fontSize:10,color:d.validation==='refusee'?'#dc2626':'#92400e',marginTop:3}}>{labelValidation(d)}</div>}
                  </td>
                  <td style={{padding:'9px 12px',display:'flex',gap:5}}>
                    {d.validation==='en_attente_commerciale'&&(estDG||user?.role==='commercial')&&(
                      <button onClick={()=>validerDevis(d,estDG)} style={{background:'#dcfce7',color:'#15803d',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11,fontWeight:700}}>{estDG?'✓ Valider (commerciale + générale)':'✓ Valider (dir. commerciale)'}</button>
                    )}
                    {d.validation==='en_attente_direction'&&estDG&&(
                      <button onClick={()=>validerDevis(d,false)} style={{background:'#dcfce7',color:'#15803d',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11,fontWeight:700}}>✓ Valider (dir. générale)</button>
                    )}
                    {(d.validation==='en_attente_direction'&&estDG||d.validation==='en_attente_commerciale'&&(estDG||user?.role==='commercial'))&&(
                      <button onClick={()=>refuserDevis(d)} style={{background:'#fee2e2',color:'#dc2626',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11}}>✗ Refuser</button>
                    )}
                    <button onClick={()=>ouvrirPdfSecurise(`/api/devis/${d.id}/pdf`)} style={{background:'#e0f2fe',color:'#0891b2',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11}}>🖨</button>
                    {(d.statut==='brouillon'||d.statut==='envoye')&&devisValide(d)&&<button onClick={()=>setShowEmail(d)} style={{background:'#fef3c7',color:'#d97706',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11}}>✉ Email</button>}
                    {d.statut==='brouillon'&&devisValide(d)&&<button onClick={()=>changerStatut(d.id,'envoye')} style={{background:'#dbeafe',color:'#0369a1',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11}}>📤</button>}
                    {d.statut==='envoye'&&<button onClick={()=>changerStatut(d.id,'accepte')} style={{background:'#dcfce7',color:'#15803d',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11}}>✓</button>}
                    {d.statut==='envoye'&&<button onClick={()=>changerStatut(d.id,'refuse')} style={{background:'#fee2e2',color:'#dc2626',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11}}>✗</button>}
                    {d.statut==='accepte'&&<button onClick={()=>setShowTransfo(d)} style={{background:'#f5f3ff',color:'#7c3aed',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11,fontWeight:700}}>→ BC</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showEmail&&(
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center'}}>
          <div style={{background:'#fff',borderRadius:14,padding:24,width:480,maxWidth:'90vw'}}>
            <div style={{fontWeight:800,fontSize:15,marginBottom:4,color:'#d97706'}}>✉ Envoyer le devis par email</div>
            <div style={{fontSize:13,color:'#6b7280',marginBottom:16}}>Devis {showEmail?.numero_devis} → {showEmail?.client_nom}</div>
            <div style={{background:'#fef3c7',borderRadius:8,padding:10,marginBottom:14,fontSize:12,color:'#92400e'}}>
              ⚠ Configurez votre compte email pour l'envoi. Le client recevra un lien pour valider directement.
            </div>
            {[
              ['Serveur SMTP','host','smtp.gmail.com'],
              ['Port','port','587'],
              ['Email expéditeur (commercial)','user','votre@email.com'],
              ['Mot de passe app','pass',''],
            ].map(([l,k,ph])=>(
              <div key={k} style={{marginBottom:8}}>
                <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:3}}>{l}</div>
                <input type={k==='pass'?'password':'text'} value={emailConfig[k]}
                  onChange={e=>setEmailConfig(p=>({...p,[k]:e.target.value}))}
                  style={{width:'100%',padding:'7px 10px',border:'1px solid #e5e7eb',borderRadius:6,fontSize:13}}
                  placeholder={ph}/>
              </div>
            ))}
            <div style={{background:'#f0fdf4',borderRadius:8,padding:10,marginBottom:14,fontSize:12,color:'#374151'}}>
              📧 Le client recevra un bouton <strong>"✓ Valider ce devis"</strong> — en cliquant, son accord est enregistré automatiquement ici.
            </div>
            <div style={{display:'flex',gap:8}}>
              <button onClick={envoyerEmail} disabled={sendingEmail||!emailConfig.user||!emailConfig.pass}
                style={{flex:1,background:sendingEmail||!emailConfig.user||!emailConfig.pass?'#d1d5db':'#d97706',color:'#fff',border:'none',borderRadius:8,padding:'10px',cursor:sendingEmail?'not-allowed':'pointer',fontWeight:700}}>
                {sendingEmail?'Envoi...' :'✉ Envoyer'}
              </button>
              <button onClick={()=>setShowEmail(null)} style={{background:'#f3f4f6',border:'none',borderRadius:8,padding:'10px 16px',cursor:'pointer'}}>Annuler</button>
            </div>
          </div>
        </div>
      )}

      {showTransfo&&(
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center'}}>
          <div style={{background:'#fff',borderRadius:14,padding:24,width:440}}>
            <div style={{fontWeight:800,fontSize:15,marginBottom:14,color:'#15803d'}}>📦 Transformer en Bon de Commande</div>
            {[['Réf. commande client','reference_client','text','ex: CMD-2026-123'],
              ['Date livraison souhaitée','date_livraison_souhaitee','date',''],
              ['Adresse de livraison','adresse_livraison','text','Zone Industrielle, Abidjan'],
            ].map(([l,k,t,ph])=>(
              <div key={k} style={{marginBottom:10}}>
                <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:3}}>{l}</div>
                <input type={t} value={tfForm[k]} onChange={e=>setTfForm(p=>({...p,[k]:e.target.value}))}
                  style={inp()} placeholder={ph}/>
              </div>
            ))}
            <div style={{marginBottom:10}}>
              <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:3}}>Bon de commande du client *</div>
              <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" disabled={tfAVenir}
                onChange={e=>{const f=e.target.files[0]||null; setTfFichier(f); if(f) setTfAVenir(false);}} style={{fontSize:12}}/>
              <label style={{display:'flex',alignItems:'center',gap:6,marginTop:8,fontSize:12,color:'#374151'}}>
                <input type="checkbox" checked={tfAVenir} disabled={!!tfFichier} onChange={e=>setTfAVenir(e.target.checked)}/>
                À VENIR (le client enverra son bon de commande plus tard)
              </label>
            </div>
            <div style={{marginBottom:10,border:'1px solid #bbf7d0',background:'#f0fdf4',borderRadius:8,padding:10}}>
              <div style={{fontSize:11,fontWeight:700,color:'#15803d',marginBottom:6}}>🚚 Appel à livraison *</div>
              <input type="text" value={tfAL.ref} disabled={tfAL.aVenir} onChange={e=>setTfAL(p=>({...p,ref:e.target.value}))} style={inp({marginBottom:6})} placeholder="Référence de l'appel à livraison"/>
              <input type="date" value={tfAL.date} disabled={tfAL.aVenir} onChange={e=>setTfAL(p=>({...p,date:e.target.value}))} style={inp()}/>
              <label style={{display:'flex',alignItems:'center',gap:6,marginTop:8,fontSize:12,color:'#374151'}}>
                <input type="checkbox" checked={tfAL.aVenir} onChange={e=>setTfAL(p=>({...p,aVenir:e.target.checked,ref:e.target.checked?'':p.ref}))}/>
                À VENIR (le client enverra son appel à livraison plus tard)
              </label>
            </div>
            <div style={{display:'flex',gap:8,marginTop:14}}>
              <button onClick={transformerBC} style={{flex:1,background:'#15803d',color:'#fff',border:'none',borderRadius:8,padding:'10px',cursor:'pointer',fontWeight:700}}>✓ Créer le BC</button>
              <button onClick={()=>setShowTransfo(null)} style={{background:'#f3f4f6',border:'none',borderRadius:8,padding:'10px 16px',cursor:'pointer'}}>Annuler</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // ── NOUVEAU DEVIS layout exact Leinad ──
  return (
    <div>
      <div style={{marginBottom:16,display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
        <div>
          <div style={{fontWeight:800,fontSize:18}}>Nouveau Devis</div>
          <div style={{fontSize:13,color:'#6b7280'}}>Créer un devis pour un client NAI</div>
        </div>
        <button onClick={()=>{setVue('liste');reset();}} style={{fontSize:13,color:'#6b7280',background:'#fff',border:'1px solid #e5e7eb',borderRadius:8,padding:'7px 14px',cursor:'pointer'}}>
          ← Retour à la liste
        </button>
      </div>

      {/* Layout : gauche large + droite résumé */}
      <div style={{display:'flex',gap:16,alignItems:'flex-start'}}>

        {/* ── GAUCHE ── */}
        <div style={{flex:1,display:'flex',flexDirection:'column',gap:14}}>

          {/* Infos */}
          <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:20}}>
            <div style={{fontWeight:700,fontSize:14,marginBottom:14}}>Informations de la commande</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              <div style={{gridColumn:'1/-1'}}>
                <label style={{fontSize:12,fontWeight:600,color:'#374151',display:'block',marginBottom:4}}>Client *</label>
                <select value={form.client_id} onChange={e=>{
                  setForm(p=>({...p,client_id:e.target.value}));
                  setClientInfo(clients.find(x=>x.id===e.target.value)||null);
                }} style={{width:'100%',padding:'8px 12px',border:'1px solid #d1d5db',borderRadius:7,fontSize:13}}>
                  <option value="">Sélectionner le client…</option>
                  {clients.map(c=><option key={c.id} value={c.id}>{c.raison_sociale||c.nom}{c.telephone?' — '+c.telephone:''}</option>)}
                </select>
                {clientInfo&&(
                  <div style={{marginTop:6,background:'#f9fafb',border:'1px solid #e5e7eb',borderRadius:7,padding:'8px 12px',fontSize:12}}>
                    <strong>{clientInfo.raison_sociale||clientInfo.nom}</strong>
                    {clientInfo.telephone&&<div>📞 {clientInfo.telephone}</div>}
                    {clientInfo.email&&<div>✉ {clientInfo.email}</div>}
                  </div>
                )}
              </div>
              <div>
                <label style={{fontSize:12,fontWeight:600,color:'#374151',display:'block',marginBottom:4}}>Date du devis *</label>
                <input type="date" value={new Date().toISOString().split('T')[0]} readOnly style={{width:'100%',padding:'8px 12px',border:'1px solid #d1d5db',borderRadius:7,fontSize:13,background:'#f9fafb'}}/>
              </div>
              <div>
                <label style={{fontSize:12,fontWeight:600,color:'#374151',display:'block',marginBottom:4}}>Validité jusqu'au</label>
                <input type="date" value={form.date_validite} onChange={e=>setForm(p=>({...p,date_validite:e.target.value}))} style={{width:'100%',padding:'8px 12px',border:'1px solid #d1d5db',borderRadius:7,fontSize:13}}/>
              </div>
            </div>
          </div>

          {/* Lignes */}
          <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:20}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
              <div style={{fontWeight:700,fontSize:14}}>Lignes de commande</div>
              <span style={{fontSize:13,color:'#6b7280'}}>{lignes.length} article(s)</span>
            </div>
            <div style={{overflowX:'auto'}}>
              <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                <thead style={{background:'#f9fafb'}}>
                  <tr>
                    <th style={{padding:'8px 10px',textAlign:'left',color:'#374151',fontWeight:600,borderBottom:'1px solid #e5e7eb'}}>Produit</th>
                    <th style={{padding:'8px 10px',textAlign:'right',color:'#374151',fontWeight:600,borderBottom:'1px solid #e5e7eb'}}>P.U. HT</th>
                    <th style={{padding:'8px 10px',textAlign:'right',color:'#374151',fontWeight:600,borderBottom:'1px solid #e5e7eb'}}>TVA%</th>
                    <th style={{padding:'8px 10px',textAlign:'right',color:'#374151',fontWeight:600,borderBottom:'1px solid #e5e7eb'}}>Rem. %</th>
                    <th style={{padding:'8px 10px',textAlign:'right',color:'#374151',fontWeight:600,borderBottom:'1px solid #e5e7eb'}}>Quantité</th>
                    <th style={{padding:'8px 10px',textAlign:'right',color:'#374151',fontWeight:600,borderBottom:'1px solid #e5e7eb'}}>Total TTC</th>
                    <th style={{padding:'8px 10px',borderBottom:'1px solid #e5e7eb'}}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {lignes.length===0?(
                    <tr><td colSpan={6} style={{padding:'30px',textAlign:'center',color:'#9ca3af',fontStyle:'italic'}}>
                      🛒 Aucun produit ajouté pour le moment
                    </td></tr>
                  ):lignes.map((l,i)=>{
                    const c=calcLigne(l);
                    return(
                      <tr key={i} style={{borderBottom:'1px solid #f3f4f6'}}>
                        <td style={{padding:'8px 10px'}}>
                          <div style={{fontWeight:600}}>{l.designation}</div>
                          <div style={{fontSize:10,color:'#9ca3af'}}>{l.article_code}</div>
                          {c.ht>0&&<div style={{fontSize:10,color:'#6b7280'}}>= {c.ht.toLocaleString('fr-FR')} HT</div>}
                        </td>
                        <td style={{padding:'6px 8px',textAlign:'right'}}>
                          <input type="number" value={l.prix_unitaire_ht}
                            onChange={e=>updateLigne(i,'prix_unitaire_ht',e.target.value)}
                            style={{width:90,padding:'4px 6px',border:'1px solid #e5e7eb',borderRadius:5,fontSize:12,textAlign:'right'}}/>
                        </td>
                        <td style={{padding:'6px 8px',textAlign:'right'}}>
                          <select value={l.taux_tva} onChange={e=>updateLigne(i,'taux_tva',e.target.value)}
                            style={{width:55,padding:'4px 5px',border:'1px solid #e5e7eb',borderRadius:5,fontSize:11}}>
                            <option value="0">0%</option>
                            <option value="18">18%</option>
                          </select>
                        </td>
                        <td style={{padding:'6px 8px',textAlign:'right'}}>
                          <input type="number" min="0" max="100" value={l.remise_pct}
                            onChange={e=>updateLigne(i,'remise_pct',e.target.value)}
                            style={{width:45,padding:'4px 6px',border:'1px solid #e5e7eb',borderRadius:5,fontSize:12,textAlign:'right'}}/>
                        </td>
                        <td style={{padding:'6px 8px',textAlign:'right'}}>
                          <input type="number" value={l.quantite_pieces}
                            onChange={e=>updateLigne(i,'quantite_pieces',e.target.value)}
                            style={{width:70,padding:'4px 6px',border:'1px solid #e5e7eb',borderRadius:5,fontSize:12,textAlign:'right'}}/>
                        </td>
                        <td style={{padding:'8px 10px',textAlign:'right',whiteSpace:'nowrap'}}>
                          <div style={{fontWeight:700,color:'#374151'}}>{c.ttc.toLocaleString('fr-FR')} FCFA</div>
                          <div style={{fontSize:10,color:'#9ca3af'}}>= {c.ht.toLocaleString('fr-FR')} HT</div>
                        </td>
                        <td style={{padding:'6px 8px',textAlign:'center'}}>
                          <button onClick={()=>setLignes(prev=>prev.filter((_,j)=>j!==i))}
                            style={{background:'#fee2e2',color:'#dc2626',border:'none',borderRadius:5,padding:'4px 8px',cursor:'pointer',fontSize:11}}>✕</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {lignes.length>0&&(
              <button onClick={()=>setLignes([])} style={{marginTop:8,background:'none',border:'none',color:'#6b7280',cursor:'pointer',fontSize:12,textDecoration:'underline'}}>
                Effacer
              </button>
            )}
          </div>

          {/* Produits — grille 4 colonnes comme Leinad */}
          <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:20}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
              <div style={{fontWeight:700,fontSize:14}}>Produits</div>
              <span style={{fontSize:11,background:'#f0fdf4',color:'#15803d',border:'1px solid #bbf7d0',borderRadius:20,padding:'3px 10px',fontWeight:600}}>● Scanner prêt</span>
            </div>
            <input value={searchArt} onChange={e=>{setSearchArt(e.target.value);setPageProd(1);}}
              placeholder="Rechercher par nom, référence ou scanner code-barres…"
              style={{width:'100%',padding:'8px 12px',border:'1px solid #d1d5db',borderRadius:7,fontSize:13,marginBottom:14}}/>

            {/* Grille 4 colonnes */}
            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10}}>
              {artPage.map(a=>{
                const deja=lignes.find(l=>l.article_id===a.id);
                return(
                  <div key={a.id} style={{
                    border:'1px solid',borderRadius:8,padding:'10px 12px',
                    borderColor:deja?'#22c55e':'#e5e7eb',
                    background:deja?'#f0fdf4':'#fff',
                    cursor:deja?'default':'pointer',
                    transition:'all .15s'
                  }}>
                    <div style={{fontSize:10,color:'#9ca3af',marginBottom:2}}>{a.code}</div>
                    <div style={{fontWeight:600,fontSize:12,color:'#1f2937',marginBottom:3}}>{a.designation}</div>
                    {a.prix_vente_fcfa&&<div style={{fontSize:11,color:'#374151',fontWeight:600}}>{parseFloat(a.prix_vente_fcfa).toLocaleString('fr-FR')} FCFA TTC</div>}
                    <div style={{fontSize:11,color:'#6b7280',marginBottom:6}}>Stock : {a.stock_disponible||0}</div>
                    {deja?(
                      <div style={{fontSize:11,color:'#15803d',fontWeight:700,textAlign:'center'}}>Dans la commande ✓</div>
                    ):(
                      <button onClick={()=>addLigne(a)} style={{
                        width:'100%',background:'#f59e0b',color:'#fff',border:'none',
                        borderRadius:6,padding:'5px',cursor:'pointer',fontSize:12,fontWeight:600
                      }}>Ajouter</button>
                    )}
                  </div>
                );
              })}
            </div>

            {totalPages>1&&(
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:14,fontSize:12,color:'#6b7280'}}>
                <span>Page {pageProd} sur {totalPages}</span>
                <div style={{display:'flex',gap:6}}>
                  {pageProd>1&&<button onClick={()=>setPageProd(p=>p-1)} style={{padding:'4px 10px',border:'1px solid #e5e7eb',borderRadius:6,cursor:'pointer'}}>‹ Précédent</button>}
                  {pageProd<totalPages&&<button onClick={()=>setPageProd(p=>p+1)} style={{padding:'4px 10px',border:'1px solid #e5e7eb',borderRadius:6,cursor:'pointer'}}>Suivant ›</button>}
                </div>
              </div>
            )}
          </div>

          {/* Notes */}
          <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:20}}>
            <label style={{fontSize:12,fontWeight:600,color:'#374151',display:'block',marginBottom:6}}>Notes</label>
            <textarea value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))}
              rows={3} placeholder="Notes internes, instructions de livraison…"
              style={{width:'100%',padding:'9px 12px',border:'1px solid #d1d5db',borderRadius:8,fontSize:13,resize:'none'}}/>
          </div>
        </div>

        {/* ── DROITE : résumé fixe ── */}
        <div style={{width:260,flexShrink:0,display:'flex',flexDirection:'column',gap:0,position:'sticky',top:20}}>
          <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:16}}>
            <div style={{fontWeight:700,fontSize:14,marginBottom:12}}>Résumé</div>
            <div style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderBottom:'1px solid #f3f4f6',fontSize:13}}>
              <span style={{color:'#6b7280'}}>Sous-total HT :</span>
              <span style={{fontWeight:600}}>{subtotalHT.toLocaleString('fr-FR')} FCFA</span>
            </div>
            <div style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderBottom:'1px solid #f3f4f6',fontSize:13}}>
              <span style={{color:'#6b7280'}}>TVA :</span>
              <span style={{fontWeight:600}}>{totalTVA.toLocaleString('fr-FR')} FCFA</span>
            </div>
            <div style={{padding:'8px 0',borderBottom:'1px solid #f3f4f6'}}>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:13,marginBottom:6}}>
                <span style={{color:'#6b7280'}}>Remise globale :</span>
                <span style={{fontWeight:600,color:discAmt>0?'#dc2626':'#374151'}}>{discAmt>0?'-'+discAmt.toLocaleString('fr-FR')+' FCFA':'0 FCFA'}</span>
              </div>
              <div style={{display:'flex',gap:5}}>
                <input type="number" min="0" max="100" value={form.remise_pct}
                  onChange={e=>setForm(p=>({...p,remise_pct:e.target.value,remise_amt:''}))}
                  placeholder="%" style={{flex:1,padding:'5px 7px',border:'1px solid #e5e7eb',borderRadius:6,fontSize:12,textAlign:'right'}}/>
                <input type="number" min="0" value={form.remise_amt}
                  onChange={e=>setForm(p=>({...p,remise_amt:e.target.value,remise_pct:'0'}))}
                  placeholder="FCFA" style={{flex:2,padding:'5px 7px',border:'1px solid #e5e7eb',borderRadius:6,fontSize:12,textAlign:'right'}}/>
              </div>
            </div>
            <div style={{display:'flex',justifyContent:'space-between',padding:'10px 0',fontSize:15,fontWeight:800,color:'#0369a1'}}>
              <span>Total TTC :</span><span>{totalTTC.toLocaleString('fr-FR')} FCFA</span>
            </div>
            <div style={{display:'flex',flexDirection:'column',gap:7,marginTop:4}}>
              <button onClick={()=>sauver('brouillon')} style={{background:'#f3f4f6',color:'#374151',border:'1px solid #e5e7eb',borderRadius:8,padding:'9px',cursor:'pointer',fontWeight:600,fontSize:13}}>
                💾 Enregistrer comme brouillon
              </button>
              <button onClick={()=>sauver('envoye')} style={{background:'#f59e0b',color:'#fff',border:'none',borderRadius:8,padding:'9px',cursor:'pointer',fontWeight:700,fontSize:13}}>
                ✓ Confirmer le devis
              </button>
              <button onClick={reset} style={{background:'#fff',color:'#374151',border:'1px solid #e5e7eb',borderRadius:8,padding:'9px',cursor:'pointer',fontSize:13}}>
                🔄 Réinitialiser
              </button>
              <button onClick={()=>{setVue('liste');reset();}} style={{background:'#fff',color:'#6b7280',border:'1px solid #e5e7eb',borderRadius:8,padding:'9px',cursor:'pointer',fontSize:13}}>
                ✕ Annuler
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// MODULE BONS DE COMMANDE
// ══════════════════════════════════════════════════════════════
// Module Bons de commande : vue V2 par défaut, gestion avancée (classique) pour créer et transformer
function BCModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <BonsCommandeV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <GestionBC />
    </div>
  );
}

function GestionBC() {
  const { user } = useAuth();
  const [bcs, setBcs] = useState([]);
  const [articles, setArticles] = useState([]);
  const [clients, setClients] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    client_id:'', article_id:'', quantite:'', quantite_pieces:'',
    prix_unitaire_fcfa:'', date_livraison_souhaitee:'', adresse_livraison:'',
    reference_client:'', notes:''
  });

  const charger = async () => {
    try {
      const [b,a,c] = await Promise.all([
        axios.get(`${API}/bc`).catch(()=>({data:[]})),
        axios.get(`${API}/articles`).catch(()=>({data:[]})),
        axios.get(`${API}/vente/clients`).catch(()=>({data:[]})),
      ]);
      setBcs(Array.isArray(b.data)?b.data:[]);
      setArticles(Array.isArray(a.data)?a.data:[]);
      setClients(Array.isArray(c.data)?c.data:[]);
    } catch {}
  };

  useEffect(()=>{ charger(); },[]);

  const [bcFichier, setBcFichier] = useState(null);
  const [bcAVenir, setBcAVenir] = useState(false);
  const LIGNE_BC_VIDE = {article_id:'',kg:'',pcs:'',pu:''};
  const [bcLignes, setBcLignes] = useState([LIGNE_BC_VIDE]);
  const majLigneBc = (i, patch) => setBcLignes(ls => ls.map((l, j) => j === i ? {...l, ...patch} : l));
  const [bcTva, setBcTva] = useState('18');
  // Prix unitaires HT ; TVA sur le total ; TTC = HT + TVA
  const totauxBc = () => {
    const ht = bcLignes.reduce((s, l) => {
      const pu = parseFloat(l.pu) || 0; const pcs = parseInt(l.pcs) || 0;
      return s + (pu ? (pcs ? pcs * pu : (parseFloat(l.kg) || 0) * pu) : 0);
    }, 0);
    const tva = ht * (parseFloat(bcTva) || 0) / 100;
    return { ht, tva, ttc: ht + tva };
  };
  const creerBC = async () => {
    if (!form.client_id) { toast.error('Client requis'); return; }
    const lignesValides = bcLignes.filter(l => l.article_id);
    if (!lignesValides.length) { toast.error('Ajoutez au moins un article'); return; }
    if (!bcFichier && !bcAVenir) { toast.error('Joignez le bon de commande du client, ou cochez « À VENIR »'); return; }
    try {
      // Envoi en FormData : le BC du client est joint au bon de commande, avec toutes ses lignes
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v ?? ''));
      fd.append('lignes', JSON.stringify(lignesValides.map(l => ({
        article_id: l.article_id, quantite_kg: l.kg || null, quantite_pieces: l.pcs || null, prix_unitaire_fcfa: l.pu || null,
      }))));
      fd.append('taux_tva', bcTva || '0');
      if (bcFichier) fd.append('fichier_bc', bcFichier);
      fd.append('bc_a_venir', bcAVenir ? 'true' : 'false');
      await axios.post(`${API}/bc`, fd);
      toast.success('BC créé !');
      setShowForm(false);
      setBcFichier(null);
      setBcAVenir(false);
      setBcLignes([LIGNE_BC_VIDE]);
      charger();
    } catch(e) { toast.error(e.response?.data?.error||'Erreur'); }
  };

  const [dfModal, setDfModal] = useState(null); // {bcId, priorite, description, quantite, observation}
  const [bcDetail, setBcDetail] = useState(null);
  const [bcDetailLignes, setBcDetailLignes] = useState([]);
  React.useEffect(()=>{
    if (!bcDetail) return;
    axios.get(`${API}/bc/${bcDetail.id}/lignes`).then(r=>setBcDetailLignes(Array.isArray(r.data)?r.data:[])).catch(()=>setBcDetailLignes([]));
  },[bcDetail]);
  // Une DF par article du BC : on charge les lignes pour saisir la quantité et l'observation de chacune
  const ouvrirDfModal = async (bc) => {
    let lignes = [];
    try { lignes = (await axios.get(`${API}/bc/${bc.id}/lignes`)).data || []; } catch {}
    if (!lignes.length) lignes = [{ id: null, article_code: bc.article_code, article_nom: bc.article_nom, designation: bc.article_nom, quantite_kg: bc.quantite, quantite_pieces: bc.quantite_pieces }];
    setDfModal({
      bcId: bc.id, numeroBc: bc.numero_bc, priorite: 3, description: '',
      lignes: lignes.map(l => ({
        ligne_id: l.id,
        libelle: [l.article_code, l.article_nom || l.designation].filter(Boolean).join(' — ') || 'Article',
        qteBc: [l.quantite_kg ? parseFloat(l.quantite_kg) + ' kg' : '', l.quantite_pieces ? parseInt(l.quantite_pieces) + ' pcs' : ''].filter(Boolean).join(' / ') || '—',
        quantite: '', observation: '',
      })),
    });
  };
  const confirmerDF = async () => {
    if (!dfModal) return;
    try {
      const res = await axios.post(`${API}/bc/${dfModal.bcId}/transformer-df`, {
        priorite: dfModal.priorite,
        description: dfModal.description,
        lignes_df: JSON.stringify(dfModal.lignes.map(x => ({ ligne_id: x.ligne_id, quantite: x.quantite, observation: x.observation }))),
      });
      const nb = (res.data.dfs || [res.data.df]).length;
      toast.success(nb > 1 ? `${nb} DF créées → en attente validation Direction` : 'DF '+res.data.df.numero_df+' créée → en attente validation Direction');
      setDfModal(null);
      charger();
    } catch(e) { toast.error(e.response?.data?.error||'Erreur'); }
  };

  const couleurStatut = s => ({recu:'#0369a1',confirme:'#7c3aed',en_traitement:'#d97706',transforme_df:'#15803d',annule:'#dc2626'}[s]||'#6b7280');
  const bgStatut = s => ({recu:'#e0f2fe',confirme:'#f5f3ff',en_traitement:'#fef3c7',transforme_df:'#dcfce7',annule:'#fee2e2'}[s]||'#f3f4f6');
  const labelStatut = s => ({recu:'Reçu',confirme:'Confirmé',en_traitement:'En traitement',transforme_df:'→ DF créée',annule:'Annulé'}[s]||s);
  const sel = {width:'100%',padding:'8px 10px',borderRadius:8,border:'1px solid #e5e7eb',fontSize:13};

  return (
    <div>
      {/* KPIs */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12,marginBottom:16}}>
        {[
          {label:'BC reçus',value:bcs.length,color:'#0369a1',fond:'#e0f2fe',icon:'📦'},
          {label:'En attente DF',value:bcs.filter(b=>b.statut==='recu').length,color:'#d97706',fond:'#fef3c7',icon:'⏳'},
          {label:'Transformés → DF',value:bcs.filter(b=>b.statut==='transforme_df').length,color:'#15803d',fond:'#dcfce7',icon:'✅'},
        ].map(k=>(
          <AnimatedCard key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
            <span className="naido-pastille" style={{background:k.fond}}>{k.icon}</span>
            <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginTop:10}}>{k.label}</div>
            <div style={{fontSize:28,fontWeight:800,color:k.color,marginTop:4,letterSpacing:'-.03em',fontVariantNumeric:'tabular-nums'}}><AnimatedCounter valeur={k.value}/></div>
          </AnimatedCard>
        ))}
      </div>

      <div style={{display:'flex',justifyContent:'flex-end',marginBottom:12}}>
        <button onClick={()=>setShowForm(!showForm)} style={{background:'#0369a1',color:'#fff',border:'none',borderRadius:8,padding:'9px 18px',cursor:'pointer',fontWeight:700,fontSize:13}}>
          {showForm?'✕ Annuler':'+ Nouveau BC'}
        </button>
      </div>

      {showForm && (
        <div style={{background:'#f0f9ff',borderRadius:14,padding:20,marginBottom:16,border:'1px solid #bae6fd'}}>
          <div style={{fontWeight:700,fontSize:15,color:'#0369a1',marginBottom:14}}>📦 Nouveau Bon de Commande</div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12}}>
            <div><div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Client *</div>
              <select value={form.client_id} onChange={e=>setForm(p=>({...p,client_id:e.target.value}))} style={sel}>
                <option value="">-- Sélectionner --</option>
                {clients.map(c=><option key={c.id} value={c.id}>{c.raison_sociale||c.nom}</option>)}
              </select>
            </div>
            <div><div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Réf. commande client</div>
              <input value={form.reference_client} onChange={e=>setForm(p=>({...p,reference_client:e.target.value}))} style={sel} placeholder="ex: CMD-2026-123"/>
            </div>
            <div><div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Date livraison souhaitée</div>
              <input type="date" value={form.date_livraison_souhaitee} onChange={e=>setForm(p=>({...p,date_livraison_souhaitee:e.target.value}))} style={sel}/>
            </div>
            <div style={{gridColumn:'1/-1'}}><div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Adresse de livraison</div>
              <input value={form.adresse_livraison} onChange={e=>setForm(p=>({...p,adresse_livraison:e.target.value}))} style={sel} placeholder="ex: Zone Industrielle Yopougon, Abidjan"/>
            </div>
          </div>
          <div style={{marginTop:12,background:'#fff',borderRadius:10,padding:12,border:'1px solid #bae6fd'}}>
            <div style={{fontSize:11,fontWeight:700,color:'#0369a1',marginBottom:8}}>Articles du bon de commande</div>
            {bcLignes.map((l,i)=>(
              <div key={i} style={{display:'grid',gridTemplateColumns:'3fr 1fr 1fr 1fr auto',gap:8,marginBottom:8,alignItems:'center'}}>
                <select value={l.article_id} onChange={e=>majLigneBc(i,{article_id:e.target.value})} style={sel}>
                  <option value="">-- Article --</option>
                  {articles.filter(a=>a.type_article==='produit_fini').map(a=><option key={a.id} value={a.id}>{a.code} — {a.designation}</option>)}
                </select>
                <input type="number" value={l.kg} onChange={e=>majLigneBc(i,{kg:e.target.value})} style={sel} placeholder="Qté kg"/>
                <input type="number" value={l.pcs} onChange={e=>majLigneBc(i,{pcs:e.target.value})} style={sel} placeholder="Qté pièces"/>
                <input type="number" value={l.pu} onChange={e=>majLigneBc(i,{pu:e.target.value})} style={sel} placeholder="Prix unitaire HT FCFA"/>
                <button type="button" disabled={bcLignes.length===1} onClick={()=>setBcLignes(ls=>ls.filter((_,j)=>j!==i))}
                  style={{background:'#fee2e2',color:'#dc2626',border:'none',borderRadius:6,padding:'6px 10px',cursor:bcLignes.length===1?'not-allowed':'pointer'}}>✕</button>
              </div>
            ))}
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <button type="button" onClick={()=>setBcLignes(ls=>[...ls,{article_id:'',kg:'',pcs:'',pu:''}])}
                style={{background:'#e0f2fe',color:'#0369a1',border:'none',borderRadius:6,padding:'6px 12px',cursor:'pointer',fontWeight:600,fontSize:12}}>+ Ajouter un article</button>
              <div style={{fontSize:13,color:'#374151',textAlign:'right',lineHeight:1.8}}>
                <div>Total HT : <strong>{totauxBc().ht.toLocaleString('fr-FR')} FCFA</strong></div>
                <div>TVA <input type="number" value={bcTva} onChange={e=>setBcTva(e.target.value)} style={{width:60,padding:'2px 4px',borderRadius:6,border:'1px solid #d1d5db'}}/> % : <strong>{totauxBc().tva.toLocaleString('fr-FR')} FCFA</strong></div>
                <div style={{fontWeight:800,color:'#0369a1'}}>Total TTC : {totauxBc().ttc.toLocaleString('fr-FR')} FCFA</div>
              </div>
            </div>
          </div>
          <div style={{marginTop:12,display:'flex',gap:16,alignItems:'center',flexWrap:'wrap'}}>
            <div><div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Bon de commande du client (pièce jointe) *</div>
              <input type="file" disabled={bcAVenir} onChange={e=>setBcFichier(e.target.files[0]||null)} style={{fontSize:12}}/>
            </div>
            <label style={{fontSize:12,display:'flex',alignItems:'center',gap:6,color:'#374151',fontWeight:600}}>
              <input type="checkbox" checked={bcAVenir} disabled={!!bcFichier} onChange={e=>setBcAVenir(e.target.checked)}/> BC du client « À VENIR »
            </label>
          </div>
          {form.quantite && form.prix_unitaire_fcfa && (
            <div style={{background:'#dbeafe',borderRadius:8,padding:'8px 14px',marginTop:8,fontSize:13,fontWeight:700,color:'#0369a1'}}>
              💰 Montant : {(parseFloat(form.quantite)*parseFloat(form.prix_unitaire_fcfa)).toLocaleString('fr-FR')} FCFA
            </div>
          )}
          <div style={{display:'flex',gap:10,marginTop:14}}>
            <button onClick={creerBC} style={{background:'#0369a1',color:'#fff',border:'none',borderRadius:8,padding:'10px 24px',cursor:'pointer',fontWeight:700}}>✓ Enregistrer le BC</button>
            <button onClick={()=>setShowForm(false)} style={{background:'#f3f4f6',border:'none',borderRadius:8,padding:'10px 20px',cursor:'pointer'}}>Annuler</button>
          </div>
        </div>
      )}

      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'hidden'}}>
        {bcs.length===0 ? (
          <div style={{padding:40,textAlign:'center',color:'#6b7280'}}>
            <div style={{fontSize:32,marginBottom:8}}>📦</div>
            Aucun bon de commande
          </div>
        ) : (
          <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
            <thead><tr style={{background:'#f0f9ff'}}>
              {['N° BC','Lignes','Client','Montant TTC','Livraison','Réf. client','Statut','DF','Actions'].map(h=>(
                <th key={h} style={{padding:'10px 12px',textAlign:'left',fontWeight:600,color:'#0369a1',borderBottom:'2px solid #bae6fd'}}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {bcs.map((b,i)=>(
                <tr key={b.id} style={{borderBottom:'1px solid #f3f4f6',background:i%2===0?'#fff':'#fafafa'}}>
                  <td style={{padding:'9px 12px',fontWeight:700,color:'#0369a1',cursor:'pointer',textDecoration:'underline'}}
                    onClick={()=>setBcDetail(b)}>{b.numero_bc}</td>
                  <td style={{padding:'9px 12px',color:'#6b7280',fontSize:12}}>{b.nb_lignes||'—'} article{b.nb_lignes>1?'s':''}</td>
                  <td style={{padding:'9px 12px',fontSize:12}}>{b.client_nom||'—'}</td>
                  <td style={{padding:'9px 12px',fontWeight:600}}>{b.montant_total_fcfa?parseFloat(b.montant_total_fcfa).toLocaleString('fr-FR')+' FCFA':'—'}</td>
                  <td style={{padding:'9px 12px',fontSize:12}}>{b.date_livraison_souhaitee?new Date(b.date_livraison_souhaitee).toLocaleDateString('fr-FR'):'—'}</td>
                  <td style={{padding:'9px 12px',fontSize:12}}>{b.reference_client||'—'}</td>
                  <td style={{padding:'9px 12px'}}>
                    <span style={{background:bgStatut(b.statut),color:couleurStatut(b.statut),padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>
                      {labelStatut(b.statut)}
                    </span>
                  </td>
                  <td style={{padding:'9px 12px',fontWeight:600,color:'#7c3aed',fontSize:12}}>{b.numero_df||'—'}</td>
                  <td style={{padding:'9px 12px',display:'flex',gap:6}}>
                    <button onClick={()=>ouvrirPdfSecurise(`/api/bc/${b.id}/pdf`)} style={{background:'#e0f2fe',color:'#0369a1',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11}}>🖨 PDF</button>
                    {b.statut==='recu' && (
                      <button onClick={()=>ouvrirDfModal(b)} style={{background:'#f5f3ff',color:'#7c3aed',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11,fontWeight:700}}>→ DF</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Modale détail BC */}
        {bcDetail && (
          <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.45)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center'}}>
            <div style={{background:'#fff',borderRadius:12,padding:28,width:620,maxWidth:'96vw',maxHeight:'85vh',overflowY:'auto',boxShadow:'0 8px 32px rgba(0,0,0,0.18)'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
                <div>
                  <div style={{fontWeight:700,fontSize:16,color:'#1f2937'}}>{bcDetail.numero_bc}</div>
                  <div style={{fontSize:12,color:'#6b7280'}}>Client : {bcDetail.client_nom} {bcDetail.reference_client?'· Réf. '+bcDetail.reference_client:''}</div>
                </div>
                <button onClick={()=>setBcDetail(null)} style={{background:'none',border:'none',fontSize:20,cursor:'pointer',color:'#6b7280'}}>✕</button>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:16,fontSize:13}}>
                <div><span style={{color:'#6b7280'}}>Livraison : </span><strong>{bcDetail.date_livraison_souhaitee?new Date(bcDetail.date_livraison_souhaitee).toLocaleDateString('fr-FR'):'—'}</strong></div>
                <div><span style={{color:'#6b7280'}}>Statut : </span><strong>{labelStatut(bcDetail.statut)}</strong></div>
                <div><span style={{color:'#6b7280'}}>Montant TTC : </span><strong>{bcDetail.montant_total_fcfa?parseFloat(bcDetail.montant_total_fcfa).toLocaleString('fr-FR')+' FCFA':'—'}</strong></div>
                <div><span style={{color:'#6b7280'}}>DF : </span><strong>{bcDetail.numero_df||'—'}</strong></div>
              </div>
              <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
                <thead><tr style={{background:'#f3f4f6'}}>
                  {['Désignation','Qté (pcs)','Qté (kg)','P.U. HT','Montant TTC'].map(h=>(
                    <th key={h} style={{padding:'8px 10px',textAlign:'left',fontWeight:600,fontSize:12}}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {bcDetailLignes.map((l,i)=>(
                    <tr key={i} style={{borderBottom:'1px solid #f3f4f6'}}>
                      <td style={{padding:'8px 10px'}}>{l.designation||'—'}</td>
                      <td style={{padding:'8px 10px'}}>{l.quantite_pieces?parseFloat(l.quantite_pieces).toLocaleString('fr-FR')+' pcs':'—'}</td>
                      <td style={{padding:'8px 10px'}}>{l.quantite_kg&&parseFloat(l.quantite_kg)>0?parseFloat(l.quantite_kg).toFixed(1)+' kg':'—'}</td>
                      <td style={{padding:'8px 10px'}}>{l.prix_unitaire_ht?parseFloat(l.prix_unitaire_ht).toLocaleString('fr-FR')+' FCFA':'—'}</td>
                      <td style={{padding:'8px 10px',fontWeight:700}}>{l.montant_ttc?parseFloat(l.montant_ttc).toLocaleString('fr-FR')+' FCFA':'—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{textAlign:'right',marginTop:12,fontWeight:700,fontSize:14}}>
                Total TTC : {bcDetailLignes.reduce((s,l)=>s+parseFloat(l.montant_ttc||0),0).toLocaleString('fr-FR')} FCFA
              </div>
              <div style={{display:'flex',gap:10,justifyContent:'flex-end',marginTop:16}}>
                <button onClick={()=>ouvrirPdfSecurise(`/api/bc/${bcDetail.id}/pdf`)}
                  style={{padding:'8px 16px',borderRadius:8,border:'none',background:'#0369a1',color:'#fff',cursor:'pointer',fontSize:13}}>🖨 PDF</button>
                <button onClick={()=>setBcDetail(null)}
                  style={{padding:'8px 16px',borderRadius:8,border:'1px solid #e5e7eb',background:'#f9fafb',cursor:'pointer',fontSize:13}}>Fermer</button>
              </div>
            </div>
          </div>
        )}

        {/* Modale BC → DF */}
        {dfModal && (
          <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.45)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center'}}>
            <div style={{background:'#fff',borderRadius:12,padding:28,width:440,maxWidth:'95vw',boxShadow:'0 8px 32px rgba(0,0,0,0.18)'}}>
              <div style={{fontWeight:700,fontSize:16,marginBottom:4,color:'#1f2937'}}>Transformer en Demande de Fabrication</div>
              <div style={{fontSize:13,color:'#6b7280',marginBottom:12}}>BC : <strong>{dfModal.numeroBc}</strong> (le BC ne change pas) · une DF est créée par article</div>
              {dfModal.lignes.map((x,i)=>(
                <div key={i} style={{border:'1px solid #e5e7eb',borderRadius:8,padding:10,marginBottom:10}}>
                  <div style={{fontSize:13,fontWeight:700,color:'#1f2937',marginBottom:2}}>{x.libelle}</div>
                  <div style={{fontSize:12,color:'#6b7280',marginBottom:8}}>Quantité du BC : <strong>{x.qteBc}</strong></div>
                  <input type="number" value={x.quantite} onChange={e=>setDfModal(m=>({...m,lignes:m.lignes.map((y,j)=>j===i?{...y,quantite:e.target.value}:y)}))}
                    placeholder="Quantité à fabriquer (vide = quantité du BC)"
                    style={{width:'100%',padding:'7px 10px',borderRadius:8,border:'1px solid #e5e7eb',fontSize:13,marginBottom:6,boxSizing:'border-box'}}/>
                  <input value={x.observation} onChange={e=>setDfModal(m=>({...m,lignes:m.lignes.map((y,j)=>j===i?{...y,observation:e.target.value}:y)}))}
                    placeholder="Observation (ex. 50 000 en stock, DF pour le solde)"
                    style={{width:'100%',padding:'7px 10px',borderRadius:8,border:'1px solid #e5e7eb',fontSize:13,boxSizing:'border-box'}}/>
                </div>
              ))}
              <div style={{marginBottom:14}}>
                <label style={{fontSize:12,fontWeight:600,color:'#374151',display:'block',marginBottom:5}}>Priorité</label>
                <select value={dfModal.priorite} onChange={e=>setDfModal({...dfModal,priorite:parseInt(e.target.value)})}
                  style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1px solid #e5e7eb',fontSize:13}}>
                  <option value={1}>⭐ Basse</option>
                  <option value={2}>⭐⭐ Normale</option>
                  <option value={3}>⭐⭐⭐ Haute</option>
                  <option value={4}>⭐⭐⭐⭐ Urgente</option>
                  <option value={5}>⭐⭐⭐⭐⭐ Critique</option>
                </select>
              </div>
              <div style={{marginBottom:20}}>
                <label style={{fontSize:12,fontWeight:600,color:'#374151',display:'block',marginBottom:5}}>Description / Spécifications</label>
                <textarea value={dfModal.description} onChange={e=>setDfModal({...dfModal,description:e.target.value})}
                  placeholder="Spécifications techniques, couleur, dimensions, instructions particulières..."
                  style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1px solid #e5e7eb',fontSize:13,minHeight:90,resize:'vertical'}}/>
              </div>
              <div style={{display:'flex',gap:10,justifyContent:'flex-end'}}>
                <button onClick={()=>setDfModal(null)}
                  style={{padding:'8px 18px',borderRadius:8,border:'1px solid #e5e7eb',background:'#f9fafb',cursor:'pointer',fontSize:13}}>Annuler</button>
                <button onClick={confirmerDF}
                  style={{padding:'8px 18px',borderRadius:8,border:'none',background:'#7c3aed',color:'#fff',cursor:'pointer',fontSize:13,fontWeight:700}}>Créer la DF →</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MenuActionsDF({ df, isDir, user, onValider, onRefuser, onAnnuler, onModifier }) {
  const [show, setShow] = React.useState(false);
  const [mode, setMode] = React.useState("voir");
  const [nouvQte, setNouvQte] = React.useState("");
  const [nouvDesc, setNouvDesc] = React.useState("");
  const [nouvPriorite, setNouvPriorite] = React.useState(3);
  const [nouvDate, setNouvDate] = React.useState("");
  const [motif, setMotif] = React.useState("");

  const ouvrir = (m) => {
    setMode(m);
    setNouvQte(String(df.quantite_demandee||""));
    setNouvDesc(df.description||"");
    setNouvDate(df.date_livraison_souhaitee ? df.date_livraison_souhaitee.slice(0,10) : "");
    setNouvDate(df.date_livraison_souhaitee ? df.date_livraison_souhaitee.slice(0,10) : "");
    setMotif("");
    setShow(true);
  };

  const stars = (n) => "⭐".repeat(n||1);
  const fmtDate = (d) => d ? new Date(d).toLocaleDateString("fr-FR") : "—";

  return (
    <div style={{position:"relative",display:"inline-block"}}>
      <button onClick={()=>ouvrir("voir")} style={{background:"#f3f4f6",border:"1px solid #e5e7eb",borderRadius:6,padding:"5px 12px",cursor:"pointer",fontSize:12,fontWeight:600}}>Actions ▾</button>
      {show && (
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:10000,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={()=>setShow(false)}>
          <div style={{background:"#fff",borderRadius:14,padding:24,width:520,maxWidth:"94vw",maxHeight:"88vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
              <div style={{fontWeight:800,fontSize:16,color:"#7c3aed"}}>{df.numero_df}</div>
              <button onClick={()=>setShow(false)} style={{background:"none",border:"none",fontSize:20,cursor:"pointer"}}>✕</button>
            </div>

            {/* Tabs */}
            <div style={{display:"flex",gap:6,marginBottom:16,borderBottom:"1px solid #e5e7eb",paddingBottom:8}}>
              {["voir","modifier"].map(m=>(
                <button key={m} onClick={()=>setMode(m)} style={{padding:"6px 14px",borderRadius:6,border:"none",background:mode===m?"#7c3aed":"#f3f4f6",color:mode===m?"#fff":"#374151",cursor:"pointer",fontSize:12,fontWeight:600}}>
                  {m==="voir"?"👁 Détails":"✏ Modifier"}
                </button>
              ))}
            </div>

            {mode==="voir" && (
              <div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,fontSize:13,marginBottom:12}}>
                  {[["Article",df.article_nom+" ("+df.article_code+")"],["Client",df.client_nom||"—"],["Quantité",(df.quantite_pieces&&df.quantite_pieces>0?parseFloat(df.quantite_pieces).toLocaleString('fr-FR')+' pcs — ':'')+(df.quantite_demandee||0)+' kg'],["Priorité",stars(df.priorite)],["Livraison souhaitée",fmtDate(df.date_livraison_souhaitee)],["Statut",df.statut],["BC origine",df.numero_bc||"—"],["OF généré",df.numero_of||"—"],["Demandeur",df.demandeur_nom||"—"],["Validé par",df.valideur_nom||"—"]].map(([l,v])=>(
                    <div key={l} style={{background:"#f9fafb",borderRadius:8,padding:"8px 12px"}}>
                      <div style={{fontSize:10,color:"#6b7280",fontWeight:600}}>{l}</div>
                      <div style={{fontWeight:600,marginTop:2}}>{v}</div>
                    </div>
                  ))}
                </div>
                {df.description && <div style={{background:"#faf5ff",borderRadius:8,padding:12,fontSize:13,marginBottom:12}}><strong>Description :</strong> {df.description}</div>}
                <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                  <button onClick={()=>ouvrirPdfSecurise("/api/df/"+df.id+"/pdf?t="+Date.now())} style={{background:"#7c3aed",color:"#fff",border:"none",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontSize:13}}>🖨 PDF</button>
                  {df.statut==="en_attente" && isDir && <button onClick={()=>{onValider();setShow(false);}} style={{background:"#dcfce7",color:"#15803d",border:"none",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontSize:13,fontWeight:700}}>✓ Valider → OF</button>}
                  {df.statut==="en_attente" && isDir && <button onClick={async ()=>{const m=(await saisir("Motif refus :"));if(m){onRefuser(m);setShow(false);}}} style={{background:"#fee2e2",color:"#dc2626",border:"none",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontSize:13}}>✗ Refuser</button>}
                  <button onClick={()=>{onAnnuler();setShow(false);}} style={{background:"#fee2e2",color:"#dc2626",border:"none",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontSize:13}}>🗑 Annuler</button>
                </div>
              </div>
            )}

            {mode==="modifier" && (
              <div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
                  <div>
                    <div style={{fontSize:11,fontWeight:600,color:"#6b7280",marginBottom:4}}>Quantité (kg)</div>
                    <input type="number" value={nouvQte} onChange={e=>setNouvQte(e.target.value)} style={{width:"100%",padding:"8px",borderRadius:6,border:"1px solid #e5e7eb",fontSize:14}}/>
                  </div>
                  <div>
                    <div style={{fontSize:11,fontWeight:600,color:"#6b7280",marginBottom:4}}>Date livraison</div>
                    <input type="date" value={nouvDate} onChange={e=>setNouvDate(e.target.value)} style={{width:"100%",padding:"8px",borderRadius:6,border:"1px solid #e5e7eb",fontSize:13}}/>
                  </div>
                </div>
                <div style={{marginBottom:10}}>
                  <div style={{fontSize:11,fontWeight:600,color:"#6b7280",marginBottom:4}}>Priorité</div>
                  <select value={nouvPriorite} onChange={e=>setNouvPriorite(parseInt(e.target.value))} style={{width:"100%",padding:"8px",borderRadius:6,border:"1px solid #e5e7eb",fontSize:13}}>
                    <option value={1}>⭐ Basse</option>
                    <option value={2}>⭐⭐ Normale</option>
                    <option value={3}>⭐⭐⭐ Haute</option>
                    <option value={4}>⭐⭐⭐⭐ Urgente</option>
                    <option value={5}>⭐⭐⭐⭐⭐ Critique</option>
                  </select>
                </div>
                <div style={{marginBottom:10}}>
                  <div style={{fontSize:11,fontWeight:600,color:"#6b7280",marginBottom:4}}>Description / Spécifications</div>
                  <textarea value={nouvDesc} onChange={e=>setNouvDesc(e.target.value)} rows={3} style={{width:"100%",padding:"8px",borderRadius:6,border:"1px solid #e5e7eb",fontSize:13,resize:"vertical"}}/>
                </div>
                <div style={{marginBottom:14}}>
                  <div style={{fontSize:11,fontWeight:600,color:"#dc2626",marginBottom:4}}>Motif de modification *</div>
                  <input value={motif} onChange={e=>setMotif(e.target.value)} placeholder="Raison..." style={{width:"100%",padding:"8px",borderRadius:6,border:"1px solid #fca5a5",fontSize:13}}/>
                </div>
                <div style={{display:"flex",gap:8}}>
                  <button onClick={()=>{if(!motif.trim()){alert("Motif requis");return;}onModifier({quantite_demandee:parseFloat(nouvQte),description:nouvDesc,priorite:nouvPriorite,date_livraison_souhaitee:nouvDate||null,motif});setShow(false);}} style={{flex:1,background:"#7c3aed",color:"#fff",border:"none",borderRadius:8,padding:"10px",cursor:"pointer",fontWeight:700}}>✓ Confirmer</button>
                  <button onClick={()=>setMode("voir")} style={{background:"#f3f4f6",border:"none",borderRadius:8,padding:"10px 16px",cursor:"pointer"}}>Annuler</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Module Demandes de fabrication : vue V2 par défaut, gestion avancée (classique) pour valider ou refuser
function DFModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <DemandesFabricationV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <DemandesFabrication />
    </div>
  );
}

function DemandesFabrication() {
  const { user } = useAuth();
  const [dfs, setDfs] = useState([]);
  const [articles, setArticles] = useState([]);
  const [clients, setClients] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [detail, setDetail] = useState(null);
  const [showValider, setShowValider] = useState(null);
  const [dfSelectionne, setDfSelectionne] = React.useState(null);
  const [dfMode, setDfMode] = React.useState('voir');
  const [dfQte, setDfQte] = React.useState('');
  const [dfDesc, setDfDesc] = React.useState('');
  const [dfPriorite, setDfPriorite] = React.useState(3);
  const [dfDate, setDfDate] = React.useState('');
  const [dfMotif, setDfMotif] = React.useState('');
  const [dfLignes, setDfLignes] = React.useState([]);
  const ouvrirDF = (df) => {
    setDfSelectionne(df);
    setDfMode('voir');
    setDfQte(String(df.quantite_demandee||''));
    setDfDesc(df.description||'');
    setDfPriorite(df.priorite||3);
    setDfDate(df.date_livraison_souhaitee ? df.date_livraison_souhaitee.slice(0,10) : '');
    setDfMotif('');
    setDfLignes([]);
    if (df.bc_id) {
      axios.get(API+'/bc/'+df.bc_id+'/lignes').then(r=>setDfLignes(Array.isArray(r.data)?r.data:[])).catch(()=>setDfLignes([]));
    }
  };
  const [filtreStatut, setFiltreStatut] = useState('');
  const [form, setForm] = useState({
    article_id:'', client_id:'', quantite_demandee:'', quantite_pieces:'',
    description:'', specifications:'', date_livraison_souhaitee:'',
    priorite:'3', notes:''
  });
  const [valForm, setValForm] = useState({ machine_id:'', atelier_id:'AT3', date_debut_prevue:'' });
  const [machines, setMachines] = useState([]);

  const charger = async () => {
    try {
      const [d,a,c] = await Promise.all([
        axios.get(`${API}/df${filtreStatut?'?statut='+filtreStatut:''}`).catch(()=>({data:[]})),
        axios.get(`${API}/articles`).catch(()=>({data:[]})),
        axios.get(`${API}/vente/clients`).catch(()=>({data:[]})),
      ]);
      setDfs(Array.isArray(d.data)?d.data:[]);
      setArticles(Array.isArray(a.data)?a.data:[]);
      setClients(Array.isArray(c.data)?c.data:[]);
    } catch {}
  };

  useEffect(() => { charger(); }, [filtreStatut]);

  const chargerMachines = async (atelier) => {
    try {
      const {data} = await axios.get(`${API}/machines?atelier_id=${atelier}`);
      setMachines(data||[]);
    } catch {}
  };

  const creerDF = async () => {
    if (!form.article_id || !form.quantite_demandee) {
      toast.error('Article et quantité requis'); return;
    }
    try {
      await axios.post(`${API}/df`, {
        ...form,
        quantite_demandee: parseFloat(form.quantite_demandee),
        priorite: parseInt(form.priorite||3)
      });
      toast.success('Demande créée !');
      setShowForm(false);
      setForm({article_id:'',client_id:'',quantite_demandee:'',description:'',specifications:'',date_livraison_souhaitee:'',priorite:'3',notes:''});
      charger();
    } catch(e) { toast.error(e.response?.data?.error||'Erreur'); }
  };

  const valider = async () => {
    try {
      const res = await axios.put(`${API}/df/${showValider.id}/valider`, valForm);
      toast.success(res.data.ofs && res.data.ofs.length > 1
        ? 'DF validée — ' + res.data.ofs.length + ' OF créés (un par article) : ' + res.data.ofs.map(x => x.numero_of).join(', ')
        : 'DF validée — OF ' + res.data.of.numero_of + ' créé !');
      setShowValider(null);
      setDetail(null);
      charger();
    } catch(e) { toast.error(e.response?.data?.error||'Erreur validation'); }
  };

  const modifierDF = async (id, data) => {
    try {
      await axios.put(`${API}/df/${id}`, data);
      toast.success('DF modifiée');
      charger();
    } catch { toast.error('Erreur modification'); }
  };

  const annulerDF = async (id) => {
    const motif = (await saisir('Motif de la demande d\'annulation (obligatoire) :'));
    if (!motif) return;
    try {
      await axios.put(`${API}/df/${id}/demander-annulation`, { motif });
      toast.success('Demande d\'annulation envoyée à la Direction');
      charger();
    } catch(e) { toast.error(e.response?.data?.error||'Erreur'); }
  };

  const refuser = async (id, motif) => {
    try {
      await axios.put(`${API}/df/${id}/refuser`, { motif_refus: motif });
      toast.success('DF refusée');
      setDetail(null);
      charger();
    } catch { toast.error('Erreur'); }
  };

  const couleurStatut = s => ({
    en_attente:'#d97706', validee:'#15803d', refusee:'#dc2626', annulee:'#6b7280', annulation_demandee:'#dc2626'
  }[s]||'#6b7280');
  const bgStatut = s => ({
    en_attente:'#fef3c7', validee:'#dcfce7', refusee:'#fee2e2', annulee:'#f3f4f6', annulation_demandee:'#fee2e2'
  }[s]||'#f3f4f6');
  const labelStatut = s => ({
    en_attente:'En attente', validee:'Validée → OF', refusee:'Refusée', annulee:'Annulée', annulation_demandee:'⚠ Annulation en attente'
  }[s]||s);

  const isDir = user?.role==='super_admin'||user?.role==='directeur'||user?.role==='chef_atelier';
  const sel = {width:'100%',padding:'8px 10px',borderRadius:8,border:'1px solid #e5e7eb',fontSize:13};

  return (
    <div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
        <div style={{display:'flex',gap:8}}>
          {['','en_attente','validee','refusee','annulee','annulation_demandee'].map(s=>(
            <button key={s} onClick={()=>setFiltreStatut(s)}
              style={{padding:'6px 14px',borderRadius:8,border:'none',cursor:'pointer',fontSize:12,fontWeight:600,
                background:filtreStatut===s?'#7c3aed':'#f3f4f6',color:filtreStatut===s?'#fff':'#374151'}}>
              {s===''?'Toutes':s==='en_attente'?'En attente':s==='validee'?'Validée → OF':s==='refusee'?'Refusée':s==='annulee'?'Annulée':s==='annulation_demandee'?'⚠ Annulation':s}
            </button>
          ))}
        </div>
        <button onClick={()=>setShowForm(!showForm)}
          style={{background:'#7c3aed',color:'#fff',border:'none',borderRadius:8,padding:'9px 18px',cursor:'pointer',fontWeight:700,fontSize:13}}>
          {showForm?'✕ Annuler':'+ Nouvelle demande'}
        </button>
      </div>

      {/* Formulaire création DF */}
      {showForm && (
        <div style={{background:'#faf5ff',borderRadius:14,padding:20,marginBottom:20,border:'1px solid #e9d5ff'}}>
          <div style={{fontWeight:700,fontSize:15,color:'#7c3aed',marginBottom:16}}>📝 Nouvelle Demande de Fabrication</div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12}}>
            <div style={{marginBottom:12}}>
              <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Article à fabriquer *</div>
              <select value={form.article_id} onChange={e=>{
                const artId = e.target.value;
                const art = articles.find(a=>a.id===artId);
                const poids_unit = parseFloat(art?.poids_piece_kg||art?.poids_theorique_kg||0);
                const pieces = parseFloat(form.quantite_pieces||0);
                setForm(prev=>({...prev,
                  article_id:artId,
                  quantite_demandee: poids_unit>0 && pieces>0 ? (pieces*poids_unit).toFixed(3) : prev.quantite_demandee
                }));
              }} style={sel}>
                <option value="">-- Sélectionner --</option>
                {articles.filter(a=>a.type_article==='produit_fini').map(a=>(
                  <option key={a.id} value={a.id}>{a.code} — {a.designation}</option>
                ))}
              </select>
            </div>
            <div style={{marginBottom:12}}>
              <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Client</div>
              <select value={form.client_id} onChange={e=>setForm({...form,client_id:e.target.value})} style={sel}>
                <option value="">-- Sans client --</option>
                {clients.map(c=><option key={c.id} value={c.id}>{c.raison_sociale||c.nom}</option>)}
              </select>
            </div>
            <div style={{marginBottom:12}}>
              <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Quantité (pièces)</div>
              <input type="number" min="0" value={form.quantite_pieces||''}
                onChange={e=>{
                  const pieces = parseFloat(e.target.value||0);
                  const art = articles.find(a=>a.id===form.article_id);
                  const poids_unit = parseFloat(art?.poids_piece_kg||art?.poids_theorique_kg||0);
                  setForm(prev=>({
                    ...prev,
                    quantite_pieces:e.target.value,
                    quantite_demandee: poids_unit>0 && pieces>0 ? (pieces*poids_unit).toFixed(3) : prev.quantite_demandee
                  }));
                }}
                style={sel} placeholder="ex: 10000 sacs"/>
            </div>
            <div style={{marginBottom:12}}>
              <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Quantité demandée (kg) *</div>
              <input type="number" min="0" value={form.quantite_demandee}
                onChange={e=>{
                  const kg = parseFloat(e.target.value||0);
                  const art = articles.find(a=>a.id===form.article_id);
                  const poids_unit = parseFloat(art?.poids_piece_kg||art?.poids_theorique_kg||0);
                  setForm(prev=>({
                    ...prev,
                    quantite_demandee:e.target.value,
                    quantite_pieces: poids_unit>0 && kg>0 ? String(Math.round(kg/poids_unit)) : prev.quantite_pieces
                  }));
                }}
                style={sel} placeholder="ex: 500 kg"/>
              {form.quantite_pieces && form.quantite_demandee && (
                <div style={{fontSize:11,color:'#15803d',marginTop:3}}>
                  ≈ {parseFloat(form.quantite_pieces).toLocaleString('fr-FR')} pcs × {form.quantite_demandee&&form.quantite_pieces?(parseFloat(form.quantite_demandee)/parseFloat(form.quantite_pieces)).toFixed(4):0} kg/pce
                </div>
              )}
            </div>
            <div style={{marginBottom:12}}>
              <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Date livraison souhaitée</div>
              <input type="date" value={form.date_livraison_souhaitee}
                onChange={e=>setForm(prev=>({...prev,date_livraison_souhaitee:e.target.value}))} style={sel}/>
            </div>
            <div style={{marginBottom:12}}>
              <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Priorité</div>
              <select value={form.priorite} onChange={e=>setForm({...form,priorite:e.target.value})} style={sel}>
                {[1,2,3,4,5].map(p=><option key={p} value={p}>{p} — {['Très basse','Basse','Normale','Haute','Urgente'][p-1]}</option>)}
              </select>
            </div>
            <div style={{marginBottom:12}}>
              <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Description / Spécifications</div>
              <input value={form.description}
                onChange={e=>setForm(prev=>({...prev,description:e.target.value}))}
                style={sel} placeholder="Sac 38x63x8/100 naturel, impression 2 couleurs..."/>
            </div>
          </div>
          <div style={{display:'flex',gap:10,marginTop:8}}>
            <button onClick={creerDF} style={{background:'#7c3aed',color:'#fff',border:'none',borderRadius:8,padding:'10px 24px',cursor:'pointer',fontWeight:700}}>
              ✓ Envoyer la demande
            </button>
            <button onClick={()=>setShowForm(false)} style={{background:'#f3f4f6',border:'none',borderRadius:8,padding:'10px 24px',cursor:'pointer'}}>
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* Modal validation (Direction) */}
      {showValider && isDir && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:999,display:'flex',alignItems:'center',justifyContent:'center'}}>
          <div style={{background:'#fff',borderRadius:16,padding:28,width:480,maxWidth:'90vw'}}>
            <div style={{fontWeight:800,fontSize:16,marginBottom:16,color:'#15803d'}}>✓ Valider la demande</div>
            <div style={{fontSize:13,color:'#374151',marginBottom:16,background:'#f0fdf4',padding:12,borderRadius:8}}>
              <strong>{showValider.article_nom}</strong> — {showValider.quantite_pieces>0?`${parseFloat(showValider.quantite_pieces).toLocaleString('fr-FR')} pcs — `:''}{showValider.quantite_demandee} kg<br/>
              Client : {showValider.client_nom||'—'}
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:16}}>
              <div>
                <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Atelier de production</div>
                <select value={valForm.atelier_id}
                  onChange={e=>{setValForm({...valForm,atelier_id:e.target.value,machine_id:''});chargerMachines(e.target.value);}}
                  style={sel}>
                  <option value="AT3">Atelier 3 — Production</option>
                </select>
              </div>

              <div>
                <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Date début prévue</div>
                <input type="date" value={valForm.date_debut_prevue}
                  onChange={e=>setValForm({...valForm,date_debut_prevue:e.target.value})} style={sel}/>
              </div>
            </div>
            <div style={{display:'flex',gap:10}}>
              <button onClick={valider} style={{background:'#15803d',color:'#fff',border:'none',borderRadius:8,padding:'10px 20px',cursor:'pointer',fontWeight:700,flex:1}}>
                ✓ Valider — Créer l'OF
              </button>
              <button onClick={()=>setShowValider(null)} style={{background:'#f3f4f6',border:'none',borderRadius:8,padding:'10px 16px',cursor:'pointer'}}>
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Synthèse par statut (compteurs calculés sur la liste chargée) */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:12,marginBottom:16}}>
        {[
          {label:'Total',value:dfs.length,icone:'📋',fond:'#f5f3ff',couleur:'#7c3aed'},
          {label:'En attente',value:dfs.filter(d=>d.statut==='en_attente').length,icone:'⏳',fond:'#fef3c7',couleur:'#d97706'},
          {label:'Validées → OF',value:dfs.filter(d=>d.statut==='validee').length,icone:'✅',fond:'#dcfce7',couleur:'#15803d'},
          {label:'Refusées',value:dfs.filter(d=>d.statut==='refusee').length,icone:'✕',fond:'#fee2e2',couleur:'#dc2626'},
        ].map(k=>(
          <AnimatedCard key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
            <span className="naido-pastille" style={{background:k.fond}}>{k.icone}</span>
            <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginTop:10}}>{k.label}</div>
            <div style={{fontSize:28,fontWeight:800,color:k.couleur,marginTop:4,letterSpacing:'-.03em',fontVariantNumeric:'tabular-nums'}}><AnimatedCounter valeur={k.value}/></div>
          </AnimatedCard>
        ))}
      </div>

      {/* Liste DF */}
      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'hidden'}}>
        {dfs.length===0 ? (
          <div style={{padding:40,textAlign:'center',color:'#6b7280'}}>
            <div style={{fontSize:32,marginBottom:8}}>📝</div>
            Aucune demande — créez la première
          </div>
        ) : (
          <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
            <thead><tr style={{background:'#faf5ff'}}>
              {['N° DF','Client','Quantité','Livraison souhaitée','Priorité','Statut','OF créé','🖨','Actions'].map(h=>(
                <th key={h} style={{padding:'10px 12px',textAlign:'left',fontWeight:600,color:'#7c3aed',borderBottom:'2px solid #e9d5ff',whiteSpace:'nowrap'}}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {dfs.map((df,i)=>(
                <tr key={df.id} style={{borderBottom:'1px solid #f3f4f6',background:i%2===0?'#fff':'#fafafa'}}>
                  <td style={{padding:'9px 12px',fontWeight:700,color:'#7c3aed',cursor:'pointer',textDecoration:'underline'}} onClick={()=>ouvrirDF(df)}>{df.numero_df}</td>
                  
                  <td style={{padding:'9px 12px',fontSize:12}}>{df.client_nom||'—'}</td>
                  <td style={{padding:'9px 12px',fontWeight:600}}>
                    {df.quantite_pieces>0&&<div style={{fontSize:11,color:'#7c3aed'}}>{parseFloat(df.quantite_pieces).toLocaleString('fr-FR')} pcs</div>}
                    <div>{parseFloat(df.quantite_totale_kg||df.quantite_demandee||0).toFixed(1)} kg</div>
                  </td>
                  <td style={{padding:'9px 12px',fontSize:12}}>{df.date_livraison_souhaitee?new Date(df.date_livraison_souhaitee).toLocaleDateString('fr-FR'):'—'}</td>
                  <td style={{padding:'9px 12px',textAlign:'center'}}>{'⭐'.repeat(df.priorite||1)}</td>
                  <td style={{padding:'9px 12px'}}>
                    <span style={{background:bgStatut(df.statut),color:couleurStatut(df.statut),padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>
                      {labelStatut(df.statut)}
                    </span>
                  </td>
                  <td style={{padding:'9px 12px',fontSize:12,color:'#0369a1',fontWeight:600}}>{df.numero_of||'—'}</td>
                  <td style={{padding:'9px 12px',textAlign:'center'}}>
                    <button onClick={()=>ouvrirPdfSecurise(`/api/df/${df.id}/pdf?t=${Date.now()}`)}
                      title="Imprimer PDF"
                      style={{background:'#f5f3ff',color:'#7c3aed',border:'none',borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:12}}>
                      🖨 PDF
                    </button>
                  </td>
                  <td style={{padding:'9px 12px'}}>
                    <div style={{display:'flex',gap:5}}>
                      {df.statut==='en_attente' && isDir && (
                        <button onClick={()=>{setShowValider(df);chargerMachines('AT3');}} style={{background:'#dcfce7',color:'#15803d',border:'none',borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11,fontWeight:700}}>✓ Valider</button>
                      )}
                      {df.statut==='en_attente' && isDir && (
                        <button onClick={async ()=>{const m=(await saisir('Motif refus :'));if(m) refuser(df.id,m);}} style={{background:'#fee2e2',color:'#dc2626',border:'none',borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11}}>✗ Refuser</button>
                      )}
                      {df.statut!=='en_attente' && <span style={{fontSize:11,color:'#9ca3af'}}>—</span>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {/* Modale DF */}
        {dfSelectionne && (
          <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:10000,display:'flex',alignItems:'center',justifyContent:'center'}} onClick={()=>setDfSelectionne(null)}>
            <div style={{background:'#fff',borderRadius:14,padding:24,width:540,maxWidth:'95vw',maxHeight:'88vh',overflowY:'auto'}} onClick={e=>e.stopPropagation()}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                <div style={{fontWeight:800,fontSize:16,color:'#7c3aed'}}>{dfSelectionne.numero_df}</div>
                <button onClick={()=>setDfSelectionne(null)} style={{background:'none',border:'none',fontSize:20,cursor:'pointer'}}>✕</button>
              </div>
              <div style={{display:'flex',gap:6,marginBottom:14,borderBottom:'1px solid #e5e7eb',paddingBottom:8}}>
                {['voir','modifier'].map(m=>(
                  <button key={m} onClick={()=>setDfMode(m)} style={{padding:'6px 14px',borderRadius:6,border:'none',background:dfMode===m?'#7c3aed':'#f3f4f6',color:dfMode===m?'#fff':'#374151',cursor:'pointer',fontSize:12,fontWeight:600}}>
                    {m==='voir'?'👁 Détails':'✏ Modifier'}
                  </button>
                ))}
              </div>
              {dfMode==='voir' && (
                <div>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,fontSize:13,marginBottom:12}}>
                    {[['Client',dfSelectionne.client_nom||'—'],['Quantité',(dfSelectionne.quantite_pieces>0?parseFloat(dfSelectionne.quantite_pieces).toLocaleString('fr-FR')+' pcs — ':'')+parseFloat(dfSelectionne.quantite_totale_kg||dfSelectionne.quantite_demandee||0).toFixed(1)+' kg'],['Priorité','⭐'.repeat(dfSelectionne.priorite||1)],['Livraison',dfSelectionne.date_livraison_souhaitee?new Date(dfSelectionne.date_livraison_souhaitee).toLocaleDateString('fr-FR'):'—'],['Statut',({'en_attente':'En attente','validee':'Validée → OF','refusee':'Refusée','annulee':'Annulée'}[dfSelectionne.statut]||dfSelectionne.statut)],['BC origine',dfSelectionne.numero_bc||'—'],['OF généré',dfSelectionne.numero_of||'—'],['Demandeur',dfSelectionne.demandeur_nom||'—'],['Validé par',dfSelectionne.valideur_nom||'—']].map(([l,v])=>(
                      <div key={l} style={{background:'#f9fafb',borderRadius:8,padding:'8px 12px'}}>
                        <div style={{fontSize:10,color:'#6b7280',fontWeight:600}}>{l}</div>
                        <div style={{fontWeight:600,marginTop:2}}>{v}</div>
                      </div>
                    ))}
                  </div>
                  {dfLignes.length > 0 && (
                    <div style={{marginBottom:12}}>
                      <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:6}}>ARTICLES DU BON DE COMMANDE</div>
                      <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                        <thead><tr style={{background:'#f3f4f6'}}>
                          {['Désignation','Qté (pcs)','Qté (kg)','P.U. HT','Montant TTC'].map(h=>(
                            <th key={h} style={{padding:'6px 8px',textAlign:'left',fontWeight:600}}>{h}</th>
                          ))}
                        </tr></thead>
                        <tbody>
                          {dfLignes.map((l,i)=>(
                            <tr key={i} style={{borderBottom:'1px solid #f3f4f6'}}>
                              <td style={{padding:'6px 8px'}}>{l.designation||'—'}</td>
                              <td style={{padding:'6px 8px'}}>{l.quantite_pieces?parseFloat(l.quantite_pieces).toLocaleString('fr-FR')+' pcs':'—'}</td>
                              <td style={{padding:'6px 8px'}}>{l.quantite_kg&&parseFloat(l.quantite_kg)>0?parseFloat(l.quantite_kg).toFixed(1)+' kg':'—'}</td>
                              <td style={{padding:'6px 8px'}}>{l.prix_unitaire_ht?parseFloat(l.prix_unitaire_ht).toLocaleString('fr-FR')+' FCFA':'—'}</td>
                              <td style={{padding:'6px 8px',fontWeight:600}}>{l.montant_ttc?parseFloat(l.montant_ttc).toLocaleString('fr-FR')+' FCFA':'—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {dfSelectionne.description && <div style={{background:'#faf5ff',borderRadius:8,padding:12,fontSize:13,marginBottom:12}}><strong>Description :</strong> {dfSelectionne.description}</div>}
                  <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
                    <button onClick={()=>ouvrirPdfSecurise('/api/df/'+dfSelectionne.id+'/pdf?t='+Date.now())} style={{background:'#7c3aed',color:'#fff',border:'none',borderRadius:8,padding:'8px 14px',cursor:'pointer',fontSize:13}}>🖨 PDF</button>
                    {dfSelectionne.statut==='en_attente' && isDir && <button onClick={()=>{setShowValider(dfSelectionne);chargerMachines('AT3');setDfSelectionne(null);}} style={{background:'#dcfce7',color:'#15803d',border:'none',borderRadius:8,padding:'8px 14px',cursor:'pointer',fontSize:13,fontWeight:700}}>✓ Valider</button>}
                    {dfSelectionne.statut==='en_attente' && isDir && <button onClick={async ()=>{const m=(await saisir('Motif refus :'));if(m){refuser(dfSelectionne.id,m);setDfSelectionne(null);}}} style={{background:'#fee2e2',color:'#dc2626',border:'none',borderRadius:8,padding:'8px 14px',cursor:'pointer',fontSize:13}}>✗ Refuser</button>}
                    <button onClick={()=>{annulerDF(dfSelectionne.id);setDfSelectionne(null);}} style={{background:'#fee2e2',color:'#dc2626',border:'none',borderRadius:8,padding:'8px 14px',cursor:'pointer',fontSize:13}}>🗑 Annuler</button>
                  </div>
                </div>
              )}
              {dfMode==='modifier' && (
                <div>
                  <div style={{marginBottom:10}}>
                    <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Date de livraison souhaitée</div>
                    <input type="date" value={dfDate} onChange={e=>setDfDate(e.target.value)} style={{width:'100%',padding:'8px',borderRadius:6,border:'1px solid #e5e7eb',fontSize:13}}/>
                  </div>
                  <div style={{marginBottom:10}}>
                    <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Priorité</div>
                    <select value={dfPriorite} onChange={e=>setDfPriorite(parseInt(e.target.value))} style={{width:'100%',padding:'8px',borderRadius:6,border:'1px solid #e5e7eb',fontSize:13}}>
                      <option value={1}>⭐ Basse</option>
                      <option value={2}>⭐⭐ Normale</option>
                      <option value={3}>⭐⭐⭐ Haute</option>
                      <option value={4}>⭐⭐⭐⭐ Urgente</option>
                      <option value={5}>⭐⭐⭐⭐⭐ Critique</option>
                    </select>
                  </div>
                  <div style={{marginBottom:10}}>
                    <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Description / Spécifications</div>
                    <textarea value={dfDesc} onChange={e=>setDfDesc(e.target.value)} rows={3} style={{width:'100%',padding:'8px',borderRadius:6,border:'1px solid #e5e7eb',fontSize:13,resize:'vertical'}}/>
                  </div>
                  <div style={{marginBottom:14}}>
                    <div style={{fontSize:11,fontWeight:600,color:'#dc2626',marginBottom:4}}>Motif de modification *</div>
                    <input value={dfMotif} onChange={e=>setDfMotif(e.target.value)} placeholder="Raison..." style={{width:'100%',padding:'8px',borderRadius:6,border:'1px solid #fca5a5',fontSize:13}}/>
                  </div>
                  <div style={{display:'flex',gap:8}}>
                    <button onClick={()=>{if(!dfMotif.trim()){alert('Motif requis');return;}modifierDF(dfSelectionne.id,{quantite_demandee:parseFloat(dfQte),description:dfDesc,priorite:dfPriorite,date_livraison_souhaitee:dfDate||null,motif:dfMotif});setDfSelectionne(null);}} style={{flex:1,background:'#7c3aed',color:'#fff',border:'none',borderRadius:8,padding:'10px',cursor:'pointer',fontWeight:700}}>✓ Confirmer</button>
                    <button onClick={()=>setDfMode('voir')} style={{background:'#f3f4f6',border:'none',borderRadius:8,padding:'10px 16px',cursor:'pointer'}}>Annuler</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


// ══════════════════════════════════════════════════════════════
// COMPOSANT DETAIL OF (avec composition lots)
// ══════════════════════════════════════════════════════════════
export function CoutRevientOF({ ofId }) {
  const { user } = useAuth();
  const [c, setC] = useState(null);
  if (!['directeur', 'super_admin'].includes(String(user?.role || ''))) return null; // le cout de revient est reserve a la direction
  useEffect(() => { if (ofId && ['directeur', 'super_admin'].includes(String(user?.role || ''))) axios.get(`${API}/couts-of/of/${ofId}`).then(r => setC(r.data)).catch(() => setC(false)); }, [ofId, user?.role]);
  if (!c) return null;
  const f = n => `${Number(n || 0).toLocaleString('fr-FR')} FCFA`;
  const ligne = (label, montant, detail) => (
    <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, padding:'5px 0', borderBottom:'1px solid #e0f2fe' }}>
      <span>{label}{detail && <span style={{ color:'#6b7280' }}> · {detail}</span>}</span><b>{f(montant)}</b>
    </div>
  );
  return (
    <div style={{ background:'#f0f9ff', borderRadius:12, border:'1px solid #bae6fd', padding:14, marginBottom:16 }}>
      <div style={{ fontWeight:800, fontSize:13, color:'#0369a1', marginBottom:6 }}>💰 Coût de revient de l'OF</div>
      {ligne('Matières consommées', c.matieres_fcfa)}
      {ligne('Temps machine', c.temps_machine.montant_fcfa, `${c.temps_machine.heures} h × ${f(c.temps_machine.taux_horaire_fcfa)}/h`)}
      {ligne('Maintenance (interventions)', c.interventions_maintenance.montant_fcfa, `${c.interventions_maintenance.nombre} intervention(s)`)}
      {ligne('Achats validés', c.achats_valides.montant_fcfa, `${c.achats_valides.nombre} bon(s)`)}
      <div style={{ display:'flex', justifyContent:'space-between', fontSize:14, fontWeight:800, marginTop:8 }}><span>Total</span><span>{f(c.total_fcfa)}</span></div>
    </div>
  );
}

function DetailOF({ detail, machines, onClose, onRefresh, onStatut, setOngletActif }) {
  const { user } = useAuth();
  const [lots, setLots] = useState([]);
  // ── Composition par famille (chef_atelier) ──
  const [compoFamilles, setCompoFamilles] = useState([]);
  const [mpStock, setMpStock] = useState([]);
  const [configOf, setConfigOf] = useState({ at3_poids_cible_kg:'', at3_nb_bobines_cibles:'', at3_notes_regleur:'', at3_machine_assignee_id:'' });
  const [savingCompo, setSavingCompo] = useState(false);

  const chargerComposition = async () => {
    try {
      const { data: mp } = await axios.get(`${API}/articles?type_article=matiere_premiere`);
      const { data: stocks } = await axios.get(`${API}/dbm/stock-at3/liste`).catch(() => ({ data: [] }));
      const enriched = (mp||[]).map(m=>({...m,qte_disponible:parseFloat(stocks.find(s=>s.article_id===m.id)?.qte_disponible||0)}));
      setMpStock(enriched);
      const { data: art } = await axios.get(`${API}/articles/${detail.article_id}`);
      const saved = Array.isArray(detail.at3_composition_familles)?detail.at3_composition_familles:[];
      const base = art.composition_familles||[];
      const src = saved.length>0?saved:base;
      setCompoFamilles(src.map(f=>({famille_id:f.famille_id,famille_code:f.famille_code,famille_libelle:f.famille_libelle,pct_famille:f.pct_famille||f.pct,mp_choisies:f.mp_choisies||[]})));
      setConfigOf({at3_poids_cible_kg:detail.at3_poids_cible_kg?parseFloat(detail.at3_poids_cible_kg).toString():(detail.quantite_cible?parseFloat(detail.quantite_cible).toString():''),at3_nb_bobines_cibles:detail.at3_nb_bobines_cibles||'',at3_notes_regleur:detail.at3_notes_regleur||'',at3_machine_assignee_id:detail.at3_machine_assignee_id||''});
    } catch(e) { console.error('chargerComposition error',e); }
  };
  const mpDeFamille = (famille_id) => mpStock.filter(mp=>mp.famille_id===famille_id);
  const ajouterMpDansFamille = (fi,mp_id) => {
    const mp=mpStock.find(m=>m.id===mp_id); if(!mp)return;
    setCompoFamilles(prev=>prev.map((f,i)=>i!==fi||f.mp_choisies.find(m=>m.mp_id===mp_id)?f:{...f,mp_choisies:[...f.mp_choisies,{mp_id:mp.id,code:mp.code,designation:mp.designation,pct:'',quantite:'',qte_dispo:mp.qte_disponible}]}));
  };
  const majPctMpOf = (fi,mi,val) => {
    const poids=parseFloat(configOf.at3_poids_cible_kg||0);
    setCompoFamilles(prev=>prev.map((f,fii)=>fii!==fi?f:{...f,mp_choisies:f.mp_choisies.map((m,mii)=>mii!==mi?m:{...m,pct:val,quantite:poids>0?((parseFloat(val||0)/100)*poids).toFixed(3):''})}));
  };
  const supprimerMpOf = (fi,mi) => {
    setCompoFamilles(prev=>prev.map((f,fii)=>fii!==fi?f:{...f,mp_choisies:f.mp_choisies.filter((_,mii)=>mii!==mi)}));
  };
  const totalPctOf = compoFamilles.reduce((s,f)=>s+f.mp_choisies.reduce((sf,m)=>sf+parseFloat(m.pct||0),0),0);
  const sauvegarderCompoOf = async (valider=false) => {
    if(valider&&Math.abs(totalPctOf-100)>0.1)return toast.error(`Total ${totalPctOf.toFixed(1)}% — doit être 100%`);
    if(valider&&!configOf.at3_poids_cible_kg)return toast.error('Poids cible requis');
    setSavingCompo(true);
    try {
      await axios.put(`${API}/at3/of/${detail.id}/configurer`,{...configOf,
        composition_of:compoFamilles.flatMap(f=>f.mp_choisies.map(m=>({mp_id:m.mp_id,code:m.code,designation:m.designation,pct:m.pct,quantite:m.quantite,famille_id:f.famille_id,famille_libelle:f.famille_libelle}))),
        at3_composition_familles:compoFamilles,valider});
      toast.success(valider?'✅ Composition validée — Extrusion lancée !':'💾 Sauvegardé');
      onRefresh();
    } catch(e){toast.error(e.response?.data?.error||'Erreur');}
    setSavingCompo(false);
  };

  const [lotsDispo, setLotsDispo] = useState([]);
  const [mpArticles, setMpArticles] = useState([]);
  const [showAddLot, setShowAddLot] = useState(false);
  const [editMachine, setEditMachine] = useState(false);
  const [machineForm, setMachineForm] = useState({ machine_id: detail.machine_id||'', date_debut_prevue:'' });
  const [lotForm, setLotForm] = useState({
    article_mp_id:'', lot_id:'', nom_matiere:'', numero_lot:'',
    qte_prevue:'', pourcentage:'', unite_label:'kg'
  });

  const sel = {width:'100%',padding:'7px 10px',borderRadius:7,border:'1px solid #e5e7eb',fontSize:12};

  const chargerLots = async () => {
    try {
      const [l, mp] = await Promise.all([
        axios.get(`${API}/lots-prod/of/${detail.id}`).catch(()=>({data:[]})),
        axios.get(`${API}/articles?type_article=matiere_premiere`).catch(()=>({data:[]})),
      ]);
      setLots(Array.isArray(l.data)?l.data:[]);
      setMpArticles(Array.isArray(mp.data)?mp.data:[]);
    } catch {}
  };

  const chargerLotsDispo = async (article_mp_id) => {
    if (!article_mp_id) return;
    try {
      const {data} = await axios.get(`${API}/lots-prod?article_id=${article_mp_id}&atelier=${detail.atelier_id}`);
      setLotsDispo(data||[]);
    } catch {}
  };

  useEffect(() => {
    chargerLots();
    if (user?.role === 'chef_atelier') chargerComposition();
  }, [detail.id]);

  const saveMachine = async () => {
    try {
      await axios.put(`${API}/of/${detail.id}`, {
        machine_id: machineForm.machine_id||null,
        date_debut_prevue: machineForm.date_debut_prevue||null
      });
      toast.success('Machine mise à jour');
      setEditMachine(false);
      onRefresh();
    } catch { toast.error('Erreur'); }
  };

  const addLot = async () => {
    if (!lotForm.qte_prevue) { toast.error('Quantité requise'); return; }
    try {
      await axios.post(`${API}/lots-prod/of/${detail.id}`, {
        ...lotForm,
        qte_prevue: parseFloat(lotForm.qte_prevue),
        pourcentage: parseFloat(lotForm.pourcentage||0),
      });
      toast.success('Matière ajoutée');
      setShowAddLot(false);
      setLotForm({article_mp_id:'',lot_id:'',nom_matiere:'',numero_lot:'',qte_prevue:'',pourcentage:'',unite_label:'kg'});
      chargerLots();
    } catch(e) { toast.error(e.response?.data?.error||'Erreur'); }
  };

  const removeLot = async (id) => {
    try {
      await axios.delete(`${API}/lots-prod/${id}`);
      chargerLots();
    } catch { toast.error('Erreur'); }
  };

  const totalPoids = lots.reduce((s,l)=>s+parseFloat(l.qte_prevue||0),0);
  const totalPct = lots.reduce((s,l)=>s+parseFloat(l.pourcentage||0),0);

  return (
    <div style={{background:'#fff',borderRadius:14,padding:20,marginBottom:16,border:'2px solid #0369a1'}}>
      {/* En-tête */}
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
        <div style={{fontWeight:800,fontSize:16,color:'#0369a1'}}>📋 {detail.numero_of}</div>
        <button onClick={onClose} style={{background:'none',border:'none',fontSize:18,cursor:'pointer'}}>✕</button>
      </div>

      <CoutRevientOF ofId={detail.id} />
      {/* Infos principales */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10,marginBottom:16,fontSize:12}}>
        {[
          ['Article', detail.article_nom+' ('+detail.article_code+')'],
          ['Client', detail.client_nom||'—'],
          ['Atelier', detail.atelier_libelle||detail.atelier_id||'—'],
          ['Statut', {'planifie':'Planifié','lance':'Lancé','en_cours':'En cours','termine':'Terminé','annule':'Annulé'}[detail.statut]||detail.statut],
          ['Qté cible', (detail.quantite_pieces&&detail.quantite_pieces>0?parseFloat(detail.quantite_pieces).toLocaleString('fr-FR')+' pcs — ':'') + parseFloat(detail.quantite_cible||0).toFixed(1)+' kg'],
          ['Qté produite', parseFloat(detail.quantite_produite||0).toFixed(0)+' kg'],
          ['Temps prévu', detail.temps_prevu_min?detail.temps_prevu_min+' min':'—'],
          ['Livraison', detail.date_livraison_prevue?new Date(detail.date_livraison_prevue).toLocaleDateString('fr-FR'):'—'],
        ].map(([l,v])=>(
          <div key={l} style={{background:'#f0f9ff',borderRadius:8,padding:'8px 10px'}}>
            <div style={{fontSize:10,color:'#6b7280',fontWeight:600}}>{l}</div>
            <div style={{fontWeight:700,marginTop:2,color:'#1e3a5f'}}>{v}</div>
          </div>
        ))}
      </div>

      {/* Machine — saisie par production */}
      <div style={{background:'#fffbeb',borderRadius:10,padding:14,marginBottom:16,border:'1px solid #fde68a',display:'block'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:editMachine?10:0}}>
          <div style={{fontWeight:700,fontSize:13,color:'#92400e'}}>
            🏭 Machine : {detail.machine_nom||<span style={{color:'#d97706'}}>Non assignée — à définir par la production</span>}
          </div>
          {!editMachine && (
            <button onClick={()=>setEditMachine(true)}
              style={{background:'#fef3c7',color:'#92400e',border:'1px solid #fde68a',borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11,fontWeight:600}}>
              ✏ {detail.machine_nom?'Modifier':'Assigner machine'}
            </button>
          )}
        </div>
        {editMachine && (
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr auto',gap:10,alignItems:'end'}}>
            <div>
              <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Machine</div>
              <select value={machineForm.machine_id} onChange={e=>setMachineForm({...machineForm,machine_id:e.target.value})} style={sel}>
                <option value="">-- Sélectionner --</option>
                {machines.map(m=><option key={m.id} value={m.id}>{m.code} — {m.nom}</option>)}
              </select>
            </div>
            <div>
              <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Date début prévue</div>
              <input type="date" value={machineForm.date_debut_prevue}
                onChange={e=>setMachineForm({...machineForm,date_debut_prevue:e.target.value})} style={sel}/>
            </div>
            <div style={{display:'flex',gap:6}}>
              <button onClick={saveMachine} style={{background:'#15803d',color:'#fff',border:'none',borderRadius:6,padding:'7px 14px',cursor:'pointer',fontSize:12,fontWeight:700}}>✓</button>
              <button onClick={()=>setEditMachine(false)} style={{background:'#f3f4f6',border:'none',borderRadius:6,padding:'7px 10px',cursor:'pointer'}}>✕</button>
            </div>
          </div>
        )}
      </div>

      {/* Composition matières */}
      <div style={{background:'#f0fdf4',borderRadius:10,padding:14,marginBottom:16,border:'1px solid #bbf7d0'}}>
        {user?.role==='chef_atelier' && (
          <CompositionOF detail={detail} configOf={configOf} setConfigOf={setConfigOf} onSaved={onRefresh} userRole={user?.role} />
        )}
        
        <div style={{display:user?.role==='chef_atelier'?'none':'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
          <div style={{fontWeight:700,fontSize:13,color:'#15803d'}}>
            🧪 Composition matières premières
            {lots.length>0 && <span style={{marginLeft:8,fontSize:11,color:'#6b7280'}}>({totalPoids.toFixed(1)} kg total — {totalPct.toFixed(1)}%)</span>}
          </div>
          <button onClick={()=>setShowAddLot(!showAddLot)}
            style={{background:'#dcfce7',color:'#15803d',border:'1px solid #86efac',borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11,fontWeight:600}}>
            {showAddLot?'✕ Annuler':'+ Ajouter matière'}
          </button>
        </div>

        {/* Formulaire ajout lot - tout auto */}
        {showAddLot && (
          <div style={{background:'#fff',borderRadius:8,padding:14,marginBottom:10,border:'1px solid #bbf7d0'}}>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10,marginBottom:10}}>
              <div>
                <div style={{fontSize:10,fontWeight:600,color:'#6b7280',marginBottom:3}}>Type de matière (MP)</div>
                <select value={lotForm.article_mp_id}
                  onChange={e=>{setLotForm(prev=>({...prev,article_mp_id:e.target.value,lot_id:'',nom_matiere:'',numero_lot:'',qte_prevue:'',pourcentage:''}));chargerLotsDispo(e.target.value);}}
                  style={sel}>
                  <option value="">-- Choisir type MP --</option>
                  {mpArticles.map(a=><option key={a.id} value={a.id}>{a.code} — {a.designation}</option>)}
                </select>
              </div>
              <div>
                <div style={{fontSize:10,fontWeight:600,color:'#6b7280',marginBottom:3}}>
                  Lot disponible (FIFO — plus ancien en premier)
                </div>
                <select value={lotForm.lot_id}
                  onChange={e=>{
                    const l=lotsDispo.find(x=>x.id===e.target.value);
                    if(l) setLotForm(prev=>({...prev,
                      lot_id:e.target.value,
                      nom_matiere:l.fournisseur_nom||l.article_nom||'',
                      numero_lot:l.numero_lot||''
                    }));
                  }} style={sel}>
                  <option value="">-- Choisir lot --</option>
                  {lotsDispo.map(l=>(
                    <option key={l.id} value={l.id}>
                      {l.fournisseur_nom||l.article_nom} | lot {l.numero_lot} | {parseFloat(l.qte_disponible).toFixed(0)} kg dispo
                    </option>
                  ))}
                </select>
                {lotForm.lot_id && lotsDispo.find(x=>x.id===lotForm.lot_id) && (
                  <div style={{fontSize:10,color:'#15803d',marginTop:3}}>
                    ✓ {lotsDispo.find(x=>x.id===lotForm.lot_id)?.fournisseur_nom} — lot {lotForm.numero_lot} — {parseFloat(lotsDispo.find(x=>x.id===lotForm.lot_id)?.qte_disponible||0).toFixed(0)} kg disponibles
                  </div>
                )}
              </div>
              <div>
                <div style={{fontSize:10,fontWeight:600,color:'#6b7280',marginBottom:3}}>
                  Pourcentage dans l'OF (%)
                  <span style={{fontWeight:400,color:'#9ca3af',marginLeft:4}}>→ calcul poids auto</span>
                </div>
                <input type="number" min="0" max="100" step="0.1"
                  value={lotForm.pourcentage}
                  onChange={e=>{
                    const pct=parseFloat(e.target.value||0);
                    const qte_of=parseFloat(detail.quantite_cible||0);
                    const qte=qte_of>0?(qte_of*pct/100).toFixed(1):'';
                    setLotForm(prev=>({...prev,pourcentage:e.target.value,qte_prevue:qte}));
                  }}
                  style={sel} placeholder="ex: 70"/>
              </div>
              <div>
                <div style={{fontSize:10,fontWeight:600,color:'#6b7280',marginBottom:3}}>
                  Poids prévu (kg)
                  <span style={{fontWeight:400,color:'#9ca3af',marginLeft:4}}>→ calcul % auto</span>
                </div>
                <input type="number" min="0" step="0.1"
                  value={lotForm.qte_prevue}
                  onChange={e=>{
                    const qte=parseFloat(e.target.value||0);
                    const qte_of=parseFloat(detail.quantite_cible||0);
                    const pct=qte_of>0?(qte/qte_of*100).toFixed(1):'';
                    setLotForm(prev=>({...prev,qte_prevue:e.target.value,pourcentage:pct}));
                  }}
                  style={sel} placeholder="kg"/>
              </div>
              <div style={{display:'flex',flexDirection:'column',justifyContent:'flex-end'}}>
                {lotForm.qte_prevue && (
                  <div style={{fontSize:11,color:'#0369a1',marginBottom:6,background:'#e0f2fe',padding:'4px 8px',borderRadius:6}}>
                    Reste à affecter : <strong>{(parseFloat(detail.quantite_cible||0)-totalPoids-parseFloat(lotForm.qte_prevue||0)).toFixed(1)} kg</strong>
                    {' '}({(100-totalPct-parseFloat(lotForm.pourcentage||0)).toFixed(1)}%)
                  </div>
                )}
                <button onClick={addLot}
                  disabled={!lotForm.lot_id || !lotForm.qte_prevue}
                  style={{background:lotForm.lot_id&&lotForm.qte_prevue?'#15803d':'#d1d5db',color:'#fff',border:'none',borderRadius:6,padding:'8px 16px',cursor:lotForm.lot_id&&lotForm.qte_prevue?'pointer':'not-allowed',fontSize:12,fontWeight:700}}>
                  + Confirmer
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Liste lots */}
        {lots.length===0 ? (
          <div style={{display:'block',color:'#6b7280',fontSize:12,fontStyle:'italic'}}>Aucune matière saisie</div>
        ) : (
          <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
            <thead><tr style={{background:'#dcfce7'}}>
              {['Type MP','Marque/Fournisseur','N° Lot','Qté prévue','%','Stock dispo','Action'].map(h=>(
                <th key={h} style={{padding:'6px 10px',textAlign:'left',fontWeight:600,color:'#15803d'}}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {lots.map(l=>(
                <tr key={l.id} style={{borderBottom:'1px solid #dcfce7'}}>
                  <td style={{padding:'6px 10px'}}>{l.mp_code||l.mp_nom||'—'}</td>
                  <td style={{padding:'6px 10px',fontWeight:600}}>{l.nom_matiere||'—'}</td>
                  <td style={{padding:'6px 10px',fontFamily:'monospace'}}>{l.numero_lot||'—'}</td>
                  <td style={{padding:'6px 10px',fontWeight:700}}>{parseFloat(l.qte_prevue||0).toFixed(1)} kg</td>
                  <td style={{padding:'6px 10px'}}>{parseFloat(l.pourcentage||0).toFixed(1)}%</td>
                  <td style={{padding:'6px 10px',color:parseFloat(l.lot_stock||0)<parseFloat(l.qte_prevue||0)?'#dc2626':'#15803d'}}>
                    {l.lot_stock?parseFloat(l.lot_stock).toFixed(0)+' kg':'—'}
                  </td>
                  <td style={{padding:'6px 10px'}}>
                    <button onClick={()=>removeLot(l.id)} style={{background:'#fee2e2',color:'#dc2626',border:'none',borderRadius:4,padding:'2px 6px',cursor:'pointer',fontSize:10}}>✕</button>
                  </td>
                </tr>
              ))}
              <tr style={{background:'#f0fdf4',fontWeight:700}}>
                <td colSpan={3} style={{padding:'6px 10px',color:'#15803d'}}>TOTAL</td>
                <td style={{padding:'6px 10px'}}>{totalPoids.toFixed(1)} kg</td>
                <td style={{padding:'6px 10px',color:Math.abs(totalPct-100)<1?'#15803d':'#d97706'}}>{totalPct.toFixed(1)}%</td>
                <td colSpan={2}></td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {/* Actions statut */}
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
        {detail.statut==='planifie' && user?.role!=='chef_atelier' && <button onClick={()=>{onStatut(detail.id,'lance');onClose();}} style={{background:'#7c3aed',color:'#fff',border:'none',borderRadius:8,padding:'8px 16px',cursor:'pointer',fontSize:13,fontWeight:700}}>▶ Lancer</button>}
        {detail.statut==='lance' && detail.at3_statut_zone!=='extrusion' && user?.role!=='chef_atelier' && <button onClick={()=>{onStatut(detail.id,'en_cours');onClose();}} style={{background:'#d97706',color:'#fff',border:'none',borderRadius:8,padding:'8px 16px',cursor:'pointer',fontSize:13,fontWeight:700}}>⚙ Démarrer</button>}
        {detail.statut==='en_cours' && <button onClick={()=>{onStatut(detail.id,'pause');onClose();}} style={{background:'#6b7280',color:'#fff',border:'none',borderRadius:8,padding:'8px 16px',cursor:'pointer',fontSize:13,fontWeight:700}}>⏸ Pause</button>}
        {detail.statut==='pause' && <button onClick={()=>{onStatut(detail.id,'en_cours');onClose();}} style={{background:'#d97706',color:'#fff',border:'none',borderRadius:8,padding:'8px 16px',cursor:'pointer',fontSize:13,fontWeight:700}}>▶ Reprendre</button>}
        {detail.statut==='en_cours' && user?.role!=='chef_atelier' && <button onClick={()=>{onStatut(detail.id,'termine');onClose();}} style={{background:'#15803d',color:'#fff',border:'none',borderRadius:8,padding:'8px 16px',cursor:'pointer',fontSize:13,fontWeight:700}}>✓ Terminer</button>}
        {!['annule','termine'].includes(detail.statut) && user?.role!=='chef_atelier' && <button onClick={()=>{onStatut(detail.id,'annule');onClose();}} style={{background:'#fee2e2',color:'#dc2626',border:'none',borderRadius:8,padding:'8px 16px',cursor:'pointer',fontSize:13}}>✕ Annuler</button>}

      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// MODULE ORDRES DE FABRICATION
// ══════════════════════════════════════════════════════════════
function QuarantaineAT3() {
  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const charger = () => {
    axios.get(`${API}/at3/quarantaine-tickets`)
      .then(r => setTickets(Array.isArray(r.data) ? r.data : []))
      .catch(() => setTickets([]))
      .finally(() => setLoading(false));
  };
  useEffect(() => { charger(); const t = setInterval(charger, 20000); return () => clearInterval(t); }, []);

  const toggleSel = (id) => setSelected(p => ({ ...p, [id]: !p[id] }));
  const selectAllForOf = (ofTickets, checked) => {
    setSelected(p => {
      const next = { ...p };
      ofTickets.forEach(t => { next[t.id] = checked; });
      return next;
    });
  };

  const parOf = {};
  tickets.forEach(t => {
    if (!parOf[t.numero_of]) parOf[t.numero_of] = [];
    parOf[t.numero_of].push(t);
  });

  const valider = async (destination) => {
    const ids = Object.keys(selected).filter(id => selected[id]);
    if (!ids.length) { toast.error("Aucune bobine selectionnee"); return; }
    setSubmitting(true);
    try {
      const { data } = await axios.post(`${API}/at3/quarantaine-tickets/valider`, { ticket_ids: ids, destination });
      toast.success(data.message || "Valide");
      setSelected({});
      charger();
    } catch (err) {
      toast.error(err.response?.data?.error || "Erreur validation");
    } finally { setSubmitting(false); }
  };

  const nbSel = Object.values(selected).filter(Boolean).length;

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: "#9ca3af" }}>Chargement...</div>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, color: "#1f2937" }}>Zone Quarantaine AT3</h2>
        <div style={{ fontSize: 13, color: "#6b7280" }}>{tickets.length} bobine(s) en attente</div>
      </div>

      {nbSel > 0 && (
        <div style={{ position: "sticky", top: 0, zIndex: 10, background: "#1c1917", borderRadius: 12, padding: "12px 16px", marginBottom: 16, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <span style={{ color: "#fff", fontWeight: 700, fontSize: 13 }}>{nbSel} selectionnee(s)</span>
          <button onClick={() => valider("AT3-IMP")} disabled={submitting}
            style={{ background: "#7c3aed", color: "#fff", border: "none", padding: "8px 14px", borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: "pointer" }}>
            Vers Impression
          </button>
          <button onClick={() => valider("AT3-SOUD")} disabled={submitting}
            style={{ background: "#be123c", color: "#fff", border: "none", padding: "8px 14px", borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: "pointer" }}>
            Vers Soudure/Decoupe
          </button>
          <button onClick={() => setSelected({})}
            style={{ background: "transparent", color: "#9ca3af", border: "1px solid #4b5563", padding: "8px 14px", borderRadius: 8, fontSize: 12, cursor: "pointer" }}>
            Annuler
          </button>
        </div>
      )}

      {Object.keys(parOf).length === 0 && (
        <div style={{ padding: 40, textAlign: "center", color: "#9ca3af", background: "#fff", borderRadius: 12, border: "1px solid #e5e7eb" }}>
          Aucune bobine en attente de validation
        </div>
      )}

      {Object.entries(parOf).map(([numeroOf, list]) => {
        const allChecked = list.every(t => selected[t.id]);
        const poidsTotal = list.reduce((s, t) => s + parseFloat(t.poids_net_kg || 0), 0);
        return (
          <div key={numeroOf} style={{ background: "#fff", borderRadius: 12, border: "1px solid #e5e7eb", marginBottom: 14, overflow: "hidden" }}>
            <div style={{ background: "#f9fafb", padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e5e7eb" }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 700, fontSize: 13 }}>
                <input type="checkbox" checked={allChecked} onChange={e => selectAllForOf(list, e.target.checked)} />
                {numeroOf}
              </label>
              <span style={{ fontSize: 12, color: "#6b7280" }}>{list.length} bobine(s) - {poidsTotal.toFixed(1)} kg</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 8, padding: 12 }}>
              {list.map(t => (
                <label key={t.id} style={{ display: "flex", alignItems: "flex-start", gap: 6, background: selected[t.id] ? "#fef3c7" : "#f9fafb", border: `1px solid ${selected[t.id] ? "#fcd34d" : "#e5e7eb"}`, borderRadius: 8, padding: "8px 10px", cursor: "pointer" }}>
                  <input type="checkbox" checked={!!selected[t.id]} onChange={() => toggleSel(t.id)} style={{ marginTop: 2 }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 11, fontFamily: "monospace", color: "#92400e" }}>{t.numero_ticket}</div>
                    <div style={{ fontSize: 11, color: "#6b7280" }}>{t.machine_code}</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#15803d" }}>{parseFloat(t.poids_net_kg).toFixed(3)} kg</div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Module OF : vue V2 par défaut, gestion avancée (classique) pour créer, lancer et clôturer
function OFModule({ setOngletActif }) {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <OrdresFabricationV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <OrdresFabrication setOngletActif={setOngletActif} />
    </div>
  );
}

function OrdresFabrication({ setOngletActif }) {
  const { user } = useAuth();
  const [ofs, setOfs] = useState([]);
  const [articles, setArticles] = useState([]);
  const [clients, setClients] = useState([]);
  const [machines, setMachines] = useState([]);
  const [ateliers, setAteliers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filtreStatut, setFiltreStatut] = useState('');
  const [filtreAtelier, setFiltreAtelier] = useState('');
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({
    article_id:'', client_id:'', machine_id:'', atelier_id:'AT3',
    quantite_cible:'', date_livraison_prevue:'', priorite:'3',
    instructions:'', reference_sage:''
  });
  const [tempsCalc, setTempsCalc] = useState(null);

  const charger = async () => {
    setLoading(true);
    try {
      const [o,a,c,m,at] = await Promise.all([
        axios.get(`${API}/of${filtreStatut?'?statut='+filtreStatut:''}${filtreAtelier?'&atelier_id='+filtreAtelier:''}`),
        axios.get(`${API}/articles`),
        axios.get(`${API}/vente/clients`).catch(()=>({data:[]})),
        axios.get(`${API}/machines`).catch(()=>({data:[]})),
        axios.get(`${API}/ateliers`),
      ]);
      setOfs(o.data||[]); setArticles(a.data||[]);
      setClients(c.data||[]); setMachines(m.data||[]);
      setAteliers(at.data||[]);
    } catch(e) { toast.error('Erreur chargement'); }
    finally { setLoading(false); }
  };

  useEffect(() => { charger(); }, [filtreStatut, filtreAtelier]);
  // Direction : tous les ateliers. Autres rôles : leur atelier et ses sous-ateliers, présélectionné.
  const estDirectionOF = ['super_admin', 'directeur'].includes(user?.role);
  const ateliersVisiblesOF = estDirectionOF ? ateliers : ateliers.filter(a => {
    const mon = ateliers.find(x => x.id === user?.atelier_id);
    return mon && (a.code === mon.code || a.code.startsWith(mon.code + '-'));
  });
  useEffect(() => {
    if (estDirectionOF || filtreAtelier) return;
    const mon = ateliers.find(x => x.id === user?.atelier_id);
    if (mon) setFiltreAtelier(mon.code);
  }, [ateliers]);

  // Recalculer temps prévu quand article ou quantité change
  useEffect(() => {
    if (!form.article_id || !form.quantite_cible) { setTempsCalc(null); return; }
    const art = articles.find(a=>a.id===form.article_id);
    if (!art) return;
    const cadence = parseFloat(art.cadence_theorique_kg_h||art.cadence_heure||0);
    const reglage = parseFloat(art.temps_reglage_min||30);
    if (cadence > 0) {
      const qte = parseFloat(form.quantite_cible);
      const temps = Math.round((qte / cadence) * 60 + reglage);
      setTempsCalc({ temps_min: temps, temps_h: (temps/60).toFixed(1) });
    }
  }, [form.article_id, form.quantite_cible, articles]);

  // Filtrer machines selon atelier
  const machinesFiltrees = form.atelier_id ? machines.filter(m => m.atelier_id === form.atelier_id) : machines;

  const creerOF = async () => {
    if (!form.article_id || !form.quantite_cible) {
      toast.error('Article et quantité requis'); return;
    }
    if (!form.machine_id) {
      toast.error('Machine obligatoire — ENR.ALP1-003'); return;
    }
    try {
      await axios.post(`${API}/of`, {
        ...form,
        machine_id: form.machine_id || null,
        quantite_cible: parseFloat(form.quantite_cible),
        priorite: parseInt(form.priorite||3)
      });
      toast.success('OF créé !');
      setShowForm(false);
      setForm({article_id:'',client_id:'',machine_id:'',atelier_id:'AT3',quantite_cible:'',date_livraison_prevue:'',priorite:'3',instructions:'',reference_sage:''});
      charger();
    } catch(e) { toast.error(e.response?.data?.error||'Erreur création'); }
  };

  const changerStatut = async (id, statut) => {
    try {
      await axios.put(`${API}/of/${id}/statut`, { statut });
      toast.success('Statut mis à jour');
      charger();
    } catch { toast.error('Erreur'); }
  };

  const couleurStatut = s => ({
    planifie:'#0369a1', lance:'#7c3aed', en_cours:'#d97706',
    termine:'#15803d', annule:'#dc2626'
  }[s]||'#6b7280');

  const bgStatut = s => ({
    planifie:'#e0f2fe', lance:'#f5f3ff', en_cours:'#fef3c7',
    termine:'#dcfce7', annule:'#fee2e2'
  }[s]||'#f3f4f6');

  const labelStatut = s => ({
    planifie:'Planifié', lance:'Lancé', en_cours:'En cours',
    termine:'Terminé', annule:'Annulé'
  }[s]||s);

  const F = ({label,children}) => (
    <div style={{marginBottom:12}}>
      <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>{label}</div>
      {children}
    </div>
  );
  const sel = {width:'100%',padding:'8px 10px',borderRadius:8,border:'1px solid #e5e7eb',fontSize:13};

  return (
    <div>
      {/* En-tête */}
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
        <div style={{display:'flex',gap:8,alignItems:'center'}}>
          <select value={filtreAtelier} onChange={e=>setFiltreAtelier(e.target.value)} style={{...sel,width:160}}>
            {estDirectionOF && <option value="">Tous les ateliers</option>}
            {ateliersVisiblesOF.map(a=><option key={a.code} value={a.code}>{a.libelle}</option>)}
          </select>
          <select value={filtreStatut} onChange={e=>setFiltreStatut(e.target.value)} style={{...sel,width:140}}>
            <option value="">Tous statuts</option>
            {['planifie','lance','en_cours','termine','annule'].map(s=><option key={s} value={s}>{labelStatut(s)}</option>)}
          </select>
        </div>
        {!['chef_atelier','commercial'].includes(user?.role) && <button onClick={()=>setShowForm(s=>!s)} style={{background:'#0369a1',color:'#fff',border:'none',borderRadius:8,padding:'9px 18px',cursor:'pointer',fontWeight:700,fontSize:13}}>{showForm?'✕ Annuler':'+ Nouvel OF'}</button>}
      </div>

      {/* Synthèse par statut : un clic filtre la liste (même filtre que le menu déroulant) */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12,marginBottom:16}}>
        {[['planifie','📅','#e0f2fe','#0369a1'],['lance','🚀','#f5f3ff','#7c3aed'],['en_cours','⚙️','#fef3c7','#d97706'],['termine','✅','#dcfce7','#15803d'],['annule','✕','#fee2e2','#dc2626']].map(([s,icone,fond,couleur])=>{
          const n = ofs.filter(o=>o.statut===s).length;
          const actif = filtreStatut===s;
          return (
            <AnimatedCard key={s} onClick={()=>setFiltreStatut(actif?'':s)} className="naido-kpi"
              style={{cursor:'pointer',background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:actif?`2px solid ${couleur}`:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:14}}>
              <span className="naido-pastille" style={{background:fond}}>{icone}</span>
              <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginTop:8}}>{labelStatut(s)}</div>
              <div style={{fontSize:26,fontWeight:800,color:couleur,marginTop:2,fontVariantNumeric:'tabular-nums'}}><AnimatedCounter valeur={n}/></div>
            </AnimatedCard>
          );
        })}
      </div>

      {/* Formulaire création */}
      {showForm && (
        <div style={{background:'#f0f9ff',borderRadius:14,padding:20,marginBottom:20,border:'1px solid #bae6fd'}}>
          <div style={{fontWeight:700,fontSize:15,color:'#0369a1',marginBottom:8}}>📋 Nouvel Ordre de Fabrication</div>
          <div style={{fontSize:11,color:'#6b7280',marginBottom:14}}>Ref. ENR.ALP1-003 v01 — Chef atelier : {user?.prenom} {user?.nom}</div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12}}>
            <F label="Article * (produit à fabriquer)">
              <select value={form.article_id} onChange={e=>setForm({...form,article_id:e.target.value})} style={sel}>
                <option value="">-- Sélectionner article --</option>
                {articles.filter(a=>a.type_article==='produit_fini'||!a.type_article).map(a=>(
                  <option key={a.id} value={a.id}>{a.code} — {a.designation}</option>
                ))}
              </select>
            </F>
            <F label="Client">
              <select value={form.client_id} onChange={e=>setForm({...form,client_id:e.target.value})} style={sel}>
                <option value="">-- Sans client --</option>
                {clients.map(c=><option key={c.id} value={c.id}>{c.raison_sociale||c.nom||c.code}</option>)}
              </select>
            </F>
            <F label="Atelier de production">
              <select value={form.atelier_id} onChange={e=>{ setForm({...form,atelier_id:e.target.value,machine_id:''}); axios.get(`${API}/machines?atelier_id=${e.target.value}`).then(r=>setMachines(r.data||[])).catch(()=>{}); }} style={sel}>
                {ateliers.filter(a=>a.type==='production'||a.code==='AT3').map(a=>(
                  <option key={a.code} value={a.code}>{a.libelle}</option>
                ))}
              </select>
            </F>
            <F label="Machine * (obligatoire)">
              <select value={form.machine_id} onChange={e=>setForm({...form,machine_id:e.target.value})} style={sel}>
                <option value="">-- Sélectionner machine --</option>
                {machinesFiltrees.map(m=><option key={m.id} value={m.id}>{m.code} — {m.nom}</option>)}
              </select>
            </F>
            <div style={{marginBottom:12}}>
              <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Quantité cible (kg)</div>
              <input
                type="number"
                min="0"
                step="any"
                value={form.quantite_cible}
                onChange={e => { const v=e.target.value; setForm(prev=>({...prev,quantite_cible:v})); }}
                style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1px solid #e5e7eb',fontSize:13}}
                placeholder="ex: 1000"
              />
            </div>
            <div style={{marginBottom:12}}>
              <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Date livraison prévue</div>
              <input
                type="date"
                value={form.date_livraison_prevue}
                onChange={e => setForm(prev=>({...prev,date_livraison_prevue:e.target.value}))}
                style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1px solid #e5e7eb',fontSize:13}}
              />
            </div>
            <F label="Priorité (1=basse, 5=urgente)">
              <select value={form.priorite} onChange={e=>setForm({...form,priorite:e.target.value})} style={sel}>
                {[1,2,3,4,5].map(p=><option key={p} value={p}>{p} — {['Très basse','Basse','Normale','Haute','Urgente'][p-1]}</option>)}
              </select>
            </F>
            <div style={{marginBottom:12}}>
              <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Référence Sage (optionnel)</div>
              <input
                value={form.reference_sage}
                onChange={e => setForm(prev=>({...prev,reference_sage:e.target.value}))}
                style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1px solid #e5e7eb',fontSize:13}}
                placeholder="Réf. commande Sage"
              />
            </div>
            <div style={{marginBottom:12}}>
              <div style={{fontSize:11,fontWeight:600,color:'#6b7280',marginBottom:4}}>Instructions spéciales</div>
              <input
                value={form.instructions}
                onChange={e => setForm(prev=>({...prev,instructions:e.target.value}))}
                style={{width:'100%',padding:'8px 10px',borderRadius:8,border:'1px solid #e5e7eb',fontSize:13}}
                placeholder="Couleur, dimensions, notes..."
              />
            </div>
          </div>

          {/* Calcul temps prévu */}
          {tempsCalc && (
            <div style={{background:'#dbeafe',borderRadius:8,padding:'10px 14px',marginTop:8,fontSize:13}}>
              ⏱ <strong>Temps de production estimé :</strong> {tempsCalc.temps_min} min ({tempsCalc.temps_h}h)
              {' '}<span style={{color:'#6b7280',fontSize:11}}>(formule : Qté/Cadence + Réglage)</span>
            </div>
          )}

          <div style={{display:'flex',gap:10,marginTop:16}}>
            <button onClick={creerOF} style={{background:'#0369a1',color:'#fff',border:'none',borderRadius:8,padding:'10px 24px',cursor:'pointer',fontWeight:700}}>
              ✓ Créer l'OF
            </button>
            <button onClick={()=>setShowForm(false)} style={{background:'#f3f4f6',border:'none',borderRadius:8,padding:'10px 24px',cursor:'pointer'}}>
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* Détail OF complet */}
      {detail && <DetailOF detail={detail} machines={machines} onClose={()=>setDetail(null)} onRefresh={charger} onStatut={changerStatut} setOngletActif={setOngletActif}/>}

      {/* Liste OF */}
      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'hidden'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
          <thead><tr style={{background:'#f0f9ff'}}>
            {['N° OF','Article','Client','Machine','Atelier','Qté cible','Temps prévu','Livraison','Priorité','Statut','🖨','Actions'].map(h=>(
              <th key={h} style={{padding:'10px 12px',textAlign:'left',fontWeight:600,color:'#0369a1',borderBottom:'2px solid #bae6fd',whiteSpace:'nowrap'}}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {loading && <tr><td colSpan={11} style={{padding:20,textAlign:'center',color:'#6b7280'}}>Chargement...</td></tr>}
            {!loading && ofs.length===0 && (
              <tr><td colSpan={11} style={{padding:40,textAlign:'center',color:'#6b7280'}}>
                <div style={{fontSize:32,marginBottom:8}}>📋</div>
                Aucun OF — créez le premier
              </td></tr>
            )}
            {ofs.map((of,i) => (
              <tr key={of.id} style={{borderBottom:'1px solid #f3f4f6',background:i%2===0?'#fff':'#fafafa',cursor:'pointer'}}
                  onClick={async()=>{if(detail?.id===of.id){setDetail(null);}else{try{const r=await axios.get(`${API}/of/${of.id}`);setDetail({...of,...r.data});}catch{setDetail(of);}}}}>
                <td style={{padding:'9px 12px',fontWeight:700,color:'#0369a1'}}>{of.numero_of}</td>
                <td style={{padding:'9px 12px'}}>{of.article_nom||'—'}<br/><span style={{fontSize:10,color:'#6b7280'}}>{of.article_code}</span></td>
                <td style={{padding:'9px 12px',fontSize:12}}>{of.client_nom||'—'}</td>
                <td style={{padding:'9px 12px',fontSize:12}}>{of.machine_nom||of.machine_code||'—'}</td>
                <td style={{padding:'9px 12px',fontSize:12}}>{of.atelier_nom||of.atelier_libelle||of.atelier_id||'—'}</td>
                <td style={{padding:'9px 12px',fontWeight:600}}>{parseFloat(of.quantite_pieces||0)>0
                  ? <>{parseFloat(of.quantite_pieces).toLocaleString('fr-FR')} pcs<div style={{fontSize:11,fontWeight:500,color:'#6b7280'}}>{parseFloat(of.quantite_cible||0).toLocaleString('fr-FR',{maximumFractionDigits:1})} kg</div></>
                  : <>{parseFloat(of.quantite_cible||0).toLocaleString('fr-FR')} {of.unite_code||of.article_unite||'pcs'}</>}</td>
                <td style={{padding:'9px 12px',fontSize:12}}>{of.temps_prevu_min?of.temps_prevu_min+'min':'—'}</td>
                <td style={{padding:'9px 12px',fontSize:12}}>{of.date_livraison_prevue?new Date(of.date_livraison_prevue).toLocaleDateString('fr-FR'):'—'}</td>
                <td style={{padding:'9px 12px',textAlign:'center'}}>
                  <span style={{fontSize:16}}>{'⭐'.repeat(parseInt(of.priorite||1))}</span>
                </td>
                <td style={{padding:'9px 12px'}}>
                  <span style={{background:bgStatut(of.statut),color:couleurStatut(of.statut),padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>
                    {labelStatut(of.statut)}
                  </span>
                </td>
                <td style={{padding:'9px 12px',textAlign:'center'}} onClick={e=>e.stopPropagation()}>
                  <button
onClick={()=>ouvrirPdfSecurise(`/api/of/${of.id}/pdf`)}
                    title="Voir tickets"
                    style={{background:'#e0f2fe',color:'#0369a1',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11}}>
                    🖨
                  </button>
                </td>
                <td style={{padding:'9px 12px'}} onClick={e=>e.stopPropagation()}>
                  {false && <button onClick={()=>changerStatut(of.id,'lance')} style={{background:'#7c3aed',color:'#fff',border:'none',borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11,fontWeight:700}} title='Lancer cet OF en production'>▶ Lancer</button>}
                  {false && <button onClick={()=>changerStatut(of.id,'en_cours')} style={{background:'#d97706',color:'#fff',border:'none',borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11,fontWeight:700}} title='Démarrer la production'>⚙ Démarrer</button>}
                  {false && <button onClick={()=>changerStatut(of.id,'termine')} style={{background:'#15803d',color:'#fff',border:'none',borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11,fontWeight:700}} title='Marquer comme terminé'>✓ Terminer</button>}
                  {user?.role!=='chef_atelier' && user?.role!=='directeur' && of.statut==='planifie' && <button onClick={()=>changerStatut(of.id,'lance')} style={{background:'#7c3aed',color:'#fff',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11}}>▶ Lancer</button>}
                  {user?.role!=='chef_atelier' && user?.role!=='directeur' && of.statut==='lance' && <button onClick={()=>changerStatut(of.id,'en_cours')} style={{background:'#d97706',color:'#fff',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11}}>⚙ Démarrer</button>}
                  {user?.role!=='chef_atelier' && user?.role!=='directeur' && of.statut==='en_cours' && <button onClick={()=>changerStatut(of.id,'termine')} style={{background:'#15803d',color:'#fff',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11}}>✓ Terminer</button>}
                  {user?.role==='directeur' && <span style={{fontSize:11,color:'#9ca3af'}}>—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Tableau de bord comptable : chiffre d'affaires du mois, encaissements, créances, engagements achats
function DashboardComptable() {
  const [stats, setStats] = useState({});
  const [ventes, setVentes] = useState([]);
  const [achats, setAchats] = useState({});
  useEffect(() => {
    const aujourdhui = new Date();
    const debut = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), 1).toISOString().slice(0,10);
    const fin = aujourdhui.toISOString().slice(0,10);
    Promise.all([
      axios.get(`${API}/vente/ventes/stats/resume`, { params: { debut, fin } }).catch(()=>({data:{}})),
      axios.get(`${API}/vente/ventes`).catch(()=>({data:[]})),
      axios.get(`${API}/achat/dashboard`).catch(()=>({data:{}})),
    ]).then(([s,v,a])=>{
      setStats(s.data||{});
      setVentes(Array.isArray(v.data)?v.data:[]);
      setAchats(a.data||{});
    });
  }, []);
  const aEncaisser = ventes.filter(v=>v.statut!=='annule' && parseFloat(v.solde_restant||0) > 0);
  const f = (n) => parseFloat(n||0).toLocaleString('fr-FR') + ' FCFA';
  const cartes = [
    {icon:'📈',label:'CA TTC du mois',value:f(stats.ca_ttc),color:'#15803d',bg:'#dcfce7'},
    {icon:'💰',label:'Encaissé du mois',value:f(stats.total_encaisse),color:'#0369a1',bg:'#e0f2fe'},
    {icon:'🧾',label:'Restant à encaisser',value:f(stats.total_restant),color:'#d97706',bg:'#fef3c7'},
    {icon:'🛒',label:'Engagé auprès des fournisseurs',value:f(achats.montant_engage),color:'#7c3aed',bg:'#f5f3ff'},
  ];
  return (
    <div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:20}}>
        {cartes.map(k=>(
          <div key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
            <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginBottom:6}}><span style={{marginRight:6}}>{k.icon}</span>{k.label}</div>
            <div style={{fontSize:18,fontWeight:800,color:k.color}}>{typeof k.value==='number'?<AnimatedCounter valeur={k.value}/>:k.value}</div>
          </div>
        ))}
      </div>
      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'hidden'}}>
        <div style={{padding:'14px 20px',borderBottom:'1px solid #e5e7eb',fontWeight:700,fontSize:14}}>🧾 Ventes à encaisser</div>
        {aEncaisser.length===0 ? <AnimatedEmptyState icone="💶" titre="Aucune créance en cours" /> :
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
          <thead><tr style={{background:'#fffbeb'}}>
            {['N° vente','Client','Total TTC','Encaissé','Reste à encaisser'].map(h=>(<th key={h} style={{padding:'8px 12px',textAlign:'left',fontWeight:600,color:'#92400e'}}>{h}</th>))}
          </tr></thead>
          <tbody>
            {aEncaisser.slice(0,20).map((v,i)=>(
              <tr key={v.id||i} style={{borderBottom:'1px solid #f3f4f6'}}>
                <td style={{padding:'8px 12px',fontWeight:700}}>{v.numero_vente||'—'}</td>
                <td style={{padding:'8px 12px'}}>{v.client_nom||'—'}</td>
                <td style={{padding:'8px 12px'}}>{f(v.montant_ttc)}</td>
                <td style={{padding:'8px 12px'}}>{f(v.montant_paye)}</td>
                <td style={{padding:'8px 12px',fontWeight:700,color:'#b45309'}}>{f(v.solde_restant)}</td>
              </tr>
            ))}
          </tbody>
        </table>}
      </div>
    </div>
  );
}

// Tableau de bord RH : effectifs, congés en attente, absences du jour
function DashboardRH() {
  const [employes, setEmployes] = useState([]);
  const [conges, setConges] = useState([]);
  const [presences, setPresences] = useState([]);
  useEffect(() => {
    Promise.all([
      axios.get(`${API}/rh/employes`).catch(()=>({data:[]})),
      axios.get(`${API}/rh/conges?statut=en_attente`).catch(()=>({data:[]})),
      axios.get(`${API}/rh/presences`).catch(()=>({data:[]})),
    ]).then(([e,c,p])=>{
      setEmployes(Array.isArray(e.data)?e.data:[]);
      setConges(Array.isArray(c.data)?c.data:[]);
      setPresences(Array.isArray(p.data)?p.data:[]);
    });
  }, []);
  const aujourdhui = new Date().toISOString().slice(0,10);
  const actifs = employes.filter(e=>!e.statut || e.statut==='actif').length;
  const congesAttente = conges.filter(c=>c.statut==='en_attente').length;
  const absentsJour = presences.filter(p=>String(p.date_presence||'').slice(0,10)===aujourdhui && ['absent','maladie'].includes(p.type_presence)).length;
  const cartes = [
    {icon:'👥',label:'Employés actifs',value:actifs,color:'#0369a1',bg:'#e0f2fe'},
    {icon:'🏖️',label:'Congés en attente',value:congesAttente,color:'#d97706',bg:'#fef3c7'},
    {icon:'🚫',label:'Absences du jour',value:absentsJour,color:'#dc2626',bg:'#fee2e2'},
  ];
  return (
    <div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12,marginBottom:20}}>
        {cartes.map(k=>(
          <div key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
            <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginBottom:6}}><span style={{marginRight:6}}>{k.icon}</span>{k.label}</div>
            <div style={{fontSize:22,fontWeight:800,color:k.color}}>{typeof k.value==='number'?<AnimatedCounter valeur={k.value}/>:k.value}</div>
          </div>
        ))}
      </div>
      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'hidden'}}>
        <div style={{padding:'14px 20px',borderBottom:'1px solid #e5e7eb',fontWeight:700,fontSize:14}}>🏖️ Demandes de congé en attente</div>
        {congesAttente===0 ? <div style={{padding:24,textAlign:'center',color:'#6b7280'}}>Aucune demande en attente</div> :
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
          <thead><tr style={{background:'#fffbeb'}}>
            {['Employé','Type','Du','Au','Jours'].map(h=>(<th key={h} style={{padding:'8px 12px',textAlign:'left',fontWeight:600,color:'#92400e'}}>{h}</th>))}
          </tr></thead>
          <tbody>
            {conges.filter(c=>c.statut==='en_attente').slice(0,20).map((c,i)=>(
              <tr key={c.id||i} style={{borderBottom:'1px solid #f3f4f6'}}>
                <td style={{padding:'8px 12px',fontWeight:700}}>{c.employe_nom||c.nom||'—'}</td>
                <td style={{padding:'8px 12px'}}>{c.type_conge||'—'}</td>
                <td style={{padding:'8px 12px'}}>{c.date_debut?new Date(c.date_debut).toLocaleDateString('fr-FR'):'—'}</td>
                <td style={{padding:'8px 12px'}}>{c.date_fin?new Date(c.date_fin).toLocaleDateString('fr-FR'):'—'}</td>
                <td style={{padding:'8px 12px'}}>{c.nb_jours||'—'}</td>
              </tr>
            ))}
          </tbody>
        </table>}
      </div>
    </div>
  );
}

// Tableau de bord qualité (QHSE) : non-conformités ouvertes, lots en quarantaine
function DashboardQualite() {
  const [ncs, setNcs] = useState([]);
  const [lots, setLots] = useState([]);
  useEffect(() => {
    Promise.all([
      axios.get(`${API}/qhse/nc`).catch(()=>({data:[]})),
      axios.get(`${API}/stock/lots`).catch(()=>({data:[]})),
    ]).then(([n,l])=>{
      setNcs(Array.isArray(n.data)?n.data:[]);
      setLots(Array.isArray(l.data)?l.data:[]);
    });
  }, []);
  const ouvertes = ncs.filter(n=>!['clos','annule'].includes(n.statut));
  const graves = ouvertes.filter(n=>['critique','bloquante'].includes(n.gravite));
  const aujourdhui = new Date().toDateString();
  const ncDuJour = ncs.filter(n=>n.created_at && new Date(n.created_at).toDateString()===aujourdhui).length;
  const quarantaine = lots.filter(l=>['quarantaine','bloque'].includes(l.statut));
  const cartes = [
    {icon:'⚠️',label:'NC ouvertes',value:ouvertes.length,color:'#d97706',bg:'#fef3c7'},
    {icon:'🚨',label:'NC critiques ou bloquantes',value:graves.length,color:'#dc2626',bg:'#fee2e2'},
    {icon:'🆕',label:'NC créées aujourd\'hui',value:ncDuJour,color:'#0369a1',bg:'#e0f2fe'},
    {icon:'⏳',label:'Lots en quarantaine',value:quarantaine.length,color:'#7c3aed',bg:'#f5f3ff'},
  ];
  return (
    <div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:20}}>
        {cartes.map(k=>(
          <div key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
            <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginBottom:6}}><span style={{marginRight:6}}>{k.icon}</span>{k.label}</div>
            <div style={{fontSize:22,fontWeight:800,color:k.color}}>{typeof k.value==='number'?<AnimatedCounter valeur={k.value}/>:k.value}</div>
          </div>
        ))}
      </div>
      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'hidden',marginBottom:16}}>
        <div style={{padding:'14px 20px',borderBottom:'1px solid #e5e7eb',fontWeight:700,fontSize:14}}>⚠️ Non-conformités ouvertes</div>
        {ouvertes.length===0 ? <div style={{padding:24,textAlign:'center',color:'#6b7280'}}>Aucune non-conformité ouverte</div> :
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
          <thead><tr style={{background:'#fffbeb'}}>
            {['N° NC','Titre','Gravité','Statut'].map(h=>(<th key={h} style={{padding:'8px 12px',textAlign:'left',fontWeight:600,color:'#92400e'}}>{h}</th>))}
          </tr></thead>
          <tbody>
            {ouvertes.slice(0,20).map((n,i)=>(
              <tr key={n.id||i} style={{borderBottom:'1px solid #f3f4f6'}}>
                <td style={{padding:'8px 12px',fontWeight:700}}>{n.numero_nc||'—'}</td>
                <td style={{padding:'8px 12px'}}>{n.titre||'—'}</td>
                <td style={{padding:'8px 12px'}}>{n.gravite||'—'}</td>
                <td style={{padding:'8px 12px'}}>{n.statut||'—'}</td>
              </tr>
            ))}
          </tbody>
        </table>}
      </div>
      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'hidden'}}>
        <div style={{padding:'14px 20px',borderBottom:'1px solid #e5e7eb',fontWeight:700,fontSize:14}}>⏳ Lots en quarantaine ou bloqués</div>
        {quarantaine.length===0 ? <div style={{padding:24,textAlign:'center',color:'#6b7280'}}>Aucun lot en quarantaine</div> :
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
          <thead><tr style={{background:'#f5f3ff'}}>
            {['N° lot','Statut','Quantité disponible'].map(h=>(<th key={h} style={{padding:'8px 12px',textAlign:'left',fontWeight:600,color:'#6d28d9'}}>{h}</th>))}
          </tr></thead>
          <tbody>
            {quarantaine.slice(0,20).map((l,i)=>(
              <tr key={l.id||i} style={{borderBottom:'1px solid #f3f4f6'}}>
                <td style={{padding:'8px 12px',fontWeight:700}}>{l.numero_lot||'—'}</td>
                <td style={{padding:'8px 12px'}}>{l.statut}</td>
                <td style={{padding:'8px 12px'}}>{parseFloat(l.qte_disponible||0).toLocaleString('fr-FR')}</td>
              </tr>
            ))}
          </tbody>
        </table>}
      </div>
    </div>
  );
}

// Tableau de bord du magasinier (magasin central, AT3) : mouvements à valider, lots en quarantaine, stock disponible
function DashboardMagasin() {
  const [lots, setLots] = useState([]);
  const [mvts, setMvts] = useState([]);
  useEffect(() => {
    Promise.all([
      axios.get(`${API}/stock/lots`).catch(()=>({data:[]})),
      axios.get(`${API}/mouvements?statut=brouillon`).catch(()=>({data:[]})),
    ]).then(([l,m])=>{
      setLots(Array.isArray(l.data)?l.data:[]);
      setMvts(Array.isArray(m.data)?m.data:[]);
    });
  }, []);
  const quarantaine = lots.filter(l=>['quarantaine','bloque'].includes(l.statut));
  const disponibles = lots.filter(l=>l.statut==='disponible');
  const stockTotal = disponibles.reduce((s,l)=>s+(parseFloat(l.qte_disponible)||0),0);
  const cartes = [
    {icon:'📥',label:'Mouvements à valider',value:mvts.length,color:'#d97706',bg:'#fef3c7'},
    {icon:'⏳',label:'Lots en quarantaine',value:quarantaine.length,color:'#dc2626',bg:'#fee2e2'},
    {icon:'📦',label:'Lots disponibles',value:disponibles.length,color:'#15803d',bg:'#dcfce7'},
    {icon:'⚖️',label:'Quantité disponible',value:stockTotal.toLocaleString('fr-FR'),color:'#7c3aed',bg:'#f5f3ff'},
  ];
  return (
    <div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:20}}>
        {cartes.map(k=>(
          <div key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
            <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginBottom:6}}><span style={{marginRight:6}}>{k.icon}</span>{k.label}</div>
            <div style={{fontSize:22,fontWeight:800,color:k.color}}>{typeof k.value==='number'?<AnimatedCounter valeur={k.value}/>:k.value}</div>
          </div>
        ))}
      </div>
      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'hidden',marginBottom:16}}>
        <div style={{padding:'14px 20px',borderBottom:'1px solid #e5e7eb',fontWeight:700,fontSize:14}}>⏳ Lots en quarantaine ou bloqués</div>
        {quarantaine.length===0 ? <div style={{padding:24,textAlign:'center',color:'#6b7280'}}>Aucun lot en quarantaine</div> :
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
          <thead><tr style={{background:'#fef2f2'}}>
            {['N° lot','Statut','Quantité disponible'].map(h=>(<th key={h} style={{padding:'8px 12px',textAlign:'left',fontWeight:600,color:'#b91c1c'}}>{h}</th>))}
          </tr></thead>
          <tbody>
            {quarantaine.slice(0,20).map((l,i)=>(
              <tr key={l.id||i} style={{borderBottom:'1px solid #f3f4f6'}}>
                <td style={{padding:'8px 12px',fontWeight:700}}>{l.numero_lot||'—'}</td>
                <td style={{padding:'8px 12px'}}>{l.statut}</td>
                <td style={{padding:'8px 12px'}}>{parseFloat(l.qte_disponible||0).toLocaleString('fr-FR')}</td>
              </tr>
            ))}
          </tbody>
        </table>}
      </div>
      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'hidden'}}>
        <div style={{padding:'14px 20px',borderBottom:'1px solid #e5e7eb',fontWeight:700,fontSize:14}}>📥 Mouvements en brouillon à valider</div>
        {mvts.length===0 ? <div style={{padding:24,textAlign:'center',color:'#6b7280'}}>Aucun mouvement à valider</div> :
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
          <thead><tr style={{background:'#fffbeb'}}>
            {['Type','Statut','Date'].map(h=>(<th key={h} style={{padding:'8px 12px',textAlign:'left',fontWeight:600,color:'#92400e'}}>{h}</th>))}
          </tr></thead>
          <tbody>
            {mvts.slice(0,20).map((m,i)=>(
              <tr key={m.id||i} style={{borderBottom:'1px solid #f3f4f6'}}>
                <td style={{padding:'8px 12px'}}>{m.type_mouvement||'—'}</td>
                <td style={{padding:'8px 12px'}}>{m.statut}</td>
                <td style={{padding:'8px 12px'}}>{m.date_mouvement?new Date(m.date_mouvement).toLocaleDateString('fr-FR'):'—'}</td>
              </tr>
            ))}
          </tbody>
        </table>}
      </div>
    </div>
  );
}

// Tableau de l'avancement des OF (réutilisable : direction, commercial)
const LIBELLE_STATUT_OF_GLOBAL = {planifie:'Planifié',lance:'Lancé',en_attente_regleur:'En attente régleur',en_cours:'En cours',en_attente_operateur:'En attente opérateur',termine:'Terminé',clos:'Clôturé',annule:'Annulé'};
const pctOF = (o) => {
  const cible = parseFloat(o.quantite_cible) || 0;
  const prod = parseFloat(o.quantite_produite) || 0;
  return cible > 0 ? Math.min(100, Math.round(prod / cible * 100)) : 0;
};

// Réglages de l'entreprise (direction uniquement) : niveau par défaut, plafond, personnalisation, désactivation globale
function ReglagesApparenceAdmin() {
  const { admin, sauverAdmin } = useMotion();
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState('');
  const base = f || admin;
  if (!base) return null;
  const champAdmin = { width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #d1d5db', marginBottom: 10, fontSize: 13 };
  const niveaux = [['desactive', 'Désactivé'], ['leger', 'Léger'], ['standard', 'Standard'], ['immersif', 'Immersif']];
  const enregistrer = async () => {
    try { await sauverAdmin(base); setMsg('✓ Enregistré'); } catch (e) { setMsg(e.response?.data?.error || 'Enregistrement impossible'); }
  };
  return (
    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 12, marginBottom: 16 }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>🏢 Réglages de l'entreprise</div>
      <div style={{ fontSize: 12, color: '#586a7e', marginBottom: 8 }}>Ils s'appliquent à tous les utilisateurs. La désactivation globale prime sur tout le reste.</div>
      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Niveau par défaut</div>
      <select value={base.niveau_defaut} onChange={e => setF({ ...base, niveau_defaut: e.target.value })} style={champAdmin}>
        {niveaux.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Niveau maximal autorisé</div>
      <select value={base.niveau_max} onChange={e => setF({ ...base, niveau_max: e.target.value })} style={champAdmin}>
        {niveaux.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 6 }}>
        <input type="checkbox" checked={!!base.personnalisation_autorisee} onChange={e => setF({ ...base, personnalisation_autorisee: e.target.checked })} />
        Autoriser la personnalisation individuelle
      </label>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 10 }}>
        <input type="checkbox" checked={!!base.desactivation_globale} onChange={e => setF({ ...base, desactivation_globale: e.target.checked })} />
        Désactiver les animations décoratives pour tous
      </label>
      <button onClick={enregistrer} style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: '#0369a1', color: '#fff', cursor: 'pointer', fontWeight: 600 }}>Enregistrer les réglages</button>
      {msg && <span style={{ marginLeft: 10, fontSize: 12, color: msg.startsWith('✓') ? '#15803d' : '#dc2626' }}>{msg}</span>}
    </div>
  );
}

// Mon e-mail : chaque personne renseigne son propre compte professionnel (envoi des bons aux fournisseurs)
function MonEmail({ onClose, photo, onPhotoChange, section }) {
  const { niveau, changerNiveau, theme, changerTheme, options, changerOption, personnalisationBloquee } = useMotion();
  const { user: userApp } = useAuth();
  const envoyerPhoto = async (e) => {
    const fichier = e.target.files && e.target.files[0];
    if (!fichier) return;
    const fd = new FormData();
    fd.append('photo', fichier);
    try {
      const { data } = await axios.post(`${API}/profil/photo`, fd);
      onPhotoChange(data.photo);
      toast.success('Photo de profil mise à jour');
    } catch (err) { toast.error(err.response?.data?.error || 'Envoi de la photo impossible'); }
    finally { e.target.value = ''; }
  };
  // Signature : image importee par la personne, redimensionnee et placee automatiquement sur les documents
  const [signature, setSignature] = useState(null);
  useEffect(() => {
    axios.get(`${API}/profil/signature/moi`).then(r => setSignature(r.data.signature || null)).catch(() => {});
  }, []);
  const envoyerSignature = async (e) => {
    const fichier = e.target.files && e.target.files[0];
    if (!fichier) return;
    const fd = new FormData();
    fd.append('signature', fichier);
    try {
      const { data } = await axios.post(`${API}/profil/signature`, fd);
      setSignature(data.signature);
      toast.success('Signature enregistrée');
    } catch (err) { toast.error(err.response?.data?.error || 'Envoi de la signature impossible'); }
    finally { e.target.value = ''; }
  };
  const [f, setF] = useState({ host: '', port: '587', user: '', expediteur: '', pass: '' });
  const [configure, setConfigure] = useState(false);
  const [occupe, setOccupe] = useState(false);
  useEffect(() => {
    axios.get(`${API}/mail/moi`).then(r => {
      setConfigure(!!r.data.configure);
      if (r.data.configure) setF(x => ({ ...x, host: r.data.host || '', port: String(r.data.port || 587), user: r.data.user || '', expediteur: r.data.expediteur || '' }));
    }).catch(() => {});
  }, []);
  const set = k => e => setF(x => ({ ...x, [k]: e.target.value }));
  const enregistrer = async () => {
    setOccupe(true);
    try {
      await axios.put(`${API}/mail/moi`, f);
      toast.success('Compte e-mail enregistré');
      setConfigure(true);
      setF(x => ({ ...x, pass: '' }));
    } catch (e) { toast.error(e.response?.data?.error || 'Enregistrement impossible'); }
    finally { setOccupe(false); }
  };
  const tester = async () => {
    setOccupe(true);
    try { await axios.post(`${API}/mail/moi/test`); toast.success('Message de test envoyé à votre adresse'); }
    catch (e) { toast.error(e.response?.data?.error || 'Test impossible'); }
    finally { setOccupe(false); }
  };
  const [mdpPwd, setMdpPwd] = useState({ ancien: '', nouveau: '', confirmation: '' });
  const changerMotDePasse = async () => {
    if (mdpPwd.nouveau.length < 8) return toast.error('Le nouveau mot de passe doit faire 8 caractères minimum');
    if (mdpPwd.nouveau !== mdpPwd.confirmation) return toast.error('Les deux nouveaux mots de passe ne correspondent pas');
    setOccupe(true);
    try {
      await axios.post(`${API}/profil/mot-de-passe`, { ancien: mdpPwd.ancien, nouveau: mdpPwd.nouveau });
      toast.success('Mot de passe modifié ✓');
      setMdpPwd({ ancien: '', nouveau: '', confirmation: '' });
    } catch (e) { toast.error(e.response?.data?.error || 'Changement impossible'); }
    finally { setOccupe(false); }
  };
  const champ = { width: '100%', boxSizing: 'border-box', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 13, marginBottom: 10 };
  const etiquette = { fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 3, color: '#111827' };
  const bouton = { padding: '9px 16px', borderRadius: 8, border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer', fontWeight: 600 };
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000 }}>
      <div className="naido-modal" style={{ background: '#fff', color: '#111827', borderRadius: 14, padding: 24, width: '90%', maxWidth: 460, boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
        <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>{section === 'mail' ? 'Configuration e-mail' : 'Paramètres'}</div>
        {section !== 'mail' && (<>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#e5e7eb', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', fontWeight: 700 }}>
            {photo ? <ImageFichier chemin={photo} alt="" style={{ width: 64, height: 64, objectFit: 'cover' }} /> : '👤'}
          </div>
          <label style={{ padding: '8px 14px', border: '1px solid #d1d5db', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
            Changer la photo
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={envoyerPhoto} style={{ display: 'none' }} />
          </label>
        </div>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>Ma signature</div>
        <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 8 }}>Image (png, jpg ou webp, 1 Mo maximum), idéalement sur fond blanc. Elle est redimensionnée et placée automatiquement sur les bons que vous établissez ou validez.</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
          <div style={{ width: 160, height: 60, border: '1px dashed #d1d5db', borderRadius: 8, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', fontSize: 12, background: '#fff' }}>
            {signature ? <ImageFichier chemin={signature} alt="Signature" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /> : 'Aucune signature'}
          </div>
          <label style={{ padding: '8px 14px', border: '1px solid #d1d5db', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
            {signature ? 'Remplacer' : 'Importer'}
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={envoyerSignature} style={{ display: 'none' }} />
          </label>
        </div>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>🎨 Apparence et animations</div>
        <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 8 }}>Désactivé : aucune animation décorative. Léger : essentiel seulement. Standard : fluide et équilibré. Immersif : tous les effets. Si votre système demande de réduire les animations, le mode Léger est appliqué.</div>
        {personnalisationBloquee && <div style={{ fontSize: 12, color: '#b45309', marginBottom: 6 }}>🔒 La direction a fixé ces réglages pour l'entreprise.</div>}
        <select value={niveau} disabled={personnalisationBloquee} onChange={e => changerNiveau(e.target.value)} style={{ ...champ, marginBottom: 16 }}>
          <option value="desactive">Désactivé</option>
          <option value="leger">Léger</option>
          <option value="standard">Standard</option>
          <option value="immersif">Immersif</option>
        </select>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>Effets</div>
        {[
          ['verre', 'Glassmorphism (cartes translucides)'],
          ['compteurs', 'Compteurs animés'],
          ['transitions', 'Transitions entre les pages'],
          ['graphiques', 'Animation des graphiques'],
          ['microInteractions', 'Micro-interactions (survol, pression)'],
        ].map(([cle, libelle]) => (
          <label key={cle} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={!!options?.[cle]} onChange={e => changerOption(cle, e.target.checked)} />
            {libelle}
          </label>
        ))}
        <div style={{ marginBottom: 12 }} />
        <div style={{ fontWeight: 700, marginBottom: 6 }}>🌗 Thème</div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          {[['clair', '☀ Clair'], ['sombre', '🌙 Sombre'], ['systeme', '⚙ Système']].map(([v, libelle]) => (
            <button key={v} onClick={(e) => changerTheme(v, { x: e.clientX, y: e.clientY })}
              style={{ ...bouton, background: theme === v ? '#0369a1' : '#fff', color: theme === v ? '#fff' : '#111827', border: theme === v ? 'none' : '1px solid #d1d5db' }}>
              {libelle}
            </button>
          ))}
        </div>
        {['super_admin', 'directeur'].includes(userApp?.role) && <ReglagesApparenceAdmin />}
        <div style={{ fontWeight: 700, marginBottom: 6 }}>🔒 Mot de passe</div>
        <input type="password" autoComplete="current-password" placeholder="Mot de passe actuel" style={champ} value={mdpPwd.ancien} onChange={e => setMdpPwd({ ...mdpPwd, ancien: e.target.value })} />
        <input type="password" autoComplete="new-password" placeholder="Nouveau mot de passe (8 caractères minimum)" style={champ} value={mdpPwd.nouveau} onChange={e => setMdpPwd({ ...mdpPwd, nouveau: e.target.value })} />
        <input type="password" autoComplete="new-password" placeholder="Confirmer le nouveau mot de passe" style={champ} value={mdpPwd.confirmation} onChange={e => setMdpPwd({ ...mdpPwd, confirmation: e.target.value })} />
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
          <button disabled={occupe} onClick={changerMotDePasse} style={bouton}>Changer mon mot de passe</button>
        </div>
        </>)}
        {section === 'mail' && (<>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>✉ Messagerie (envoi des bons)</div>
        <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 14 }}>Votre compte professionnel, utilisé pour envoyer les bons aux fournisseurs. Le mot de passe est chiffré et n'est jamais réaffiché.</div>
        <label style={etiquette}>Serveur SMTP</label>
        <input style={champ} value={f.host} onChange={set('host')} placeholder="ex. smtp.mon-domaine.com" />
        <label style={etiquette}>Port</label>
        <input style={champ} value={f.port} onChange={set('port')} placeholder="587 ou 465" />
        <label style={etiquette}>Identifiant (adresse e-mail complète)</label>
        <input style={champ} value={f.user} onChange={set('user')} />
        <label style={etiquette}>Adresse d'expédition</label>
        <input style={champ} value={f.expediteur} onChange={set('expediteur')} placeholder="Par défaut : l'identifiant" />
        <label style={etiquette}>Mot de passe {configure && <span style={{ fontWeight: 400, color: '#6b7280' }}>(laisser vide pour ne pas le changer)</span>}</label>
        <input type="password" autoComplete="new-password" style={champ} value={f.pass} onChange={set('pass')} />
        </>)}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 6, flexWrap: 'wrap' }}>
          <button onClick={onClose} style={bouton}>Fermer</button>
          {section === 'mail' && configure && <button disabled={occupe} onClick={tester} style={bouton}>Envoyer un test</button>}
          {section === 'mail' && <button disabled={occupe} onClick={enregistrer} style={{ ...bouton, background: '#0369a1', color: '#fff', border: 'none' }}>Enregistrer</button>}
        </div>
      </div>
    </div>
  );
}

// Bloc repliable : le contenu (tableaux, filtres) ne s'affiche qu'à l'ouverture
function Section({ titre, badge, defaultOuvert = false, children }) {
  const [ouvert, setOuvert] = useState(defaultOuvert);
  const { effets } = useMotion();
  return (
    <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312', overflow:'hidden', marginBottom:16 }}>
      <button onClick={() => setOuvert(o => !o)} style={{ width:'100%', display:'flex', alignItems:'center', gap:10, padding:'14px 20px', background:'#fff', border:'none', borderBottom: ouvert ? '1px solid #e5e7eb' : 'none', cursor:'pointer', textAlign:'left', fontWeight:700, fontSize:14 }}>
        <span style={{ fontSize:12, color:'#6b7280' }}>{ouvert ? '▾' : '▸'}</span>
        <span>{titre}</span>
        {badge !== undefined && <span style={{ marginLeft:'auto', fontSize:12, fontWeight:600, color:'#6b7280', background:'#f3f4f6', borderRadius:12, padding:'2px 10px' }}>{badge}</span>}
      </button>
      {/* Ouverture animée (accordéon) si le niveau le permet ; sinon affichage direct */}
      <AnimatePresence initial={false}>
        {ouvert && (effets.pages ? (
          <motion.div key="contenu"
            initial={{ opacity: 0, y: -DEPLACEMENT.petit }}
            animate={{ opacity: 1, y: 0, transition: { duration: DUREES.normal, ease: COURBE } }}
            exit={{ opacity: 0, transition: { duration: DUREES.rapide } }}>
            {children}
          </motion.div>
        ) : (
          <React.Fragment key="contenu">{children}</React.Fragment>
        ))}
      </AnimatePresence>
    </div>
  );
}

// Tableau des OF : recherche, filtre par statut, tri et pages de 15 (direction, commercial, atelier AT3)
function TableauOF() {
  const PAR_PAGE = 15;
  const [recherche, setRecherche] = useState('');
  const [filtreStatut, setFiltreStatut] = useState('');
  const [tri, setTri] = useState('livraison');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], total: 0 });
  const [chargement, setChargement] = useState(true);

  // Recherche, filtre, tri et pagination faits par le serveur : seule une page est chargée
  useEffect(() => {
    let annule = false;
    setChargement(true);
    const t = setTimeout(() => {
      const params = { limit: PAR_PAGE, offset: page * PAR_PAGE, tri };
      if (recherche.trim()) params.q = recherche.trim();
      if (filtreStatut) params.statut = filtreStatut;
      axios.get(`${API}/of`, { params })
        .then(r => { if (!annule) setData({ items: r.data.items || [], total: r.data.total || 0 }); })
        .catch(() => { if (!annule) setData({ items: [], total: 0 }); })
        .finally(() => { if (!annule) setChargement(false); });
    }, 250);
    return () => { annule = true; clearTimeout(t); };
  }, [recherche, filtreStatut, tri, page]);

  const pages = Math.max(1, Math.ceil(data.total / PAR_PAGE));
  const pageCourante = Math.min(page, pages - 1);
  const champ = { padding: '7px 10px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 13, background: '#fff' };

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '10px 16px', borderBottom: '1px solid #f3f4f6', alignItems: 'center' }}>
        <AnimatedSearch
          placeholder="Rechercher un N° OF, un article, un client..."
          value={recherche}
          onChange={e => { setRecherche(e.target.value); setPage(0); }}
          style={{ ...champ, flex: '1 1 220px' }}
        />
        <select value={filtreStatut} onChange={e => { setFiltreStatut(e.target.value); setPage(0); }} style={champ}>
          <option value="">Tous les statuts</option>
          {Object.keys(LIBELLE_STATUT_OF_GLOBAL).map(s => (<option key={s} value={s}>{LIBELLE_STATUT_OF_GLOBAL[s]}</option>))}
        </select>
        <select value={tri} onChange={e => { setTri(e.target.value); setPage(0); }} style={champ}>
          <option value="livraison">Tri : livraison prévue</option>
          <option value="avancement">Tri : avancement</option>
          <option value="numero">Tri : N° OF</option>
        </select>
        <span style={{ fontSize: 12, color: '#6b7280' }}>{chargement ? 'Chargement...' : `${data.total} OF`}</span>
      </div>
      {chargement && data.items.length === 0 ? <div style={{ padding: 16, display: 'grid', gap: 10 }}>
        {[0, 1, 2].map(i => <AnimatedSkeleton key={i} hauteur={18} />)}
      </div> : !chargement && data.items.length === 0 ? <AnimatedEmptyState icone="🏭" titre={data.total === 0 && !recherche && !filtreStatut ? 'Aucun ordre de fabrication pour le moment' : 'Aucun ordre de fabrication ne correspond aux filtres'} /> :
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead><tr style={{ background: '#f0f9ff' }}>
          {['N° OF', 'Article', 'Client', 'Avancement', 'Livraison prévue', 'Statut'].map(h => (
            <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 600, color: '#0369a1', borderBottom: '2px solid #bae6fd' }}>{h}</th>
          ))}
        </tr></thead>
        <tbody>
          {data.items.map((o, i) => {
            const cible = parseFloat(o.quantite_cible) || 0;
            const prod = parseFloat(o.quantite_produite) || 0;
            const pct = pctOF(o);
            return (
              <tr key={o.id} style={{ borderBottom: '1px solid #f3f4f6', background: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                <td style={{ padding: '8px 12px', fontWeight: 700, color: '#0369a1' }}>{o.numero_of}</td>
                <td style={{ padding: '8px 12px' }}>{o.article_nom || '—'}</td>
                <td style={{ padding: '8px 12px', fontSize: 12 }}>{o.client_nom || '—'}</td>
                <td style={{ padding: '8px 12px', minWidth: 150 }}>
                  <div style={{ background: '#e5e7eb', borderRadius: 6, height: 8, overflow: 'hidden' }}><div style={{ background: '#0369a1', width: pct + '%', height: '100%' }}></div></div>
                  <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{prod.toLocaleString('fr-FR')} / {cible.toLocaleString('fr-FR')} ({pct}%)</div>
                </td>
                <td style={{ padding: '8px 12px', fontSize: 12 }}>{o.date_livraison_prevue ? new Date(o.date_livraison_prevue).toLocaleDateString('fr-FR') : '—'}</td>
                <td style={{ padding: '8px 12px', fontSize: 12 }}>{LIBELLE_STATUT_OF_GLOBAL[o.statut] || o.statut}</td>
              </tr>
            );
          })}
        </tbody>
      </table>}
      {pages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, padding: 12, borderTop: '1px solid #f3f4f6' }}>
          <button disabled={pageCourante === 0} onClick={() => setPage(pageCourante - 1)} style={{ ...champ, cursor: pageCourante === 0 ? 'default' : 'pointer' }}>◀ Précédent</button>
          <span style={{ fontSize: 12, color: '#6b7280' }}>Page {pageCourante + 1} / {pages}</span>
          <button disabled={pageCourante >= pages - 1} onClick={() => setPage(pageCourante + 1)} style={{ ...champ, cursor: pageCourante >= pages - 1 ? 'default' : 'pointer' }}>Suivant ▶</button>
        </div>
      )}
    </div>
  );
}

function DashboardCommercial() {
  const { user } = useAuth();
  const at3 = user?.role === 'commercial_at3';
  const [dfs, setDfs] = useState([]);
  const [ofs, setOfs] = useState([]);
  const [devis, setDevis] = useState([]);
  const [ncs, setNcs] = useState([]);
  const [stock, setStock] = useState({});
  const [ventes, setVentes] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/df`).catch(()=>({data:[]})),
      axios.get(`${API}/of`).catch(()=>({data:[]})),
      axios.get(`${API}/articles`).catch(()=>({data:[]})),
      axios.get(`${API}/ateliers`).catch(()=>({data:[]})),
      axios.get(`${API}/devis`).catch(()=>({data:[]})),
      axios.get(`${API}/nc`).catch(()=>({data:[]})),
      axios.get(`${API}/stock/resume`).catch(()=>({data:{}})),
      axios.get(`${API}/vente/ventes/stats/resume`).catch(()=>({data:{}})),
    ]).then(([d,o,a,at,dv,nc,sr,vs]) => {
      const tab = (x) => (Array.isArray(x) ? x : []);
      // Articles produits par l'AT3 : ids des ateliers AT3, puis des articles qui en dependent
      const idsAT3 = new Set(tab(at.data)
        .filter(x => String(x.code||'').toUpperCase()==='AT3' || String(x.parent_code||'').toUpperCase()==='AT3' || /atelier 3/i.test(x.libelle||''))
        .map(x => String(x.id)));
      const articlesAT3 = new Set(tab(a.data).filter(x => idsAT3.has(String(x.atelier_production_id))).map(x => String(x.id)));
      const garder = (liste) => (at3 ? tab(liste).filter(x => articlesAT3.has(String(x.article_id))) : tab(liste));
      setDfs(garder(d.data));
      setDevis(garder(dv.data));
      setOfs(tab(o.data));           // les OF sont deja limites a l'AT3 par le serveur pour commercial_at3
      setNcs(tab(nc.data));          // les NC sont deja limitees a l'AT3 par le serveur pour commercial_at3
      setStock(sr.data || {});
      setVentes(vs.data || {});
    }).finally(() => setLoading(false));
  }, []);

  const dfEnAttente = dfs.filter(d=>d.statut==='en_attente').length;
  const dfValidees = dfs.filter(d=>d.statut==='validee').length;
  // Avancement des OF : terminés = statut final ; en cours = tout le reste sauf annulés
  const ofTermines = ofs.filter(o=>['termine','clos'].includes(o.statut)).length;
  const ofEnCours = ofs.filter(o=>!['termine','clos','annule'].includes(o.statut)).length;
  const devisEnCours = devis.filter(d=>['brouillon','envoye'].includes(d.statut)).length;
  const ncOuvertes = ncs.filter(n=>!['clos','annule'].includes(n.statut)).length;
  const LIBELLE_STATUT_OF = {planifie:'Planifié',lance:'Lancé',en_attente_regleur:'En attente régleur',en_cours:'En cours',en_attente_operateur:'En attente opérateur',termine:'Terminé',clos:'Clôturé',annule:'Annulé'};
  const fcfa = (n) => `${parseFloat(n||0).toLocaleString('fr-FR')} FCFA`;

  const cartes = at3 ? [
    {icon:'📝',label:'DF AT3 en attente',value:dfEnAttente,color:'#d97706',bg:'#fef3c7'},
    {icon:'✅',label:'DF AT3 validées → OF',value:dfValidees,color:'#15803d',bg:'#dcfce7'},
    {icon:'🏭',label:'OF AT3 en cours',value:ofEnCours,color:'#0369a1',bg:'#e0f2fe'},
    {icon:'✅',label:'OF AT3 terminés',value:ofTermines,color:'#15803d',bg:'#dcfce7'},
    {icon:'📄',label:'Devis AT3 en cours',value:devisEnCours,color:'#1d4ed8',bg:'#dbeafe'},
    {icon:'💰',label:'CA TTC AT3 (année)',value:fcfa(ventes.ca_ttc),color:'#15803d',bg:'#dcfce7'},
    {icon:'⚠️',label:'NC AT3 ouvertes',value:ncOuvertes,color:'#dc2626',bg:'#fee2e2'},
  ] : [
    {icon:'📝',label:'DF en attente',value:dfEnAttente,color:'#d97706',bg:'#fef3c7'},
    {icon:'✅',label:'DF validées → OF',value:dfValidees,color:'#15803d',bg:'#dcfce7'},
    {icon:'🏭',label:'OF en cours',value:ofEnCours,color:'#0369a1',bg:'#e0f2fe'},
    {icon:'✅',label:'OF terminés',value:ofTermines,color:'#15803d',bg:'#dcfce7'},
    {icon:'📦',label:'Valeur stock',value:stock.valeur_totale?fcfa(stock.valeur_totale):'—',color:'#7c3aed',bg:'#f5f3ff'},
  ];

  return (
    <div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12,marginBottom:20}}>
        {cartes.map(k=>(
          <div key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
            <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginBottom:6}}><span style={{marginRight:6}}>{k.icon}</span>{k.label}</div>
            <div style={{fontSize:22,fontWeight:800,color:k.color}}>{typeof k.value==='number'?<AnimatedCounter valeur={k.value}/>:k.value}</div>
          </div>
        ))}
      </div>
      <Section titre={at3 ? "🏭 Ordres de fabrication AT3" : "🏭 Ordres de fabrication"} badge={ofs.length}><TableauOF /></Section>
      <Section titre={at3 ? "📝 Demandes de fabrication AT3" : "📝 Mes demandes de fabrication"} badge={dfs.length}>
        {loading ? <div style={{padding:20,textAlign:'center',color:'#6b7280'}}>Chargement...</div> :
        dfs.length===0 ? <AnimatedEmptyState icone="📋" titre="Aucune demande" texte="Créez la première via le menu" /> :
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
          <thead><tr style={{background:'#faf5ff'}}>
            {['N° DF','Article','Client','Quantité','Livraison','Statut','OF'].map(h=>(
              <th key={h} style={{padding:'8px 12px',textAlign:'left',fontWeight:600,color:'#7c3aed',borderBottom:'2px solid #e9d5ff'}}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {dfs.slice(0,10).map((df,i)=>(
              <tr key={df.id} style={{borderBottom:'1px solid #f3f4f6',background:i%2===0?'#fff':'#fafafa'}}>
                <td style={{padding:'8px 12px',fontWeight:700,color:'#7c3aed'}}>{df.numero_df}</td>
                <td style={{padding:'8px 12px'}}>{df.article_nom}</td>
                <td style={{padding:'8px 12px',fontSize:12}}>{df.client_nom||'—'}</td>
                <td style={{padding:'8px 12px',fontWeight:600}}>{parseFloat(df.quantite_totale_kg||df.quantite_demandee||0).toFixed(1)} kg</td>
                <td style={{padding:'8px 12px',fontSize:12}}>{df.date_livraison_souhaitee?new Date(df.date_livraison_souhaitee).toLocaleDateString('fr-FR'):'—'}</td>
                <td style={{padding:'8px 12px'}}>
                  <span style={{background:df.statut==='validee'?'#dcfce7':df.statut==='refusee'?'#fee2e2':'#fef3c7',color:df.statut==='validee'?'#15803d':df.statut==='refusee'?'#dc2626':'#d97706',padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>
                    {df.statut==='validee'?'✅ Validée':df.statut==='refusee'?'❌ Refusée':'⏳ En attente'}
                  </span>
                </td>
                <td style={{padding:'8px 12px',fontWeight:600,color:'#0369a1'}}>{df.numero_of||'—'}</td>
              </tr>
            ))}
          </tbody>
        </table>}
      </Section>
    </div>
  );
}

function DashboardAT3() {
  const { user } = useAuth();
  const [zones, setZones] = useState([]);
  const [flux, setFlux] = useState([]);
  const [trs, setTrs] = useState([]);
  const [quarantaine, setQuar] = useState([]);
  const [stock, setStock] = useState([]);
  const [cessions, setCessions] = useState([]);
  const [ofs, setOfs] = useState([]);
  useEffect(() => { axios.get(`${API}/of`).then(r=>setOfs(Array.isArray(r.data)?r.data:[])).catch(()=>{}); }, []);
  const [pannes, setPannes] = useState({});
  const charger = async () => {
    try {
      const [d1,d2,d3,d4,d5,d6] = await Promise.all([
        axios.get(`${API}/at3/dashboard`).catch(()=>({data:{zones:[],flux:[]}})),
        axios.get(`${API}/kpi/trs`).catch(()=>({data:[]})),
        axios.get(`${API}/at3/quarantaine`).catch(()=>({data:[]})),
        axios.get(`${API}/at3/stock`).catch(()=>({data:[]})),
        axios.get(`${API}/at3/cessions`).catch(()=>({data:[]})),
        axios.get(`${API}/gmao/dashboard`).catch(()=>({data:{}})),
      ]);
      setZones(d1.data?.zones||[]); setFlux(d1.data?.flux||[]);
      setTrs(d2.data||[]); setQuar(d3.data||[]);
      setStock(d4.data||[]); setCessions(d5.data||[]);
      setPannes(d6.data||{});
    } catch(e){console.error(e);}
  };
  useEffect(()=>{ charger(); const t=setInterval(charger,30000); return()=>clearInterval(t); },[]);
  const trsColor=v=>v>=85?"#15803d":v>=70?"#d97706":"#dc2626";
  const nbQuar=quarantaine.length;
  const nbStock=stock.length;
  const poidsStock=stock.reduce((s,p)=>s+parseFloat(p.poids_sacs_kg||0),0);
  const nbPannes=pannes.equipements_en_panne||0;
  const cessPending=cessions.filter(c=>c.statut==="soumis").length;
  const STATUT_OF={nouveau:{bg:"#f3f4f6",tx:"#374151",label:"Nouveau"},composition:{bg:"#dbeafe",tx:"#1d4ed8",label:"Config."},extrusion:{bg:"#fef3c7",tx:"#92400e",label:"Extrusion"},quarantaine:{bg:"#fef9c3",tx:"#854d0e",label:"Quarantaine"},impression:{bg:"#f3e8ff",tx:"#6d28d9",label:"Impression"},emballage:{bg:"#ecfdf5",tx:"#065f46",label:"Emballage"},stock_at3:{bg:"#dcfce7",tx:"#15803d",label:"Stock AT3"},cede:{bg:"#e0f2fe",tx:"#0369a1",label:"Cédé ✓"}};
  const ZONE_CFG={EXTR:{icon:"⚙",label:"Extrusion",bg:"#dbeafe",tx:"#1d4ed8"},QUAR:{icon:"⏳",label:"Quarantaine",bg:"#fef3c7",tx:"#92400e"},IMPR:{icon:"🖨",label:"Impression",bg:"#f3e8ff",tx:"#6d28d9"},EMBL:{icon:"📦",label:"Emballage",bg:"#ecfdf5",tx:"#065f46"},STKAT3:{icon:"🏗",label:"Stock AT3",bg:"#dcfce7",tx:"#15803d"}};
  const machinesEX=Array.from({length:9},(_,i)=>{const code=`EX${String(i+1).padStart(2,"0")}`;const m=trs.find(t=>(t.machine_code||"").includes(code));return{code,v:m?parseFloat(m.trs||0):null};});
  const machinesSOU=Array.from({length:5},(_,i)=>{const code=`SOU${String(i+1).padStart(2,"0")}`;const m=trs.find(t=>(t.machine_code||"").includes(code));return{code,v:m?parseFloat(m.trs||0):null};});
  return (<div>
      <Section titre="🏭 Ordres de fabrication" badge={ofs.length}><TableauOF /></Section>
    <div style={{background:"linear-gradient(135deg,#14532d,#166534)",borderRadius:14,padding:"16px 20px",marginBottom:16,color:"#fff",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <div><div style={{fontWeight:800,fontSize:17}}>🏭 Atelier 3 — Tableau de Bord</div><div style={{fontSize:12,opacity:0.8}}>{user?.prenom} {user?.nom} · {new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})}</div></div>
      <button onClick={charger} style={{background:"rgba(255,255,255,0.2)",border:"none",color:"#fff",borderRadius:8,padding:"7px 14px",cursor:"pointer",fontSize:12}}>🔄</button>
    </div>
    {(nbQuar>0||nbPannes>0||cessPending>0)&&(<div style={{background:"#fff",borderRadius:12,border:"2px solid #fecdd3",padding:"12px 16px",marginBottom:16}}><div style={{fontWeight:700,color:"#dc2626",marginBottom:8,fontSize:13}}>🚨 Actions requises</div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{nbQuar>0&&<div style={{background:"#fef3c7",borderRadius:8,padding:"8px 14px",fontSize:12,fontWeight:700,color:"#92400e"}}>⏳ {nbQuar} bobine(s) en quarantaine à valider</div>}{nbPannes>0&&<div style={{background:"#fee2e2",borderRadius:8,padding:"8px 14px",fontSize:12,fontWeight:700,color:"#dc2626"}}>🔧 {nbPannes} machine(s) en panne</div>}{cessPending>0&&<div style={{background:"#dbeafe",borderRadius:8,padding:"8px 14px",fontSize:12,fontWeight:700,color:"#1d4ed8"}}>📤 {cessPending} cession(s) en attente</div>}</div></div>)}
    <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:8,marginBottom:16}}>{Object.entries(ZONE_CFG).map(([code,cfg])=>{const z=zones.find(z=>z.code===code)||{};return(<div key={code} style={{background:cfg.bg,borderRadius:12,padding:"12px 10px",textAlign:"center"}}><div style={{fontSize:20}}>{cfg.icon}</div><div style={{fontSize:10,fontWeight:700,color:cfg.tx,margin:"4px 0"}}>{cfg.label}</div><div style={{fontSize:26,fontWeight:800,color:cfg.tx}}>{z.nb_bobines||0}</div><div style={{fontSize:10,color:cfg.tx}}>bobines</div>{z.poids_kg>0&&<div style={{fontSize:11,color:cfg.tx,fontWeight:600}}>{parseFloat(z.poids_kg).toFixed(1)} kg</div>}</div>);})}</div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:16}}>
      <div style={{background:"#fff",borderRadius:12,border:"1px solid #e5e7eb",padding:14}}><div style={{fontWeight:700,color:"#1d4ed8",marginBottom:10,fontSize:13}}>⚙ Extrudeuses (9)</div><div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:6}}>{machinesEX.map(m=>{const c=m.v===null?"#9ca3af":trsColor(m.v);return(<div key={m.code} style={{background:m.v===null?"#f9fafb":`${c}15`,border:`2px solid ${c}`,borderRadius:8,padding:"8px 4px",textAlign:"center"}}><div style={{fontSize:10,fontWeight:700}}>{m.code}</div><div style={{fontSize:18,fontWeight:800,color:c}}>{m.v!==null?`${m.v.toFixed(0)}%`:"—"}</div></div>);})}</div></div>
      <div style={{background:"#fff",borderRadius:12,border:"1px solid #e5e7eb",padding:14}}><div style={{fontWeight:700,color:"#7c3aed",marginBottom:10,fontSize:13}}>🔥 Soudeuses (5)</div><div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:6}}>{machinesSOU.map(m=>{const c=m.v===null?"#9ca3af":trsColor(m.v);return(<div key={m.code} style={{background:m.v===null?"#f9fafb":`${c}15`,border:`2px solid ${c}`,borderRadius:8,padding:"10px 4px",textAlign:"center"}}><div style={{fontSize:10,fontWeight:700}}>{m.code}</div><div style={{fontSize:20,fontWeight:800,color:c}}>{m.v!==null?`${m.v.toFixed(0)}%`:"—"}</div></div>);})}</div><div style={{marginTop:12,background:"#f0fdf4",borderRadius:10,padding:"10px 12px"}}><div style={{fontWeight:700,color:"#15803d",fontSize:12,marginBottom:6}}>🏗 Stock AT3</div><div style={{display:"flex",justifyContent:"space-between"}}><div style={{textAlign:"center"}}><div style={{fontSize:22,fontWeight:800,color:"#15803d"}}>{nbStock}</div><div style={{fontSize:10,color:"#6b7280"}}>palettes</div></div><div style={{textAlign:"center"}}><div style={{fontSize:22,fontWeight:800,color:"#15803d"}}>{poidsStock.toFixed(0)}</div><div style={{fontSize:10,color:"#6b7280"}}>kg</div></div><div style={{textAlign:"center"}}><div style={{fontSize:22,fontWeight:800,color:"#15803d"}}>{stock.reduce((s,p)=>s+(p.nb_sacs||0),0)}</div><div style={{fontSize:10,color:"#6b7280"}}>sacs</div></div></div></div></div>
    </div>
    <div style={{background:"#fff",borderRadius:12,border:"1px solid #e5e7eb",padding:16,marginBottom:16}}><div style={{fontWeight:700,color:"#14532d",marginBottom:12,fontSize:13}}>📋 OF en cours</div>{flux.length===0?(<div style={{textAlign:"center",color:"#9ca3af",padding:20}}>Aucun OF en cours</div>):(flux.map(f=>{const sc=STATUT_OF[f.at3_statut_zone]||STATUT_OF["nouveau"];const pct=f.at3_poids_cible_kg>0?Math.min(100,Math.round((f.poids_produit_kg/f.at3_poids_cible_kg)*100)):0;return(<div key={f.of_id} style={{borderBottom:"1px solid #f0fdf4",padding:"10px 0",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}><div><div style={{display:"flex",gap:8,alignItems:"center",marginBottom:4}}><span style={{fontWeight:800,color:"#14532d"}}>{f.numero_of}</span><span style={{background:sc.bg,color:sc.tx,padding:"2px 8px",borderRadius:20,fontSize:11,fontWeight:700}}>{sc.label}</span></div><div style={{fontSize:12,color:"#374151"}}>{f.article_code} — {f.article_nom}</div>{f.at3_poids_cible_kg>0&&(<div style={{marginTop:4}}><div style={{fontSize:10,color:"#6b7280"}}>{parseFloat(f.poids_produit_kg||0).toFixed(1)} / {f.at3_poids_cible_kg} kg — {pct}%</div><div style={{background:"#e5e7eb",borderRadius:10,height:5,overflow:"hidden",width:180}}><div style={{background:pct>=100?"#15803d":"#1d4ed8",width:`${pct}%`,height:"100%",borderRadius:10}}/></div></div>)}</div><div style={{fontSize:12,display:"flex",gap:12}}><span>⚙ {f.nb_bobines_total||0}</span><span>📦 {f.nb_palettes||0}</span></div></div>);}))}</div>
    {nbQuar>0&&(<div style={{background:"#fffbeb",borderRadius:12,border:"2px solid #fcd34d",padding:16}}><div style={{fontWeight:700,color:"#92400e",marginBottom:10,fontSize:13}}>⏳ Quarantaine — validation requise ({nbQuar})</div><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:8}}>{quarantaine.slice(0,6).map(b=>{const mins=Math.round(b.minutes_en_quarantaine||0);return(<div key={b.id} style={{background:"#fff",borderRadius:8,padding:"10px 12px",border:`1px solid ${mins>120?"#fca5a5":"#fcd34d"}`}}><div style={{fontWeight:700,fontSize:11,fontFamily:"monospace",color:"#92400e"}}>{b.numero_bobine}</div><div style={{fontSize:11,color:"#6b7280"}}>{b.numero_of} | {b.machine_code}</div><div style={{display:"flex",justifyContent:"space-between",marginTop:4}}><span style={{fontSize:12,fontWeight:700,color:"#15803d"}}>{parseFloat(b.poids_net_kg).toFixed(3)} kg</span><span style={{fontSize:10,color:mins>120?"#dc2626":"#9ca3af"}}>{mins>60?`${Math.floor(mins/60)}h${mins%60}m`:`${mins}min`}</span></div></div>);})}{nbQuar>6&&<div style={{background:"#fef3c7",borderRadius:8,padding:"10px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:700,color:"#92400e"}}>+{nbQuar-6} autres</div>}</div></div>)}
  </div>);
}
function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({ sessions_actives:0, trs_moyen:0, poids_net_total:0, poids_dechets_total:0, nb_tickets:0, arrets_actifs:0, alertes_rebus:[] });
  const [trs, setTrs] = useState([]);
  const [kpi, setKpi] = useState({});
  const [vueMode, setVueMode] = useState('general'); // 'general' | 'at3'
  const [dashGeneral, setDashGeneral] = useState({});
  const [machinesStatut, setMachinesStatut] = useState([]);
  const [alertes, setAlertes] = useState([]);
  const [ateliersDash, setAteliersDash] = useState([]);
  const [dossiersOuverts, setDossiersOuverts] = useState({});
  const [ofs, setOfs] = useState([]);
  useEffect(() => { axios.get(`${API}/of`).then(r=>setOfs(Array.isArray(r.data)?r.data:[])).catch(()=>{}); }, []);

  const charger = async () => {
    try {
      const [d1, d2, d3] = await Promise.all([
        axios.get(`${API}/kpi/dashboard`),
        axios.get(`${API}/kpi/trs`),
        axios.get(`${API}/kpi/rebus`).catch(()=>({data:{}})),
      ]);
      setData(d1.data || {}); setTrs(d2.data || []); setKpi(d3.data || {});
    } catch {}
    try { const {data}=await axios.get(`${API}/alertes`); setAlertes(data||[]); } catch {}
    try { const {data}=await axios.get(`${API}/ateliers`); setAteliersDash((data||[]).map(a=>({...a,icon:a.type==='production'?'🏭':a.type==='magasin'?'🏪':a.type==='qhse'?'🛡':a.type==='rh'?'👥':a.type==='mecanique'?'🔧':a.type==='technique'?'⚙':a.type==='achat'?'🛒':a.type==='vente'?'💼':a.type==='transit'?'🚛':'🏢'}))); } catch {}
    try {
      const {data}=await axios.get(`${API}/gmao/dashboard`);
      setDashGeneral(prev=>({...prev, ...data}));
    } catch {}
    try {
      const {data}=await axios.get(`${API}/rh/dashboard`);
      setDashGeneral(prev=>({...prev, effectif:data.nb_employes, conges_attente:data.conges_en_attente}));
    } catch {}
    try {
      const {data}=await axios.get(`${API}/qhse/dashboard`);
      setDashGeneral(prev=>({...prev, nc_ouvertes:data.nc_ouvertes, risques:data.risques_eleves}));
    } catch {}
    try {
      const {data}=await axios.get(`${API}/stock/resume`);
      setDashGeneral(prev=>({...prev, valeur_stock:data.valeur_totale, alertes_stock:data.nb_alertes}));
    } catch {}
  };

  useEffect(() => { charger(); const t=setInterval(charger,30000); return()=>clearInterval(t); }, []);

  const trsColor = (v) => v>=85?'#15803d':v>=70?'#d97706':'#dc2626';
  const trsLabel = (v) => v>=85?'Excellent':v>=70?'Acceptable':'Critique';

  // V2 : la direction voit uniquement son tableau de bord V2 (sans barre de postes ni bloc OF classique)
  if (interfaceV2Active() && ['super_admin','directeur'].includes(user?.role||'')) return <DashboardDirectionV2 />;

  return (
    <div className="naido-cascade">
      {['directeur','super_admin'].includes(user?.role||'') && <Section titre="🏭 Ordres de fabrication" badge={ofs.length}><TableauOF /></Section>}
{/* Navigation en dossiers ateliers */}
      {!['commercial','vente','achat','rh','qhse'].includes(user?.role||'') && (<div style={{marginBottom:20,display:'flex',gap:12,flexWrap:'wrap',alignItems:'flex-start'}}>
        {/* Vue générale */}
        <button onClick={()=>setVueMode('general')} style={{
          padding:'10px 18px',border:'2px solid',borderRadius:10,cursor:'pointer',fontSize:13,fontWeight:700,
          borderColor:vueMode==='general'?'#1d4ed8':'#e5e7eb',
          background:vueMode==='general'?'#1d4ed8':'#fff',
          color:vueMode==='general'?'#fff':'#374151'
        }}>🏭 Vue Générale</button>

        {/* Dossiers ateliers depuis DB */}
        {(ateliersDash||[]).filter(a=>!a.parent_code).map(atelier => {
          const enfants = (ateliersDash||[]).filter(e=>e.parent_code===atelier.code);
          const iconeAtelier = atelier.type==='production'?'🏭':atelier.type==='magasin'?'🏪':atelier.type==='mecanique'?'🔧':atelier.type==='qhse'?'🛡':atelier.type==='rh'?'👥':atelier.type==='achat'?'🛒':atelier.type==='vente'?'💼':atelier.type==='transit'?'🚛':'🏢';
          const estActif = vueMode===atelier.code.toLowerCase() || enfants.some(e=>vueMode===e.code.toLowerCase());
          return (
            <div key={atelier.code} style={{
              border:'2px solid',borderRadius:10,overflow:'hidden',
              borderColor:estActif?'#0369a1':'#e5e7eb',
              minWidth:120
            }}>
              {/* En-tête dossier */}
              <button onClick={()=>{setVueMode(atelier.code.toLowerCase());setDossiersOuverts(prev=>({...prev,[atelier.code]:!prev[atelier.code]}));}} style={{
                width:'100%',padding:'8px 12px',border:'none',cursor:'pointer',
                background:vueMode===atelier.code.toLowerCase()?'#0369a1':estActif?'#e0f2fe':'#f9fafb',
                color:vueMode===atelier.code.toLowerCase()?'#fff':'#374151',
                fontWeight:700,fontSize:12,textAlign:'left',display:'flex',alignItems:'center',gap:6
              }}>
                <span>{iconeAtelier}</span>
                <span>{atelier.libelle}</span>
                {enfants.length>0 && <span style={{marginLeft:'auto',fontSize:10,opacity:0.7}}>{estActif?'▾':'▸'}</span>}
              </button>
              {/* Sous-départements */}
              {enfants.length>0 && (dossiersOuverts[atelier.code] || enfants.some(e=>vueMode===e.code.toLowerCase())) && (
                <div style={{background:'#fff',borderTop:'1px solid #e5e7eb'}}>
                  {enfants.map(dep => {
                    const iconeDep = dep.code.includes('EXT')?'🔥':dep.code.includes('SOU')?'⚡':dep.code.includes('IMP')?'🖨':dep.code.includes('DEC')?'📦':dep.code.includes('MAG')?'🏪':'⚙';
                    return (
                      <button key={dep.code} onClick={()=>setVueMode(dep.code.toLowerCase())} style={{
                        width:'100%',padding:'6px 12px 6px 24px',border:'none',borderBottom:'1px solid #f3f4f6',cursor:'pointer',
                        background:vueMode===dep.code.toLowerCase()?'#dbeafe':'#fff',
                        color:vueMode===dep.code.toLowerCase()?'#1d4ed8':'#6b7280',
                        fontSize:11,fontWeight:vueMode===dep.code.toLowerCase()?700:500,textAlign:'left'
                      }}>
                        {iconeDep} {dep.libelle.replace(/AT3 — /,'')}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
        <button onClick={charger} style={{padding:'10px 12px',border:'1px solid #e5e7eb',background:'#f3f4f6',cursor:'pointer',borderRadius:10,alignSelf:'flex-start'}}>🔄</button>
      </div>)}

      {/* ══ VUE COMMERCIAL ══ */}
      {vueMode==='general' && ['commercial','commercial_at3'].includes(user?.role) && (
        <DashboardCommercial />
      )}

      {vueMode==='general' && (user?.role==='super_admin'||user?.role==='directeur') && <DashboardDirectionV2 />}
      {vueMode==='general' && user?.role!=='super_admin' && user?.role!=='directeur' && user?.role!=='commercial_at3' && <TableauPoste />}
      {/* ══ VUE GÉNÉRALE NAI ══ */}
      {vueMode==='general' && user?.role!=='commercial' && user?.role!=='commercial_at3' && (
        <div>
          {/* KPIs production */}
          <div style={{fontSize:11,fontWeight:700,color:'#6b7280',letterSpacing:1,textTransform:'uppercase',marginBottom:10}}>📊 Production temps réel</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:10,marginBottom:20}}>
            {[
              {icon:'⚙',label:'Sessions actives',nombre:Number(data.sessions_actives)||0,color:'#1d4ed8',bg:'#dbeafe'},
              {icon:'📊',label:'TRS moyen',nombre:parseFloat(data.trs_moyen||0),decimales:1,suffixe:'%',color:trsColor(data.trs_moyen||0),bg:'#f0fdf4'},
              {icon:'⚖',label:'Production nette',nombre:parseFloat(data.poids_net_total||0),decimales:1,suffixe:' kg',color:'#15803d',bg:'#dcfce7'},
              {icon:'🗑',label:'Déchets',nombre:parseFloat(data.poids_dechets_total||0),decimales:1,suffixe:' kg',color:'#d97706',bg:'#fef3c7'},
              {icon:'🔴',label:'Arrêts actifs',nombre:Number(data.arrets_actifs)||0,color:data.arrets_actifs>0?'#dc2626':'#15803d',bg:data.arrets_actifs>0?'#fee2e2':'#dcfce7'},
            ].map(k=>(
              <div key={k.label} className="naido-kpi" style={{background:k.bg,'--kpi-bg':k.bg,borderRadius:12,padding:'14px 16px'}}>
                <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginBottom:6}}><span style={{marginRight:6}}>{k.icon}</span>{k.label}</div>
                <div style={{fontSize:22,fontWeight:800,color:k.color}}><AnimatedCounter valeur={k.nombre} decimales={k.decimales||0} suffixe={k.suffixe||''}/></div>
              </div>
            ))}
          </div>

          {/* KPIs transversaux */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10,marginBottom:20}}>
            {[
              ['👥 Effectif actif', dashGeneral.effectif||'—', '#0891b2','#e0f2fe'],
              ['🏭 Machines en panne', dashGeneral.equipements_en_panne||0, dashGeneral.equipements_en_panne>0?'#dc2626':'#15803d', dashGeneral.equipements_en_panne>0?'#fee2e2':'#dcfce7'],
              ['⚠ NC ouvertes', dashGeneral.nc_ouvertes||0, dashGeneral.nc_ouvertes>0?'#d97706':'#15803d', dashGeneral.nc_ouvertes>0?'#fef3c7':'#dcfce7'],
                ['📦 Valeur stock', user?.role==='chef_atelier' ? '—' : (dashGeneral.valeur_stock ? `${parseFloat(dashGeneral.valeur_stock).toLocaleString('fr-FR')} FCFA` : '—'), '#6d28d9','#f5f3ff'],
            ].map(([label,value,color,bg])=>(
              <div key={label} className="naido-kpi" style={{background:bg,'--kpi-bg':bg,borderRadius:12,padding:'12px 14px'}}>
                <div style={{fontSize:10,color:'#6b7280',marginBottom:4}}>{label}</div>
                <div style={{fontSize:18,fontWeight:800,color}}>{value}</div>
              </div>
            ))}
          </div>

          {/* Alertes consolidées */}
          {(alertes.length > 0 || dashGeneral.nc_ouvertes > 0 || dashGeneral.equipements_en_panne > 0) && (
            <div style={{background:'#fff',borderRadius:12,border:'2px solid #fecdd3',padding:16,marginBottom:20}}>
              <div style={{fontWeight:700,color:'#dc2626',marginBottom:12,fontSize:13}}>🚨 Alertes actives</div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))',gap:8}}>
                {dashGeneral.equipements_en_panne>0&&(
                  <div style={{background:'#fee2e2',borderRadius:8,padding:'8px 12px',fontSize:12}}>
                    <strong>{dashGeneral.equipements_en_panne} machine(s) en panne</strong> — voir GMAO
                  </div>
                )}
                {dashGeneral.nc_ouvertes>0&&(
                  <div style={{background:'#fef3c7',borderRadius:8,padding:'8px 12px',fontSize:12}}>
                    <strong>{dashGeneral.nc_ouvertes} NC ouvertes</strong> — voir QHSE
                  </div>
                )}
                {dashGeneral.conges_attente>0&&(
                  <div style={{background:'#dbeafe',borderRadius:8,padding:'8px 12px',fontSize:12}}>
                    <strong>{dashGeneral.conges_attente} congé(s) en attente</strong> — voir RH
                  </div>
                )}
                {dashGeneral.alertes_stock>0&&(
                  <div style={{background:'#fee2e2',borderRadius:8,padding:'8px 12px',fontSize:12}}>
                    <strong>{dashGeneral.alertes_stock} article(s) en rupture</strong> — voir Stock
                  </div>
                )}
                {(data.alertes_rebus||[]).map((a,i)=>(
                  <div key={i} style={{background:'#fef3c7',borderRadius:8,padding:'8px 12px',fontSize:12}}>
                    ⚠ {a.machine_code} — Rebus {parseFloat(a.taux_rebus||0).toFixed(1)}%
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TRS par machine */}
          {trs.length > 0 && (
            <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:16}}>
              <div style={{fontWeight:700,color:'#1d4ed8',marginBottom:12,fontSize:13}}>📊 TRS par machine (aujourd'hui)</div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(120px,1fr))',gap:8}}>
                {trs.slice(0,12).map((m,i)=>{
                  const v = parseFloat(m.trs||0);
                  const c = trsColor(v);
                  return (
                    <div key={i} style={{background:'#f8fafc',borderRadius:10,padding:'10px 12px',border:`2px solid ${c}20`}}>
                      <div style={{fontSize:11,fontWeight:700,color:'#374151',marginBottom:4}}>{m.machine_code||m.machine}</div>
                      <div style={{fontSize:24,fontWeight:800,color:c}}>{v.toFixed(0)}%</div>
                      <div style={{fontSize:10,color:c,fontWeight:600}}>{trsLabel(v)}</div>
                      <BarreAnimee pourcent={v} couleur={c}/>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══ VUE AT3 PRODUCTION ══ */}
      {vueMode==='at3' && (
        <div>
          <div style={{fontSize:11,fontWeight:700,color:'#6b7280',letterSpacing:1,textTransform:'uppercase',marginBottom:10}}>⚙ Atelier 3 — Tableau de bord production</div>

          {/* Status extrudeuses */}
          <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:16,marginBottom:16}}>
            <div style={{fontWeight:700,color:'#1d4ed8',marginBottom:12,fontSize:13}}>🔵 9 Extrudeuses</div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(9,1fr)',gap:6}}>
              {Array.from({length:9},(_,i)=>{
                const m = (trs||[]).find(t=>(t.machine_code||'').includes(`EX${String(i+1).padStart(2,'0')}`)||
                                            (t.machine_code||'').toLowerCase().includes(`ext${i+1}`)||
                                            (t.machine||'').includes(`${i+1}`));
                const v = m ? parseFloat(m.trs||0) : null;
                const c = v===null?'#9ca3af':trsColor(v);
                return (
                  <div key={i} style={{background:v===null?'#f3f4f6':c+'20',borderRadius:8,padding:'10px 6px',textAlign:'center',border:`2px solid ${c}`}}>
                    <div style={{fontSize:10,fontWeight:700,color:'#374151'}}>EX{String(i+1).padStart(2,'0')}</div>
                    <div style={{fontSize:18,fontWeight:800,color:c}}>{v!==null?`${v.toFixed(0)}%`:'—'}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Status soudeuses */}
          <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:16,marginBottom:16}}>
            <div style={{fontWeight:700,color:'#7c3aed',marginBottom:12,fontSize:13}}>🟣 5 Soudeuses</div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:8}}>
              {Array.from({length:5},(_,i)=>{
                const m = (trs||[]).find(t=>(t.machine_code||'').includes(`SO${String(i+1).padStart(2,'0')}`)||
                                            (t.machine||'').toLowerCase().includes(`soud${i+1}`));
                const v = m ? parseFloat(m.trs||0) : null;
                const c = v===null?'#9ca3af':trsColor(v);
                return (
                  <div key={i} style={{background:v===null?'#f3f4f6':c+'20',borderRadius:8,padding:'12px 8px',textAlign:'center',border:`2px solid ${c}`}}>
                    <div style={{fontSize:11,fontWeight:700,color:'#374151'}}>SOU{String(i+1).padStart(2,'0')}</div>
                    <div style={{fontSize:22,fontWeight:800,color:c}}>{v!==null?`${v.toFixed(0)}%`:'—'}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tables manuelles + postes */}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:16}}>
            <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:16}}>
              <div style={{fontWeight:700,color:'#92400e',marginBottom:10,fontSize:13}}>🟤 3 Tables manuelles</div>
              {Array.from({length:3},(_,i)=>(
                <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 0',borderBottom:i<2?'1px solid #f3f4f6':'none'}}>
                  <span style={{fontWeight:600,fontSize:13}}>TABLE {String(i+1).padStart(2,'0')}</span>
                  <span style={{background:'#dcfce7',color:'#15803d',padding:'2px 10px',borderRadius:20,fontSize:11,fontWeight:700}}>2 opér.</span>
                </div>
              ))}
            </div>
            <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:16}}>
              <div style={{fontWeight:700,color:'#0891b2',marginBottom:10,fontSize:13}}>👥 Postes transverses</div>
              {[['Emballeurs','3'],['Technicien Régleur','1'],['Contrôleur Qualité','1'],['Chef Atelier','1']].map(([p,n])=>(
                <div key={p} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'6px 0',borderBottom:'1px solid #f3f4f6'}}>
                  <span style={{fontSize:12}}>{p}</span>
                  <span style={{background:'#dbeafe',color:'#1d4ed8',padding:'1px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>{n}</span>
                </div>
              ))}
            </div>
          </div>

          {/* KPIs AT3 */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:10}}>
            {[
              {icon:'⚙',label:'Sessions AT3',value:data.sessions_actives||0,color:'#1d4ed8',bg:'#dbeafe'},
              {icon:'📊',label:'TRS moyen AT3',value:`${parseFloat(data.trs_moyen||0).toFixed(1)}%`,color:trsColor(data.trs_moyen||0),bg:'#f0fdf4'},
              {icon:'⚖',label:'Production nette',value:`${parseFloat(data.poids_net_total||0).toFixed(1)} kg`,color:'#15803d',bg:'#dcfce7'},
              {icon:'🔴',label:'Arrêts',value:data.arrets_actifs||0,color:data.arrets_actifs>0?'#dc2626':'#15803d',bg:data.arrets_actifs>0?'#fee2e2':'#dcfce7'},
              {icon:'🏭',label:'Pannes GMAO',value:dashGeneral.equipements_en_panne||0,color:dashGeneral.equipements_en_panne>0?'#dc2626':'#15803d',bg:dashGeneral.equipements_en_panne>0?'#fee2e2':'#dcfce7'},
            ].map(k=>(
              <div key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
                <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginBottom:6}}><span style={{marginRight:6}}>{k.icon}</span>{k.label}</div>
                <div style={{fontSize:22,fontWeight:800,color:k.color}}>{typeof k.value==='number'?<AnimatedCounter valeur={k.value}/>:k.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SuiviProduction() {
  const [sessions, setSessions] = useState([]);
  useEffect(() => {
    axios.get(`${API}/sessions/actives`).then(({data}) => setSessions(data)).catch(() => {});
  }, []);
  return (
    <div>
      <h3 style={{ margin:'0 0 20px', fontSize:15, fontWeight:700, color:'#1d4ed8' }}>Sessions de production en cours</h3>
      {sessions.length === 0 ? (
        <div style={{ background:'#fff', borderRadius:14, padding:48, textAlign:'center', border:'1px solid #e5e7eb' }}>
          <div style={{ fontSize:40, marginBottom:12 }}>🏭</div>
          <p style={{ color:'#9ca3af' }}>Aucune session active en ce moment</p>
        </div>
      ) : sessions.map(s => (
        <div key={s.id} style={{ background:'#fff', borderRadius:12, padding:18, border:'1px solid #dbeafe', marginBottom:12, display:'flex', justifyContent:'space-between', flexWrap:'wrap', gap:10 }}>
          <div>
            <div style={{ fontWeight:700, fontSize:15, color:'#1d4ed8' }}>{s.numero_of}</div>
            <div style={{ fontSize:13, color:'#6b7280' }}>{s.article} · {s.machine_nom}</div>
            <div style={{ fontSize:12, color:'#9ca3af', marginTop:4 }}>Opérateur : {s.operateur_nom} · Shift : {s.shift_nom}</div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ background:s.regleur_valide ? '#dcfce7' : '#fef3c7', color:s.regleur_valide ? '#15803d' : '#92400e', padding:'4px 12px', borderRadius:20, fontSize:12, fontWeight:600 }}>
              {s.regleur_valide ? '✓ Régleur validé' : '⏳ Attente régleur'}
            </div>
            <div style={{ fontSize:11, color:'#9ca3af', marginTop:6 }}>Depuis {new Date(s.heure_debut).toLocaleTimeString('fr-FR')}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function PlanningMachines() {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [planning, setPlanning] = useState([]);
  const [machines, setMachines] = useState([]);
  const [ofs, setOfs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ of_id:'', machine_id:'', shift_id:'1', heure_debut_prevue:'06:00', duree_prevue_min:'', notes:'' });

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/planning?date=${date}`),
      axios.get(`${API}/machines`),
      axios.get(`${API}/of`),
    ]).then(([p,m,o]) => { setPlanning(p.data); setMachines(m.data); setOfs(o.data); }).catch(() => {});
  }, [date]);

  const creer = async () => {
    try {
      await axios.post(`${API}/planning`, { ...form, date_planifiee: date });
      toast.success('Planifié !');
      setShowForm(false);
      const { data } = await axios.get(`${API}/planning?date=${date}`);
      setPlanning(data);
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur'); }
  };

  const STATUT_COLOR = { planifie:'#dbeafe', en_cours:'#dcfce7', termine:'#f3f4f6', reporte:'#fef3c7' };
  const STATUT_TEXT  = { planifie:'#1d4ed8', en_cours:'#15803d', termine:'#6b7280', reporte:'#92400e' };

  return (
    <div>
      <div style={{ display:'flex', gap:10, marginBottom:20, alignItems:'center', flexWrap:'wrap' }}>
        <button onClick={async () => { const d=new Date(date); d.setDate(d.getDate()-1); setDate(d.toISOString().split('T')[0]); }}
          style={{ background:'#fff', border:'1px solid #d1d5db', padding:'8px 14px', borderRadius:8, cursor:'pointer' }}>←</button>
        <input type="date" value={date} onChange={e => setDate(e.target.value)}
          style={{ border:'1px solid #d1d5db', borderRadius:8, padding:'8px 12px', fontSize:13 }}/>
        <button onClick={async () => { const d=new Date(date); d.setDate(d.getDate()+1); setDate(d.toISOString().split('T')[0]); }}
          style={{ background:'#fff', border:'1px solid #d1d5db', padding:'8px 14px', borderRadius:8, cursor:'pointer' }}>→</button>
        <button onClick={() => setDate(new Date().toISOString().split('T')[0])}
          style={{ background:'#f0fdf4', border:'1px solid #86efac', color:'#15803d', padding:'8px 14px', borderRadius:8, cursor:'pointer', fontWeight:600, fontSize:13 }}>Aujourd'hui</button>
        <button onClick={() => setShowForm(true)} style={{ background:'#14532d', color:'#fff', border:'none', padding:'8px 16px', borderRadius:8, cursor:'pointer', fontWeight:600, marginLeft:'auto' }}>+ Planifier</button>
      </div>

      {showForm && (
        <div style={{ background:'#fff', borderRadius:14, padding:20, border:'1px solid #86efac', marginBottom:16 }}>
          <h4 style={{ margin:'0 0 14px', color:'#14532d' }}>Nouvelle planification — {date}</h4>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:10, marginBottom:12 }}>
            {[['OF','of_id','select-of'],['Machine','machine_id','select-machine'],['Shift','shift_id','select-shift'],['Heure début','heure_debut_prevue','time'],['Durée (min)','duree_prevue_min','number'],['Notes','notes','text']].map(([label,key,type]) => (
              <div key={key}>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>{label}</label>
                {type==='select-of' ? (
                  <select value={form[key]} onChange={e => setForm({...form,[key]:e.target.value})} style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:12 }}>
                    <option value="">Sélectionner...</option>
                    {ofs.map(o => <option key={o.id} value={o.id}>{o.numero_of}</option>)}
                  </select>
                ) : type==='select-machine' ? (
                  <select value={form[key]} onChange={e => setForm({...form,[key]:e.target.value})} style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:12 }}>
                    <option value="">Sélectionner...</option>
                    {machines.map(m => <option key={m.id} value={m.id}>{m.code}</option>)}
                  </select>
                ) : type==='select-shift' ? (
                  <select value={form[key]} onChange={e => setForm({...form,[key]:e.target.value})} style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:12 }}>
                    <option value="1">Matin</option><option value="2">Après-midi</option><option value="3">Nuit</option>
                  </select>
                ) : (
                  <input type={type} value={form[key]} onChange={e => setForm({...form,[key]:e.target.value})}
                    style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:12, boxSizing:'border-box' }}/>
                )}
              </div>
            ))}
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button onClick={creer} style={{ background:'#14532d', color:'#fff', border:'none', padding:'8px 20px', borderRadius:8, cursor:'pointer', fontWeight:600 }}>Créer</button>
            <button onClick={() => setShowForm(false)} style={{ background:'#f3f4f6', border:'none', padding:'8px 16px', borderRadius:8, cursor:'pointer' }}>Annuler</button>
          </div>
        </div>
      )}

      <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
        {planning.map(p => (
          <div key={p.id} style={{ background:'#fff', borderRadius:12, padding:'14px 18px', border:`2px solid ${STATUT_COLOR[p.statut_planning]||'#e5e7eb'}`, display:'flex', justifyContent:'space-between', flexWrap:'wrap', gap:8 }}>
            <div>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:4 }}>
                <span style={{ fontWeight:700 }}>{p.numero_of}</span>
                <span style={{ background:STATUT_COLOR[p.statut_planning]||'#f3f4f6', color:STATUT_TEXT[p.statut_planning]||'#374151', padding:'2px 8px', borderRadius:20, fontSize:11, fontWeight:600 }}>{p.statut_planning}</span>
                <span style={{ background:'#f3f4f6', padding:'2px 8px', borderRadius:20, fontSize:11 }}>{p.machine_code}</span>
                <span style={{ background:'#f3f4f6', padding:'2px 8px', borderRadius:20, fontSize:11 }}>{p.shift_nom}</span>
              </div>
              <div style={{ fontSize:13, color:'#6b7280' }}>{p.article_nom} · {p.client_nom}</div>
              {p.heure_debut_prevue && <div style={{ fontSize:12, color:'#9ca3af', marginTop:2 }}>Début : {p.heure_debut_prevue} · {p.duree_prevue_min} min</div>}
            </div>
            <div style={{ fontSize:13, fontWeight:700, color:'#14532d' }}>
              {p.avancement_pct > 0 && `${p.avancement_pct}%`}
            </div>
          </div>
        ))}
        {planning.length === 0 && (
          <div style={{ background:'#fff', borderRadius:14, padding:48, textAlign:'center', border:'1px solid #e5e7eb' }}>
            <div style={{ fontSize:36, marginBottom:8 }}>📅</div>
            <p style={{ color:'#9ca3af' }}>Aucune planification pour cette date</p>
          </div>
        )}
      </div>
    </div>
  );
}

function RapportsJournaliers() {
  const [rapports, setRapports] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [showForm, setShowForm] = useState(false);
  const [ateliers, setAteliers] = useState([]);
  const [ofs, setOfs] = useState([]);
  const [form, setForm] = useState({ date_rapport:new Date().toISOString().split('T')[0], atelier_id:'', shift_id:'1', of_id:'', qte_produite:'', poids_net_kg:'', poids_brut_kg:'', matiere_prevue_kg:'', matiere_reelle_kg:'', qte_dechets:'', poids_dechets_kg:'', motif_dechets:'', qte_pertes:'', poids_pertes_kg:'', motif_pertes:'', qte_rebus:'', poids_rebus_kg:'', motif_rebus:'', temps_prod_prevu_min:'480', temps_prod_reel_min:'', temps_arret_min:'', nb_operateurs:'', observations:'', problemes_rencontres:'', actions_correctives:'' });

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/rapports-journaliers?date_debut=${date}&date_fin=${date}`),
      axios.get(`${API}/ateliers`),
      axios.get(`${API}/of`),
    ]).then(([r,a,o]) => { setRapports(r.data); setAteliers(a.data); setOfs(o.data); }).catch(() => {});
  }, [date]);

  const creer = async () => {
    try {
      await axios.post(`${API}/rapports-journaliers`, form);
      toast.success('Rapport créé');
      setShowForm(false);
      const { data } = await axios.get(`${API}/rapports-journaliers?date_debut=${date}&date_fin=${date}`);
      setRapports(data);
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur'); }
  };

  const valider = async (id) => {
    try {
      await axios.put(`${API}/rapports-journaliers/${id}/valider`);
      toast.success('Rapport validé');
      const { data } = await axios.get(`${API}/rapports-journaliers?date_debut=${date}&date_fin=${date}`);
      setRapports(data);
    } catch { toast.error('Erreur'); }
  };

  const SCOLOR = { brouillon:'#f3f4f6', soumis:'#dbeafe', valide:'#dcfce7', rejete:'#fee2e2' };
  const STEXT  = { brouillon:'#374151', soumis:'#1d4ed8', valide:'#15803d', rejete:'#dc2626' };

  const inp = (label,key,type='text') => (
    <div key={key}>
      <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>{label}</label>
      <input type={type} value={form[key]} onChange={e => setForm({...form,[key]:e.target.value})}
        style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:13, boxSizing:'border-box', textAlign:type==='number'?'center':'left' }}/>
    </div>
  );

  return (
    <div>
      <div style={{ display:'flex', gap:10, marginBottom:20, alignItems:'center', flexWrap:'wrap' }}>
        <input type="date" value={date} onChange={e => setDate(e.target.value)}
          style={{ border:'1px solid #d1d5db', borderRadius:8, padding:'8px 12px', fontSize:13 }}/>
        <button onClick={() => setShowForm(true)} style={{ background:'#14532d', color:'#fff', border:'none', padding:'8px 16px', borderRadius:8, cursor:'pointer', fontWeight:600, marginLeft:'auto' }}>+ Nouveau rapport</button>
      </div>

      {/* KPI résumé */}
      {rapports.length > 0 && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))', gap:10, marginBottom:16 }}>
          {[
            ['Production nette', rapports.reduce((s,r)=>s+parseFloat(r.poids_net_kg||0),0).toFixed(1)+' kg', '#15803d','#dcfce7'],
            ['Déchets', rapports.reduce((s,r)=>s+parseFloat(r.poids_dechets_kg||0),0).toFixed(1)+' kg', '#d97706','#fef3c7'],
            ['Pertes', rapports.reduce((s,r)=>s+parseFloat(r.poids_pertes_kg||0),0).toFixed(1)+' kg', '#dc2626','#fee2e2'],
            ['TRS moyen', (rapports.length ? Math.round(rapports.reduce((s,r)=>s+parseFloat(r.trs_calcule||0),0)/rapports.length) : 0)+'%', '#0369a1','#e0f2fe'],
          ].map(([l,v,c,bg]) => (
            <div key={l} style={{ background:bg, borderRadius:10, padding:'12px 14px' }}>
              <div style={{ fontSize:11, color:'#6b7280', marginBottom:4 }}>{l}</div>
              <div style={{ fontSize:20, fontWeight:800, color:c }}>{v}</div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div style={{ background:'#fff', borderRadius:14, padding:24, border:'1px solid #86efac', marginBottom:16 }}>
          <h4 style={{ margin:'0 0 16px', color:'#14532d', fontSize:15, fontWeight:700 }}>Nouveau Rapport Journalier</h4>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:10, marginBottom:16 }}>
            {inp('Date','date_rapport','date')}
            <div>
              <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Atelier *</label>
              <select value={form.atelier_id} onChange={e => setForm({...form,atelier_id:e.target.value})} style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:13 }}>
                <option value="">Sélectionner...</option>
                {ateliers.map(a => <option key={a.id} value={a.id}>{a.libelle}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Shift</label>
              <select value={form.shift_id} onChange={e => setForm({...form,shift_id:e.target.value})} style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:13 }}>
                <option value="1">Matin</option><option value="2">Après-midi</option><option value="3">Nuit</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>OF</label>
              <select value={form.of_id} onChange={e => setForm({...form,of_id:e.target.value})} style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:13 }}>
                <option value="">Aucun</option>
                {ofs.map(o => <option key={o.id} value={o.id}>{o.numero_of}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))', gap:10, marginBottom:16 }}>
            {inp('Poids net (kg)','poids_net_kg','number')}
            {inp('Matière réelle (kg)','matiere_reelle_kg','number')}
            {inp('Poids déchets (kg)','poids_dechets_kg','number')}
            {inp('Motif déchets','motif_dechets')}
            {inp('Poids pertes (kg)','poids_pertes_kg','number')}
            {inp('Motif pertes','motif_pertes')}
            {inp('Poids rebus (kg)','poids_rebus_kg','number')}
            {inp('Temps prod. réel (min)','temps_prod_reel_min','number')}
            {inp('Temps arrêts (min)','temps_arret_min','number')}
            {inp('Nb opérateurs','nb_operateurs','number')}
          </div>
          <div style={{ display:'grid', gap:10, marginBottom:14 }}>
            {[['observations','Observations'],['problemes_rencontres','Problèmes'],['actions_correctives','Actions correctives']].map(([k,l]) => (
              <div key={k}>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>{l}</label>
                <textarea value={form[k]} onChange={e => setForm({...form,[k]:e.target.value})} rows={2}
                  style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:13, resize:'vertical', boxSizing:'border-box' }}/>
              </div>
            ))}
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button onClick={creer} style={{ background:'#14532d', color:'#fff', border:'none', padding:'10px 24px', borderRadius:10, cursor:'pointer', fontWeight:700 }}>✓ Enregistrer</button>
            <button onClick={() => setShowForm(false)} style={{ background:'#f3f4f6', border:'none', padding:'10px 16px', borderRadius:10, cursor:'pointer' }}>Annuler</button>
          </div>
        </div>
      )}

      <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312', overflow:'hidden' }}>
        <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
          <thead>
            <tr style={{ background:'#f0fdf4' }}>
              {['N° Rapport','Atelier','Prod. nette','Déchets','Pertes','TRS','Rebus','Statut','Actions'].map(h => (
                <th key={h} style={{ padding:'10px 12px', textAlign:'left', fontWeight:600, color:'#15803d', borderBottom:'2px solid #dcfce7', whiteSpace:'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rapports.map((r,i) => (
              <tr key={r.id} style={{ borderBottom:'1px solid #f0fdf4', background:i%2===0?'#fff':'#f9fefb' }}>
                <td style={{ padding:'8px 12px', fontFamily:'monospace', fontSize:11, fontWeight:700, color:'#14532d' }}>{r.numero_rapport}</td>
                <td style={{ padding:'8px 12px' }}>{r.atelier_nom}</td>
                <td style={{ padding:'8px 12px', fontWeight:700, color:'#15803d' }}>{parseFloat(r.poids_net_kg||0).toFixed(1)} kg</td>
                <td style={{ padding:'8px 12px', color:'#d97706' }}>{parseFloat(r.poids_dechets_kg||0).toFixed(1)} kg</td>
                <td style={{ padding:'8px 12px', color:'#dc2626' }}>{parseFloat(r.poids_pertes_kg||0).toFixed(1)} kg</td>
                <td style={{ padding:'8px 12px' }}><span style={{ color:parseFloat(r.trs_calcule)>=80?'#15803d':'#dc2626', fontWeight:700 }}>{r.trs_calcule}%</span></td>
                <td style={{ padding:'8px 12px' }}>{r.taux_rebus_calcule}%</td>
                <td style={{ padding:'8px 12px' }}>
                  <span style={{ background:SCOLOR[r.statut]||'#f3f4f6', color:STEXT[r.statut]||'#374151', padding:'2px 8px', borderRadius:20, fontSize:11, fontWeight:600 }}>{r.statut}</span>
                </td>
                <td style={{ padding:'8px 12px' }}>
                  {r.statut === 'soumis' && (
                    <button onClick={() => valider(r.id)} style={{ background:'#dcfce7', color:'#15803d', border:'1px solid #86efac', padding:'3px 10px', borderRadius:6, cursor:'pointer', fontSize:11, fontWeight:600 }}>✓ Valider</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rapports.length === 0 && (
          <div style={{ textAlign:'center', padding:48, color:'#9ca3af' }}>
            <div style={{ fontSize:36, marginBottom:8 }}>📊</div>
            <p>Aucun rapport pour cette date</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Listes à choix multiples (normes, allergènes) : valeurs séparées par « | »
const NORMES_ARTICLE = ['ISO 9001 (qualité)', 'ISO 14001 (environnement)', 'ISO 45001 (santé-sécurité)', 'FSSC 22000 (sécurité alimentaire)'];
const ALLERGENES_ARTICLE = ['Gluten (blé, seigle, orge, avoine)', 'Crustacés', 'Œufs', 'Poissons', 'Arachides', 'Soja', 'Lait (lactose)', 'Fruits à coque', 'Céleri', 'Moutarde', 'Sésame', 'Anhydride sulfureux / sulfites', 'Lupin', 'Mollusques'];

function ListeMultiple({ label, valeur, onChange, options, aide }) {
  const [ouvert, setOuvert] = useState(false);
  const choisis = (valeur || '').split('|').map(s => s.trim()).filter(Boolean);
  const basculer = (opt) => {
    const n = choisis.includes(opt) ? choisis.filter(x => x !== opt) : [...choisis, opt];
    onChange(n.join(' | '));
  };
  return (
    <div style={{ position:'relative' }}>
      <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>
        {label} {aide && <span style={{ fontSize:10, color:'#9ca3af', marginLeft:4 }}>{aide}</span>}
      </label>
      <button type="button" onClick={() => setOuvert(!ouvert)}
        style={{ width:'100%', textAlign:'left', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13, background:'#fff', cursor:'pointer', boxSizing:'border-box', minHeight:38 }}>
        {choisis.length ? choisis.join(', ') : <span style={{ color:'#9ca3af' }}>— Choisir —</span>} <span style={{ float:'right', color:'#6b7280' }}>▾</span>
      </button>
      {ouvert && (
        <div style={{ position:'absolute', zIndex:60, left:0, right:0, top:'100%', marginTop:4, background:'#fff', border:'1px solid #d1d5db', borderRadius:8, boxShadow:'0 8px 20px rgba(0,0,0,0.12)', maxHeight:260, overflowY:'auto', padding:6 }}>
          {options.map(o => (
            <label key={o} style={{ display:'flex', alignItems:'center', gap:8, padding:'6px 8px', cursor:'pointer', fontSize:13 }}>
              <input type="checkbox" checked={choisis.includes(o)} onChange={() => basculer(o)}/> {o}
            </label>
          ))}
          <div style={{ textAlign:'right', padding:'4px 6px' }}>
            <button type="button" onClick={() => setOuvert(false)} style={{ fontSize:12, padding:'4px 10px', borderRadius:6, border:'1px solid #d1d5db', background:'#fff', cursor:'pointer' }}>Fermer</button>
          </div>
        </div>
      )}
    </div>
  );
}

const COULEURS_ARTICLE = ['Naturel', 'Blanc', 'Noir', 'Bleu', 'Rouge', 'Vert', 'Jaune', 'Gris', 'Transparent', 'Imprimé multicolore'];

// Module Articles : vue V2 par défaut (liste), gestion avancée (classique) pour créer ou modifier
function ArticlesModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <ArticlesV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <Articles />
    </div>
  );
}

function Articles({ typeFixe = null } = {}) {
  const [articles, setArticles] = useState([]);
  const [familles, setFamilles] = useState([]);
  const [unites, setUnites] = useState([]);
  // Densité atelier 3 (paramètre admin) : sert au poids théorique affiché en direct
  const [densiteAtelier, setDensiteAtelier] = useState(0.92);
  useEffect(() => {
    axios.get(`${API}/parametres`).then(({ data }) => {
      const p = (Array.isArray(data) ? data : []).find((x) => x.cle === 'densite_atelier3');
      const v = parseFloat(String(p?.valeur ?? '').replace(',', '.'));
      if (Number.isFinite(v) && v > 0) setDensiteAtelier(v);
    }).catch(() => {});
  }, []);
  const [ateliers, setAteliers] = useState([]);
  const [matieresPremiers, setMatieresPremiers] = useState([]);
  const [groupesMp, setGroupesMp] = useState([]);
  const [search, setSearch] = useState('');
  // Articles (Produits) : par defaut seuls les produits finis ; 'tous' affiche aussi les articles divers et les matieres premieres
  const [filtreType, setFiltreType] = useState(typeFixe || 'produit_fini');
  const [showForm, setShowForm] = useState(false);
  const [detail, setDetail] = useState(null);
  const [modeEditArt, setModeEditArt] = useState(false);
  const [editArtId, setEditArtId] = useState(null);
  const { user: userArt } = useAuth();
  const estAdminArt = ['super_admin','directeur','chef_atelier'].includes(userArt?.role);
  const [composition, setComposition] = useState([]);
  const [newComp, setNewComp] = useState({ mp_id:'', quantite:'', unite_id:'', pct:'' });
  const [form, setForm] = useState({
    code:'', designation:'', famille_id:'', unite_mesure_id:'',
    type_article: typeFixe || 'produit_fini', tracabilite_type:'lot', format_lot:'LOT-YYYYMMDD-001', matieres_principales:[],
    couleur:'', longueur_mm:'', largeur_mm:'', hauteur_mm:'', epaisseur_mm:'', avec_soufflet:false, soufflet_mm:'', densite:'',
    poids_theorique_kg:'', poids_reel_kg:'', poids_mandrin_kg:'',
    cadence_theorique_kg_h:'', temps_reglage_min:'30',
    prix_achat:'0', prix_achat_ttc:'0', prix_vente:'0', prix_vente_ttc:'0', prix_cession_interne:'0', taux_tva:'18',
    stock_mini:'0', dlc_jours:'', allergenes:'', normes_iso:'',
    points_ccp: false, atelier_production_id:'',
  });

  const chargerRefs = async () => {
    try {
      const [f, u, a, grp] = await Promise.all([
        axios.get(`${API}/referentiels/familles?type=article`),
        axios.get(`${API}/referentiels/unites`),
        axios.get(`${API}/ateliers`),
        axios.get(`${API}/referentiels/groupes`),
      ]);
      setFamilles(f.data);
      setUnites(u.data);
      setAteliers(a.data);
      setGroupesMp(grp.data||[]);
    } catch {}
  };

  const chargerArticles = async () => {
    try {
      // Articles = tout SAUF matières premières (elles ont leur propre module)
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      params.append('exclure_mp', 'true');
      const { data } = await axios.get(`${API}/articles?${params}`);
      setArticles(data);
      // Charger les MP séparément pour la composition
      const { data: mp } = await axios.get(`${API}/articles?type_article=matiere_premiere`);
      setMatieresPremiers(mp);
    } catch {}
  };

  useEffect(() => { chargerRefs(); chargerArticles(); }, [search]);

  const modifierArticle = async (a) => {
    await chargerRefs();
    await chargerArticles();
    setModeEditArt(true);
    setEditArtId(a.id);
    setDetail(null);
    // Charger la composition depuis composition_article (nouvelle table)
    try {
      const { data: compoData } = await axios.get(`${API}/composition/${a.id}`);
      if (compoData && compoData.length > 0) {
        setComposition(compoData.map(l => ({
          groupe_id: l.groupe_id,
          groupe_code: l.groupe_code,
          groupe_libelle: l.groupe_libelle,
          famille_id: l.famille_id,
          famille_libelle: l.famille_libelle,
          pct: parseFloat(l.pct),
          mp_id: null, code: l.groupe_code, designation: l.groupe_libelle,
          quantite:'', unite_id:''
        })));
      } else {
        setComposition([]);
      }
    } catch { setComposition([]); }
    setForm({
      code: a.code || '',
      designation: a.designation || '',
      famille_id: a.famille_id ? String(a.famille_id) : '',
      unite_mesure_id: a.unite_mesure_id ? String(a.unite_mesure_id) : '',
      type_article: a.type_article || 'produit_fini',
      tracabilite_type: a.tracabilite_type || 'lot',
      format_lot: a.format_lot || 'LOT-YYYYMMDD-001',
      matieres_principales: a.matieres_principales || [],
      couleur: a.couleur || '',
      longueur_mm: a.longueur_mm || '',
      epaisseur_mm: a.epaisseur_mm || '',
      largeur_mm: a.largeur_mm || '',
      avec_soufflet: !!a.avec_soufflet, soufflet_mm: a.soufflet_mm || '',
      densite: a.densite ? String(parseFloat(a.densite)) : '',
      hauteur_mm: a.hauteur_mm || '',
      poids_theorique_kg: a.poids_theorique_kg || '',
      poids_reel_kg: a.poids_reel_kg || '',
      poids_mandrin_kg: a.poids_mandrin_kg || '',
      cadence_theorique_kg_h: a.cadence_theorique_kg_h || '',
      temps_reglage_min: a.temps_reglage_min || '30',
      prix_achat: a.prix_achat || '0',
      prix_vente: a.prix_vente || '0',
      prix_cession_interne: a.prix_cession_interne || '0',
      stock_mini: a.stock_mini || '0',
      taux_tva: a.taux_tva ?? 18,
      prix_achat_ttc: String(Math.round((parseFloat(a.prix_achat)||0)*(1+(parseFloat(a.taux_tva ?? 18))/100))),
      prix_vente_ttc: String(Math.round((parseFloat(a.prix_vente)||0)*(1+(parseFloat(a.taux_tva ?? 18))/100))),
      dlc_jours: a.dlc_jours || '',
      allergenes: a.allergenes || '',
      normes_iso: a.normes_iso || '',
      points_ccp: a.points_ccp || false,
      atelier_production_id: a.atelier_production_id ? String(a.atelier_production_id) : '',
    });
    setShowForm(true);
    setTimeout(() => window.scrollTo(0, 0), 100);
  };

  const ouvrirFormulaire = async () => {
    await chargerRefs();
    await chargerArticles();
    setModeEditArt(false);
    setEditArtId(null);
    setComposition([]);
    setNewComp({ groupe_id:'', pct:'' });
    setForm({ code:'', designation:'', famille_id:'', unite_mesure_id:'', type_article:'produit_fini', tracabilite_type:'lot', format_lot:'LOT-YYYYMMDD-001', matieres_principales:[], couleur:'', longueur_mm:'', largeur_mm:'', hauteur_mm:'', epaisseur_mm:'', avec_soufflet:false, soufflet_mm:'', densite:'', poids_theorique_kg:'', poids_reel_kg:'', poids_mandrin_kg:'', cadence_theorique_kg_h:'', temps_reglage_min:'30', prix_achat:'0', prix_vente:'0', prix_cession_interne:'0', stock_mini:'0', dlc_jours:'', allergenes:'', normes_iso:'', points_ccp:false, atelier_production_id:'' });
    setShowForm(true);
    setTimeout(() => document.getElementById('art-code')?.focus(), 100);
  };

  const ajouterCompo = () => {
    if (!newComp.groupe_id) return toast.error('Sélectionnez un groupe');
    if (!newComp.pct) return toast.error('Indiquez le pourcentage');
    const grp2 = groupesMp.find(g => String(g.id) === String(newComp.groupe_id));
    if (!grp2) return;
    if (composition.find(x => String(x.groupe_id) === String(newComp.groupe_id))) return toast.error('Ce groupe est déjà dans la composition');
    setComposition([...composition, { groupe_id: grp2.id, groupe_code: grp2.code, groupe_libelle: grp2.libelle, famille_id: grp2.famille_id, famille_libelle: grp2.famille_libelle, pct: parseFloat(newComp.pct), mp_id: null, code: grp2.code, designation: grp2.libelle, quantite:'', unite_id:'' }]);
    setNewComp({ groupe_id:'', pct:'' });
  };

  const totalPct = composition.reduce((s, c) => s + parseFloat(c.pct || 0), 0);

  // Densité de l'article si elle est renseignée, sinon la densité par défaut du paramètre
  const densiteDe = (f) => {
    const d = parseFloat(String(f.densite ?? '').replace(',', '.'));
    return Number.isFinite(d) && d > 0 ? d : densiteAtelier;
  };
  // Poids théorique automatique (atelier AT3) : longueur x largeur x épaisseur x densité x facteur ; avec soufflet, la largeur est augmentée du soufflet x 2
  const poidsAuto = (f) => {
    const u = unites.find((x) => String(x.id) === String(f.unite_mesure_id));
    const code = (u?.code || '').toLowerCase();
    const estDoublePli = /HOUSSE|HOUS|^SAC/i.test(`${f.designation || ''} ${f.code || ''}`.trim());
    const facteur = code === 'kg' ? 1 : (code === 'pce' || code === 'pc' || code === 'piece' || code === 'pièce') ? (estDoublePli ? 2 : 1) : null;
    const atAT3 = ateliers.find((x) => String(x.id) === String(f.atelier_production_id));
    const atelierAT3 = !!atAT3 && (/^AT3$/i.test(atAT3.code || '') || /^AT3$/i.test(atAT3.parent_code || '') || /atelier\s*3/i.test(atAT3.libelle || ''));
    const s = f.avec_soufflet ? (parseFloat(f.soufflet_mm) || 0) : 0;
    const L = parseFloat(f.longueur_mm), l = parseFloat(f.largeur_mm) + 2 * s, e = parseFloat(f.epaisseur_mm);
    return atelierAT3 && facteur && L > 0 && l > 0 && e > 0 ? Math.round((L * l * e * densiteDe(f) * facteur / 1000000) * 10000) / 10000 : null;
  };

  const sauvegarderArticle = async () => {
    if (!form.code.trim()) return toast.error('Code obligatoire');
    if (!form.designation.trim()) return toast.error('Désignation obligatoire');
    try {
      // Envoyer en JSON (pas FormData) - évite les problèmes de type
      const payload = {
        ...Object.fromEntries(
          Object.entries(form).filter(([k,v]) => !Array.isArray(v) && v !== undefined)
        ),
        composition: composition.length > 0 ? composition : [],
        points_ccp: !!form.points_ccp,
      };
      // Convertir les champs numériques
      ['longueur_mm','largeur_mm','hauteur_mm','epaisseur_mm','poids_theorique_kg','poids_reel_kg',
       'poids_mandrin_kg','cadence_theorique_kg_h','temps_reglage_min',
       'soufflet_mm','prix_achat','prix_vente','prix_cession_interne','stock_mini','dlc_jours'].forEach(k => {
        if (payload[k] === '') payload[k] = null;
        else if (payload[k] !== null && payload[k] !== undefined) payload[k] = parseFloat(payload[k]) || 0;
      });
      // Densité propre à l'article (vide = densité par défaut du paramètre)
      const densArt = form.densite ? parseFloat(String(form.densite).replace(',', '.')) : null;
      if (densArt !== null && !(densArt >= 0.5 && densArt <= 1.5)) return toast.error('Densité hors plage (0,5 à 1,5)');
      payload.densite = densArt;
      // IDs en null si vide
      ['famille_id','unite_mesure_id','atelier_production_id'].forEach(k => {
        if (payload[k] === '') payload[k] = null;
      });

      // le poids calculé affiché dans la fiche est celui qui est enregistré
      const pa = poidsAuto(form);
      if (pa !== null) payload.poids_theorique_kg = pa;
      if (!form.avec_soufflet) payload.soufflet_mm = null;

      let articleId = editArtId;
      if (modeEditArt && editArtId) {
        await axios.put(`${API}/articles/${editArtId}`, payload);
        toast.success(`✓ ${form.designation} mis à jour`);
      } else {
        const { data: newArt } = await axios.post(`${API}/articles`, payload);
        articleId = newArt.id;
        toast.success(`✓ Article ${form.code} créé`);
      }
      // Sauvegarder la composition par groupe dans composition_article
      console.log("DEBUG compo save:", articleId, JSON.stringify(composition)); console.log("DEBUG compo save:", articleId, JSON.stringify(composition)); if (articleId && composition.length > 0) {
        const lignes = composition.map((comp, i) => ({
          groupe_id: comp.groupe_id,
          famille_id: comp.famille_id,
          pct: parseFloat(comp.pct) || 0,
          ordre: i,
        }));
        await axios.put(`${API}/composition/${articleId}`, { lignes });
      }
      setShowForm(false);
      setModeEditArt(false);
      setEditArtId(null);
      chargerArticles();
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur'); }
  };

  const TYPE_C = {
    produit_fini:    { bg:'#dcfce7', tx:'#15803d', label:'Produit fini' },
    matiere_premiere:{ bg:'#dbeafe', tx:'#1d4ed8', label:'Matière première' },
    semi_fini:       { bg:'#f3e8ff', tx:'#7e22ce', label:'Semi-fini' },
    emballage:       { bg:'#fef3c7', tx:'#92400e', label:'Emballage' },
    consommable:     { bg:'#f3f4f6', tx:'#374151', label:'Consommable' },
    piece_detachee:  { bg:'#fce7f3', tx:'#9d174d', label:'Pièce détachée' },
    article_divers:  { bg:'#f3f4f6', tx:'#374151', label:'Article divers' },
  };

  // InputField global utilisé

  // SelectField global utilisé

  return (
    <div>
      {/* Barre actions */}
      <div style={{ display:'flex', gap:10, marginBottom:16, alignItems:'center' }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Code, désignation..."
          style={{ flex:1, border:'1px solid #d1d5db', borderRadius:8, padding:'9px 14px', fontSize:13 }}/>
        <button onClick={ouvrirFormulaire}
          style={{ background:'#7e22ce', color:'#fff', border:'none', padding:'9px 20px', borderRadius:8, cursor:'pointer', fontWeight:700, whiteSpace:'nowrap' }}>
          + Nouvel article
        </button>
      </div>

      {/* ══ FORMULAIRE (fenêtre par-dessus la page, sans remonter en haut) ══ */}
      {showForm && (
        <div style={{ position:'fixed', inset:0, background:'rgba(17,24,39,0.45)', zIndex:1100, display:'flex', justifyContent:'center', alignItems:'flex-start', padding:'32px 16px', overflowY:'auto' }}>
        <div style={{ background:'#fff', borderRadius:14, border:'2px solid #c4b5fd', marginBottom:20, width:'100%', maxWidth:960 }}>
          {/* Header */}
          <div style={{ background:'linear-gradient(135deg,#7e22ce,#4338ca)', padding:'14px 24px', borderRadius:'12px 12px 0 0', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <span style={{ color:'#fff', fontWeight:800, fontSize:15 }}>{modeEditArt ? '✏ Modifier Article' : '📦 Nouvel Article — Fiche Technique'}</span>
            <button onClick={() => setShowForm(false)} style={{ background:'rgba(255,255,255,0.2)', border:'none', color:'#fff', borderRadius:6, padding:'4px 12px', cursor:'pointer' }}>✕</button>
          </div>

          <div style={{ padding:24, display:'flex', flexDirection:'column', gap:20 }}>

            {/* BLOC 1 — Identification */}
            <div>
              <div style={{ fontSize:11, fontWeight:700, color:'#7e22ce', letterSpacing:1, textTransform:'uppercase', borderBottom:'2px solid #e9d5ff', paddingBottom:6, marginBottom:14 }}>
                1 · Identification
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:12 }}>
                <InputField label="Code *" value={form.code} onChange={e => setForm({...form,code:e.target.value})} placeholder="EX: SAC-50KG"/>
                <InputField label="Désignation *" value={form.designation} onChange={e => setForm({...form,designation:e.target.value})} placeholder="Sac industriel PP 50kg"/>
                <SelectField label="Famille *" value={form.famille_id} onChange={e => setForm({...form,famille_id:e.target.value})} required={true}
                  options={familles.length ? familles.map(f => ({ v:String(f.id), l:f.libelle })) : [{v:'',l:'⚠ Créez des familles dans Référentiels'}]}/>
                <SelectField label="Type article" value={form.type_article} onChange={e => setForm({...form,type_article:e.target.value})}
                  options={[
                    { v:'produit_fini', l:'Produit fini' },
                    { v:'matiere_premiere', l:'Matière première' },
                    { v:'semi_fini', l:'Semi-fini' },
                    { v:'emballage', l:'Emballage' },
                    { v:'consommable', l:'Consommable' },
                    { v:'piece_detachee', l:'Pièce détachée' },
                    { v:'article_divers', l:'Article divers' },
                  ]}/>
                <SelectField label="Unité de mesure *" value={form.unite_mesure_id} onChange={e => setForm({...form,unite_mesure_id:e.target.value})} required={true}
                  options={unites.length ? unites.map(u => ({ v:String(u.id), l:`${u.code} — ${u.libelle}` })) : [{v:'',l:'⚠ Activez des unités dans Référentiels'}]}/>
                <SelectField label="Atelier de production" value={form.atelier_production_id} onChange={e => setForm({...form,atelier_production_id:e.target.value})}
                  options={ateliers.length ? ateliers.map(a => ({ v:String(a.id), l:`${a.code} — ${a.libelle}` })) : [{v:'',l:'⚠ Créez des ateliers'}]}/>
              </div>
            </div>

            {/* BLOC 2 — Physique */}
            <div>
              <div style={{ fontSize:11, fontWeight:700, color:'#0369a1', letterSpacing:1, textTransform:'uppercase', borderBottom:'2px solid #bae6fd', paddingBottom:6, marginBottom:14 }}>
                2 · Caractéristiques physiques
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:12 }}>
                <InputField label="Longueur (mm)" value={form.longueur_mm} onChange={e => setForm({...form,longueur_mm:e.target.value})} type="number" placeholder="0"/>
                <InputField label="Largeur de devant, hors soufflets (mm)" value={form.largeur_mm} onChange={e => setForm({...form,largeur_mm:e.target.value})} type="number" placeholder="380"/>
                <InputField label="Épaisseur (mm)" value={form.epaisseur_mm} onChange={e => setForm({...form,epaisseur_mm:e.target.value})} type="number" placeholder="0.08"/>
                <label style={{ display:'flex', alignItems:'center', gap:6, fontSize:12, fontWeight:700, color:'#374151', paddingTop:22 }}>
                  <input type="checkbox" checked={!!form.avec_soufflet} onChange={e => setForm({...form,avec_soufflet:e.target.checked})}/> Avec soufflet
                </label>
                {form.avec_soufflet && <InputField label="Soufflet d'un côté (mm)" value={form.soufflet_mm} onChange={e => setForm({...form,soufflet_mm:e.target.value})} type="number" placeholder="130"/>}
                <InputField label="Densité (vide = densité par défaut)" value={form.densite} onChange={e => setForm({...form,densite:e.target.value})} type="number" placeholder={String(densiteAtelier)}/>
                {(() => {
                  // Poids théorique calculé en direct : L/100 × l/100 × e × densité × facteur (2 pièce, 1 Kg)
                  const u = unites.find((x) => String(x.id) === String(form.unite_mesure_id));
                  const code = (u?.code || '').toLowerCase();
                  // Double pli (x2) pour housses et sacs seulement, comme dans le fichier SACHERIE ; intercalaires, feuilles, gaines : x1
                  const estDoublePli = /HOUSSE|HOUS|^SAC/i.test(`${form.designation || ''} ${form.code || ''}`.trim());
                  const facteur = code === 'kg' ? 1 : (code === 'pce' || code === 'pc' || code === 'piece' || code === 'pièce') ? (estDoublePli ? 2 : 1) : null;
                  // Calcul réservé à l'atelier AT3 : pour les autres ateliers, le poids reste saisi à la main
                  const atAT3 = ateliers.find((x) => String(x.id) === String(form.atelier_production_id));
                  const atelierAT3 = !!atAT3 && (/^AT3$/i.test(atAT3.code || '') || /^AT3$/i.test(atAT3.parent_code || '') || /atelier\s*3/i.test(atAT3.libelle || ''));
                  // Avec soufflet : largeur + soufflet x 2 (ex. 38 + 13 x 2) ; sans soufflet : la largeur seule
                  const soufflet = form.avec_soufflet ? (parseFloat(form.soufflet_mm) || 0) : 0;
                  const L = parseFloat(form.longueur_mm), e = parseFloat(form.epaisseur_mm);
                  const l = parseFloat(form.largeur_mm) + 2 * soufflet;
                  // L, l, e en mm : mm x mm x mm = mm3 ; /1 000 000 donne des kg (densite g/cm3, 1 cm3 = 1 000 mm3, 1 kg = 1 000 g)
                  const calcule = atelierAT3 && facteur && L > 0 && l > 0 && e > 0 ? Math.round((L * l * e * densiteDe(form) * facteur / 1000000) * 10000) / 10000 : null;
                  return (
                    <>
                      <InputField label="Poids théorique (kg)" value={calcule !== null ? String(calcule) : form.poids_theorique_kg}
                        onChange={e => setForm({...form,poids_theorique_kg:e.target.value})} type="number" placeholder="0.000"/>
                      <div style={{ gridColumn:'1 / -1', fontSize:11, color: calcule !== null ? '#15803d' : '#6b7280', marginTop:-4, marginBottom:8 }}>
                        {calcule !== null
                          ? `Calcul : ${L} mm × ${soufflet > 0 ? `(${parseFloat(form.largeur_mm)} + 2 × ${soufflet} = ${l}) mm` : `${l} mm`} × ${e} mm × densité ${densiteDe(form)} × ${facteur} ÷ 1 000 000 = ${calcule} kg (unité ${u?.code})`
                          : atelierAT3
                            ? 'Se calcule automatiquement dès que longueur, largeur de devant, épaisseur et une unité pièce ou Kg sont renseignées. Mettez le soufflet en mm (13 cm = 130).'
                            : 'Poids saisi à la main (calcul automatique réservé à l\'atelier AT3).'}
                      </div>
                    </>
                  );
                })()}
                <InputField label="Poids MOYEN réel (kg)" value={form.poids_reel_kg} onChange={e => setForm({...form,poids_reel_kg:e.target.value})} type="number" placeholder="0.000"/>
                <InputField label="Poids mandrin (kg)" value={form.poids_mandrin_kg} onChange={e => setForm({...form,poids_mandrin_kg:e.target.value})} type="number" placeholder="0.000"/>
                <SelectField label="Couleur" value={form.couleur} onChange={e => setForm({...form,couleur:e.target.value})}
                  options={[{v:'', l:'— Choisir —'}, ...COULEURS_ARTICLE.map(c => ({ v:c, l:c }))]}/>
                <InputField label="Cadence théorique (kg/h)" value={form.cadence_theorique_kg_h} onChange={e => setForm({...form,cadence_theorique_kg_h:e.target.value})} type="number" placeholder="0"/>
                <InputField label="Temps réglage (min)" value={form.temps_reglage_min} onChange={e => setForm({...form,temps_reglage_min:e.target.value})} type="number" placeholder="30"/>
              </div>
            </div>

            {/* BLOC 3 — Commercial */}
            <div>
              <div style={{ fontSize:11, fontWeight:700, color:'#15803d', letterSpacing:1, textTransform:'uppercase', borderBottom:'2px solid #bbf7d0', paddingBottom:6, marginBottom:14 }}>
                3 · Paramètres commerciaux & stock
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:12 }}>
                {(() => {
                  const t = parseFloat(form.taux_tva) || 0;
                  const ht2ttc = (v) => String(Math.round((parseFloat(v) || 0) * (1 + t / 100)));
                  const ttc2ht = (v) => String(Math.round(((parseFloat(v) || 0) / (1 + t / 100)) * 100) / 100);
                  return (
                    <>
                      <InputField label="Prix achat HT (FCFA)" value={form.prix_achat} onChange={e => setForm({...form, prix_achat:e.target.value, prix_achat_ttc: ht2ttc(e.target.value)})} type="number" placeholder="0"/>
                      <InputField label="Prix achat TTC (FCFA)" value={form.prix_achat_ttc} onChange={e => setForm({...form, prix_achat_ttc:e.target.value, prix_achat: ttc2ht(e.target.value)})} type="number" placeholder="0"/>
                      <InputField label="Prix vente HT (FCFA)" value={form.prix_vente} onChange={e => setForm({...form, prix_vente:e.target.value, prix_vente_ttc: ht2ttc(e.target.value)})} type="number" placeholder="0"/>
                      <InputField label="Prix vente TTC (FCFA)" value={form.prix_vente_ttc} onChange={e => setForm({...form, prix_vente_ttc:e.target.value, prix_vente: ttc2ht(e.target.value)})} type="number" placeholder="0"/>
                    </>
                  );
                })()}
                <InputField label="Prix cession interne" value={form.prix_cession_interne} onChange={e => setForm({...form,prix_cession_interne:e.target.value})} type="number" placeholder="0"/>
                <InputField label="Taux TVA (%)" value={form.taux_tva} onChange={e => setForm({...form,taux_tva:e.target.value})} type="number" placeholder="18"/>
                <InputField label="Stock minimum" value={form.stock_mini} onChange={e => setForm({...form,stock_mini:e.target.value})} type="number" placeholder="0"/>
                <InputField label="DLC — Durée de vie (jours)" value={form.dlc_jours} onChange={e => setForm({...form,dlc_jours:e.target.value})} type="number" placeholder="Ex: 365 = 1 an"/>
                <ListeMultiple label="Normes / Certifications" aide="(une ou plusieurs)" valeur={form.normes_iso}
                  onChange={v => setForm({...form, normes_iso:v})} options={NORMES_ARTICLE}/>
                <ListeMultiple label="Allergènes (alimentaire)" aide="(une ou plusieurs)" valeur={form.allergenes}
                  onChange={v => setForm({...form, allergenes:v})} options={ALLERGENES_ARTICLE}/>
              </div>
              <div style={{ marginTop:12, display:'flex', alignItems:'center', gap:8 }}>
                <input type="checkbox" id="chk-ccp" checked={!!form.points_ccp}
                  onChange={e => setForm({...form, points_ccp:e.target.checked})}
                  style={{ width:16, height:16, cursor:'pointer' }}/>
                <label htmlFor="chk-ccp" style={{ fontSize:13, cursor:'pointer', color:'#374151' }}>
                  Point Critique de Contrôle (CCP) — HACCP alimentaire
                </label>
              </div>
            </div>

            {/* BLOC 4 — Composition / Nomenclature par groupe */}
            <div>
              <div style={{ fontSize:11, fontWeight:700, color:'#b45309', letterSpacing:1, textTransform:'uppercase', borderBottom:'2px solid #fde68a', paddingBottom:6, marginBottom:14 }}>
                4 · Composition par groupe de matières
              </div>
              <div style={{ background:'#fffbeb', borderRadius:10, padding:14, marginBottom:12, border:'1px solid #fde68a' }}>
                <div style={{ fontSize:12, color:'#92400e', marginBottom:10 }}>
                  Définissez les groupes de matières nécessaires et leur pourcentage dans la formule.<br/>
                  <span style={{ fontSize:11, color:'#6b7280' }}>Exemple : Résine PP 85% + Colorant 5% + Additif 10% = 100%</span>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr auto', gap:10, alignItems:'flex-end' }}>
                  <div>
                    <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Groupe de matière *</label>
                    <select value={newComp.groupe_id||''} onChange={e=>setNewComp({...newComp,groupe_id:e.target.value})}
                      style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:13 }}>
                      <option value="">-- Sélectionner un groupe --</option>
                      {groupesMp.filter(g=>!composition.find(c=>String(c.groupe_id)===String(g.id))).map(g=>(
                        <option key={g.id} value={g.id}>{g.famille_libelle} → {g.libelle}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>% dans formule *</label>
                    <input type="number" step="0.1" min="0" max="100" value={newComp.pct||''}
                      onChange={e=>setNewComp({...newComp,pct:e.target.value})}
                      placeholder="0.0" style={{ width:'100%', border:'1px solid #fcd34d', borderRadius:8, padding:'8px', fontSize:14, textAlign:'center', fontWeight:700, boxSizing:'border-box' }}/>
                  </div>
                  <button onClick={ajouterCompo}
                    style={{ background:'#b45309', color:'#fff', border:'none', padding:'9px 14px', borderRadius:8, cursor:'pointer', fontWeight:700 }}>
                    + Ajouter
                  </button>
                </div>
              </div>
              {composition.length > 0 && (
                <div style={{ border:'1px solid #fde68a', borderRadius:10, overflow:'hidden' }}>
                  <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
                    <thead>
                      <tr style={{ background:'#fef3c7' }}>
                        {['Groupe','Famille','% dans formule','Supprimer'].map(h=>(
                          <th key={h} style={{ padding:'8px 12px', textAlign:'left', fontWeight:600, color:'#92400e', borderBottom:'1px solid #fde68a' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {composition.map((comp,i)=>(
                        <tr key={i} style={{ borderBottom:'1px solid #fefce8', background:i%2===0?'#fff':'#fffdf5' }}>
                          <td style={{ padding:'8px 12px', fontWeight:700, color:'#b45309' }}>{comp.groupe_libelle||comp.designation||comp.code}</td>
                          <td style={{ padding:'8px 12px', fontSize:11, color:'#6b7280' }}>{comp.famille_libelle||'—'}</td>
                          <td style={{ padding:'8px 12px', textAlign:'center' }}>
                            <span style={{ background:'#fef3c7', color:'#92400e', padding:'2px 10px', borderRadius:20, fontWeight:700 }}>{comp.pct}%</span>
                          </td>
                          <td style={{ padding:'8px 12px' }}>
                            <button onClick={()=>setComposition(composition.filter((_,j)=>j!==i))}
                              style={{ background:'#fee2e2', color:'#dc2626', border:'none', borderRadius:6, padding:'3px 10px', cursor:'pointer', fontSize:11 }}>✕</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div style={{ padding:'10px 14px', fontSize:12, fontWeight:700,
                    background:totalPct>100?'#fee2e2':totalPct===100?'#dcfce7':'#fef3c7',
                    color:totalPct>100?'#dc2626':totalPct===100?'#15803d':'#92400e' }}>
                    Total : {totalPct.toFixed(1)}%
                    {totalPct>100&&' ⚠ Dépasse 100% !'}
                    {totalPct===100&&' ✓ Parfait'}
                    {totalPct<100&&totalPct>0&&` — manque ${(100-totalPct).toFixed(1)}%`}
                  </div>
                </div>
              )}
            </div>
            {/* Boutons finaux */}
            <div style={{ display:'flex', gap:12, paddingTop:16, borderTop:'2px solid #f3f4f6' }}>
              <button onClick={sauvegarderArticle}
                style={{ background:'#7e22ce', color:'#fff', border:'none', padding:'13px 36px', borderRadius:10, cursor:'pointer', fontWeight:800, fontSize:15 }}>
                {modeEditArt ? '✓ Enregistrer les modifications' : "✓ Créer l'article"}
              </button>
              <button onClick={() => setShowForm(false)}
                style={{ background:'#f3f4f6', color:'#374151', border:'none', padding:'13px 24px', borderRadius:10, cursor:'pointer', fontWeight:600 }}>
                Annuler
              </button>
            </div>
          </div>
        </div>
        </div>
      )}

      {/* Synthèse : compteurs calculés sur la liste chargée (aucune donnée ajoutée) */}
      {(() => {
        const nb = t => articles.filter(a => a.type_article === t).length;
        const enAlerte = articles.filter(a => parseFloat(a.stock_mini||0) > 0 && parseFloat(a.stock_total||0) <= parseFloat(a.stock_mini||0)).length;
        return (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))', gap:12, marginBottom:16 }}>
            {[
              { label:'Articles', value:articles.length, icone:'📦', fond:'#f5f3ff', couleur:'#7e22ce' },
              { label:'Produits finis', value:nb('produit_fini'), icone:'🏭', fond:'#e0f2fe', couleur:'#0369a1' },
              { label:'Matières premières', value:nb('matiere_premiere'), icone:'🧱', fond:'#dcfce7', couleur:'#15803d' },
              { label:'Stock bas', value:enAlerte, icone:'⚠', fond:enAlerte>0?'#fee2e2':'#dcfce7', couleur:enAlerte>0?'#dc2626':'#15803d' },
            ].map(k => (
              <AnimatedCard key={k.label} className="naido-kpi" style={{ background:'#fff', '--kpi-bg':'#fff', borderRadius:20, border:'1px solid #e1e7ee', boxShadow:'0 2px 10px #223a5312', padding:16 }}>
                <span className="naido-pastille" style={{ background:k.fond }}>{k.icone}</span>
                <div style={{ fontSize:11, color:'#586a7e', fontWeight:700, textTransform:'uppercase', letterSpacing:'.04em', marginTop:10 }}>{k.label}</div>
                <div style={{ fontSize:28, fontWeight:800, color:k.couleur, marginTop:4, letterSpacing:'-.03em', fontVariantNumeric:'tabular-nums' }}><AnimatedCounter valeur={k.value}/></div>
              </AnimatedCard>
            ))}
          </div>
        );
      })()}

      {/* ══ LISTE ARTICLES ══ */}
      {!typeFixe && <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
        <span style={{ fontSize:13, color:'#6b7280' }}>Afficher :</span>
        <select value={filtreType} onChange={e => setFiltreType(e.target.value)}
          style={{ padding:'6px 10px', borderRadius:8, border:'1px solid #d1d5db', fontSize:13 }}>
          <option value="produit_fini">Produits finis</option>
          <option value="article_divers">Articles divers</option>
          <option value="matiere_premiere">Matières premières</option>
          <option value="tous">Tous les articles</option>
        </select>
      </div>}
      <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee', boxShadow:'0 2px 10px #223a5312', overflow:'auto', maxHeight:'calc(100vh - 220px)' }}>
        <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13, minWidth:700 }}>
          <thead>
            <tr style={{ background:'#faf5ff' }}>
              {['Code','Désignation','Famille','Unité','Poids théo.','Cadence','Stock','Type','Atelier','Actions'].map(h => (
                <th key={h} style={{ padding:'10px 14px', textAlign:'left', fontWeight:700, color:'#7e22ce', borderBottom:'2px solid #e9d5ff', whiteSpace:'nowrap', position:'sticky', top:0, background:'#faf5ff', zIndex:2 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {articles.filter(a => typeFixe ? a.type_article === typeFixe : (filtreType === 'tous' || a.type_article === filtreType)).map((a, i) => {
              const tc = TYPE_C[a.type_article] || TYPE_C.consommable;
              return (
                <tr key={a.id}
                  onClick={() => setDetail(detail?.id === a.id ? null : a)}
                  style={{ borderBottom:'1px solid #faf5ff', background: detail?.id===a.id ? '#faf5ff' : i%2===0?'#fff':'#fdfcff', cursor:'pointer' }}>
                  <td style={{ padding:'9px 14px', fontFamily:'monospace', fontWeight:800, color:'#7e22ce', fontSize:12 }}>{a.code}</td>
                  <td style={{ padding:'9px 14px', fontWeight:500, maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{a.designation}</td>
                  <td style={{ padding:'9px 14px', color:'#6b7280', fontSize:12 }}>{a.famille_libelle||'—'}</td>
                  <td style={{ padding:'9px 14px' }}>
                    <span style={{ fontFamily:'monospace', background:'#f5f3ff', color:'#7e22ce', padding:'2px 6px', borderRadius:4, fontSize:12, fontWeight:700 }}>
                      {a.unite_code||'—'}
                    </span>
                  </td>
                  <td style={{ padding:'9px 14px', fontWeight:600 }}>{a.poids_theorique_kg ? `${a.poids_theorique_kg} kg` : '—'}</td>
                  <td style={{ padding:'9px 14px' }}>{a.cadence_theorique_kg_h ? `${a.cadence_theorique_kg_h} kg/h` : '—'}</td>
                  <td style={{ padding:'9px 14px', fontWeight:700,
                    color: parseFloat(a.stock_mini||0) > 0 && parseFloat(a.stock_total||0) <= parseFloat(a.stock_mini||0) ? '#dc2626' : '#15803d' }}>
                    {parseFloat(a.stock_total||0).toFixed(1)}
                  </td>
                  <td style={{ padding:'9px 14px' }}>
                    <span style={{ background:tc.bg, color:tc.tx, padding:'2px 8px', borderRadius:20, fontSize:11, fontWeight:600, whiteSpace:'nowrap' }}>{tc.label}</span>
                  </td>
                  <td style={{ padding:'9px 14px', color:'#6b7280', fontSize:12 }}>
                    {ateliers.find(at => String(at.id) === String(a.atelier_production_id))?.code || '—'}
                  </td>
                  <td style={{ padding:'9px 14px' }} onClick={e => e.stopPropagation()}>
                    <div style={{ display:'flex', gap:5 }}>
                      <button onClick={() => setDetail(detail?.id===a.id ? null : a)}
                        style={{ background:'#f5f3ff', color:'#7e22ce', border:'1px solid #c4b5fd', padding:'5px 10px', borderRadius:6, cursor:'pointer', fontSize:11, fontWeight:600 }}>
                        {detail?.id===a.id ? '▲' : '👁'}
                      </button>
                      {estAdminArt && <button onClick={() => modifierArticle(a)}
                        style={{ background:'#fef3c7', color:'#92400e', border:'1px solid #fde68a', padding:'5px 10px', borderRadius:6, cursor:'pointer', fontSize:11, fontWeight:700 }}>
                        ✏ Modifier
                      </button>}
                      {estAdminArt && <button onClick={async e => {
                          e.stopPropagation();
                          if (!(await confirmer('Supprimer "'+a.designation+'" ?'))) return;
                          try { await axios.delete(`${API}/articles/${a.id}`); toast.success('Supprimé'); setDetail(null); chargerArticles(); }
                          catch { toast.error('Erreur suppression'); }
                        }}
                        style={{ background:'#fee2e2', color:'#dc2626', border:'1px solid #fca5a5', padding:'5px 10px', borderRadius:6, cursor:'pointer', fontSize:11, fontWeight:600 }}>
                        ✕
                      </button>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {articles.length === 0 && (
          <div style={{ textAlign:'center', padding:56, color:'#9ca3af' }}>
            <div style={{ fontSize:40, marginBottom:12 }}>📦</div>
            <p style={{ fontWeight:600, color:'#6b7280' }}>Aucun article</p>
            <p style={{ fontSize:12 }}>Commencez par créer des <strong>Matières premières</strong>, puis vos <strong>Produits finis</strong></p>
            <button onClick={ouvrirFormulaire} style={{ background:'#7e22ce', color:'#fff', border:'none', padding:'10px 24px', borderRadius:8, cursor:'pointer', marginTop:12, fontWeight:600 }}>
              + Créer le premier article
            </button>
          </div>
        )}
      </div>

      {/* Détail au clic */}
      {detail && (
        <div style={{ background:'#fff', borderRadius:12, padding:20, border:'2px solid #c4b5fd', marginTop:12 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
            <div>
              <span style={{ fontFamily:'monospace', fontWeight:800, fontSize:16, color:'#7e22ce' }}>{detail.code}</span>
              <span style={{ marginLeft:12, fontSize:14, fontWeight:500 }}>{detail.designation}</span>
            </div>
            <button onClick={() => setDetail(null)} style={{ background:'none', border:'none', fontSize:20, cursor:'pointer', color:'#9ca3af' }}>✕</button>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(140px,1fr))', gap:10 }}>
            {[
              ['Famille', detail.famille_libelle],
              ['Type', detail.type_article?.replace(/_/g,' ')],
              ['Unité', detail.unite_code],
              ['Poids théo.', detail.poids_theorique_kg ? detail.poids_theorique_kg+' kg' : '—'],
              ['Poids réel', detail.poids_reel_kg ? detail.poids_reel_kg+' kg' : '—'],
              ['Cadence', detail.cadence_theorique_kg_h ? detail.cadence_theorique_kg_h+' kg/h' : '—'],
              ['Dimensions', detail.longueur_mm ? `${detail.longueur_mm}×${detail.largeur_mm} mm` : '—'],
              ['Couleur', detail.couleur||'—'],
              ['Matière', detail.matiere||'—'],
              ['Prix achat', detail.prix_achat ? detail.prix_achat+' FCFA' : '—'],
              ['Prix vente', detail.prix_vente ? detail.prix_vente+' FCFA' : '—'],
              ['Cession', detail.prix_cession_interne ? detail.prix_cession_interne+' FCFA' : '—'],
              ['Stock mini', detail.stock_mini||'0'],
              ['DLC', detail.dlc_jours ? detail.dlc_jours+' j' : '—'],
              ['Normes', detail.normes_iso||'—'],
              ['CCP', detail.points_ccp ? '✓ Oui' : 'Non'],
            ].map(([l, v]) => (
              <div key={l} style={{ background:'#faf5ff', borderRadius:8, padding:'8px 12px' }}>
                <div style={{ fontSize:10, color:'#9ca3af', marginBottom:2 }}>{l}</div>
                <div style={{ fontWeight:600, fontSize:13, color:'#374151' }}>{v||'—'}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


function MatieresPremières() {
  const { user: userMP } = useAuth();
  const estAdminArt = ['super_admin','directeur','chef_atelier'].includes(userMP?.role);
  const [mps, setMps] = useState([]);
  const [familles, setFamilles] = useState([]);
  const [unites, setUnites] = useState([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [detail, setDetail] = useState(null);
  const [modeEdition, setModeEdition] = useState(false);
  const [editId, setEditId] = useState(null);
  const [files, setFiles] = useState({ fiche_technique: null, fiche_securite: null, photo: null });
  const [form, setForm] = useState({
    code:'', designation:'', famille_id:'', unite_mesure_id:'',
    type_article:'matiere_premiere',
    fournisseur:'', reference_fournisseur:'',
    couleur:'', epaisseur_mm:'',
    poids_theorique_kg:'', densite:'',
    temperature_fusion:'', temperature_traitement:'',
    prix_achat:'0', devise:'FCFA',
    stock_mini:'0', stock_maxi:'', delai_appro_jours:'14',
    dlc_jours:'', dluo_jours:'',
    temperature_stockage_min:'', temperature_stockage_max:'',
    conditions_stockage:'',
    allergenes:'', points_ccp:false,
    normes_iso:'', certifications:'',
    risques_securite:'', epi_requis:'',
    tracabilite_type:'lot', format_lot:'LOT-YYYYMMDD-001',
    notes:'',
  });

  const chargerRefs = async () => {
    try {
      const [f, u] = await Promise.all([
        axios.get(`${API}/referentiels/familles?type=mp`),
        axios.get(`${API}/referentiels/unites`),
      ]);
      setFamilles(f.data);
      setUnites(u.data);
    } catch {}
  };

  const [prixMoyens, setPrixMoyens] = useState({});
  const charger = async () => {
    try {
      const [r, pm] = await Promise.all([
        axios.get(`${API}/articles?type_article=matiere_premiere${search ? `&search=${search}` : ''}`),
        axios.get(`${API}/achat/articles-prix-moyen`).catch(()=>({data:[]})),
      ]);
      setMps(r.data);
      const pmMap = {};
      (Array.isArray(pm.data)?pm.data:[]).forEach(p=>{ pmMap[p.article_id] = { prix_moyen:parseFloat(p.prix_moyen), nb:parseInt(p.nb_receptions) }; });
      setPrixMoyens(pmMap);
    } catch {}
  };

  useEffect(() => { chargerRefs(); charger(); }, [search]);

  const ouvrir = async () => {
    await chargerRefs();
    setFiles({ fiche_technique: null, fiche_securite: null, photo: null });
    setModeEdition(false);
    setEditId(null);
    setForm({ code:'', designation:'', famille_id:'', unite_mesure_id:'', type_article:'matiere_premiere', fournisseur:'', reference_fournisseur:'', couleur:'', epaisseur_mm:'', poids_theorique_kg:'', densite:'', temperature_fusion:'', temperature_traitement:'', prix_achat:'0', devise:'FCFA', stock_mini:'0', stock_maxi:'', delai_appro_jours:'14', dlc_jours:'', dluo_jours:'', temperature_stockage_min:'', temperature_stockage_max:'', conditions_stockage:'', allergenes:'', points_ccp:false, normes_iso:'', certifications:'', risques_securite:'', epi_requis:'', tracabilite_type:'lot', format_lot:'LOT-YYYYMMDD-001', notes:'' });
    setShowForm(true);
  };

  const modifierMP = async (mp) => {
    await chargerRefs();
    setFiles({ fiche_technique: null, fiche_securite: null, photo: null });
    setModeEdition(true);
    setEditId(mp.id);
    setDetail(null);
    // Remplir le formulaire avec les données existantes
    setForm({
      code: mp.code || '',
      designation: mp.designation || '',
      famille_id: mp.famille_id ? String(mp.famille_id) : '',
      unite_mesure_id: mp.unite_mesure_id ? String(mp.unite_mesure_id) : '',
      type_article: 'matiere_premiere',
      fournisseur: mp.fournisseur || '',
      reference_fournisseur: mp.reference_fournisseur || '',
      couleur: mp.couleur || '',
      epaisseur_mm: mp.epaisseur_mm || '',
      poids_theorique_kg: mp.poids_theorique_kg || '',
      densite: mp.densite || '',
      temperature_fusion: mp.temperature_fusion || '',
      temperature_traitement: mp.temperature_traitement || '',
      prix_achat: mp.prix_achat || '0',
      devise: mp.devise || 'FCFA',
      stock_mini: mp.stock_mini || '0',
      stock_maxi: mp.stock_maxi || '',
      delai_appro_jours: mp.delai_appro_jours || '14',
      dlc_jours: mp.dlc_jours || '',
      dluo_jours: mp.dluo_jours || '',
      temperature_stockage_min: mp.temperature_stockage_min || '',
      temperature_stockage_max: mp.temperature_stockage_max || '',
      conditions_stockage: mp.conditions_stockage || '',
      allergenes: mp.allergenes || '',
      points_ccp: mp.points_ccp || false,
      normes_iso: mp.normes_iso || '',
      certifications: mp.certifications || '',
      risques_securite: mp.risques_securite || '',
      epi_requis: mp.epi_requis || '',
      tracabilite_type: mp.tracabilite_type || 'lot',
      format_lot: mp.format_lot || 'LOT-YYYYMMDD-001',
      notes: mp.notes || '',
    });
    setShowForm(true);
    setTimeout(() => window.scrollTo(0, 0), 100);
  };

  const sauvegarder = async () => {
    if (!form.code.trim()) return toast.error('Code obligatoire');
    if (!form.designation.trim()) return toast.error('Désignation obligatoire');
    try {
      // JSON direct sans FormData
      const fd = {
        ...Object.fromEntries(
          Object.entries(form).filter(([k,v]) => !Array.isArray(v) && v !== undefined)
        ),
        points_ccp: !!form.points_ccp,
        composition: [],
      };
      ['poids_theorique_kg','densite','temperature_fusion','temperature_traitement',
       'prix_achat','stock_mini','stock_maxi','delai_appro_jours','dlc_jours','dluo_jours',
       'temperature_stockage_min','temperature_stockage_max'].forEach(k => {
        if (fd[k] === '') fd[k] = null;
        else if (fd[k] !== null && fd[k] !== undefined) fd[k] = parseFloat(fd[k]) || null;
      });
      ['famille_id','unite_mesure_id'].forEach(k => { if (fd[k]==='') fd[k]=null; });
      const useFormData = files.fiche_technique || files.fiche_securite || files.photo;
      let response;
      if (useFormData) {
        const formData = new FormData();
        Object.entries(fd).forEach(([k,v]) => { if(v!==null&&v!==undefined) formData.append(k,String(v)); });
        if (files.fiche_technique) formData.append('fiche_technique', files.fiche_technique);
        if (files.fiche_securite) formData.append('fiche_securite', files.fiche_securite);
        if (files.photo) formData.append('photo', files.photo);
        if (modeEdition && editId) {
          await axios.put(`${API}/articles/${editId}`, formData, { headers:{'Content-Type':'multipart/form-data'} });
        } else {
          await axios.post(`${API}/articles`, formData, { headers:{'Content-Type':'multipart/form-data'} });
        }
      } else {
        // Pas de fichier : JSON pur
        if (modeEdition && editId) {
          await axios.put(`${API}/articles/${editId}`, fd);
        } else {
          await axios.post(`${API}/articles`, fd);
        }
      }
      toast.success(modeEdition ? `✓ ${form.designation} mis à jour` : `✓ Matière première ${form.code} créée`);
      setShowForm(false);
      setModeEdition(false);
      setEditId(null);
      charger();
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur'); }
  };

  // Utilise InputField, SelectField, FileField définis globalement

  const TYPES_MP = {
    plastique:   { bg:'#dbeafe', tx:'#1d4ed8' },
    colorant:    { bg:'#fce7f3', tx:'#9d174d' },
    additif:     { bg:'#fef3c7', tx:'#92400e' },
    chimique:    { bg:'#fee2e2', tx:'#dc2626' },
    emballage:   { bg:'#f3e8ff', tx:'#7e22ce' },
    autre:       { bg:'#f3f4f6', tx:'#374151' },
  };

  return (
    <div>
      <div style={{ display:'flex', gap:10, marginBottom:16, alignItems:'center' }}>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="🔍 Code, désignation, fournisseur..."
          style={{ flex:1, border:'1px solid #d1d5db', borderRadius:8, padding:'9px 14px', fontSize:13 }}/>
        <button onClick={ouvrir}
          style={{ background:'#1d4ed8', color:'#fff', border:'none', padding:'9px 20px', borderRadius:8, cursor:'pointer', fontWeight:700, whiteSpace:'nowrap' }}>
          + Nouvelle matière première
        </button>
      </div>

      {/* ══ FORMULAIRE ══ */}
      {showForm && (
        <div style={{ background:'#fff', borderRadius:14, border:'2px solid #93c5fd', marginBottom:20 }}>
          <div style={{ background:'linear-gradient(135deg,#1d4ed8,#0369a1)', padding:'14px 24px', borderRadius:'12px 12px 0 0', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <span style={{ color:'#fff', fontWeight:800, fontSize:15 }}>{modeEdition ? '✏ Modifier Matière Première' : '🧪 Nouvelle Matière Première'}</span>
            <button onClick={() => setShowForm(false)} style={{ background:'rgba(255,255,255,0.2)', border:'none', color:'#fff', borderRadius:6, padding:'4px 12px', cursor:'pointer' }}>✕</button>
          </div>

          <div style={{ padding:24, display:'flex', flexDirection:'column', gap:20 }}>

            {/* BLOC 1 — Identification */}
            <div>
              <div style={{ fontSize:11, fontWeight:700, color:'#1d4ed8', letterSpacing:1, textTransform:'uppercase', borderBottom:'2px solid #bfdbfe', paddingBottom:6, marginBottom:14 }}>
                1 · Identification & Fournisseur
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(155px,1fr))', gap:12 }}>
                <InputField label="Code *" value={form.code} onChange={e => setForm({...form,code:e.target.value})} placeholder="MP-PP-001"/>
                <InputField label="Désignation *" value={form.designation} onChange={e => setForm({...form,designation:e.target.value})} placeholder="Granulés PP Homopolymère"/>
                <SelectField label="Famille" value={form.famille_id} onChange={e => setForm({...form,famille_id:e.target.value})}
                  options={familles.length ? familles.map(f => ({ v:String(f.id), l:f.libelle })) : [{v:'',l:'⚠ Créez des familles'}]}/>
                <SelectField label="Unité de mesure" value={form.unite_mesure_id} onChange={e => setForm({...form,unite_mesure_id:e.target.value})}
                  options={unites.length ? unites.map(u => ({ v:String(u.id), l:`${u.code} — ${u.libelle}` })) : [{v:'',l:'⚠ Activez des unités'}]}/>
                <InputField label="Fournisseur" value={form.fournisseur} onChange={e => setForm({...form,fournisseur:e.target.value})} placeholder="Nom du fournisseur"/>
                <InputField label="Réf. fournisseur" value={form.reference_fournisseur} onChange={e => setForm({...form,reference_fournisseur:e.target.value})} placeholder="REF-FOUR-001"/>
                <SelectField label="Traçabilité" value={form.tracabilite_type} onChange={e => setForm({...form,tracabilite_type:e.target.value})}
                  options={[
                    { v:'lot', l:'Par numéro de lot' },
                    { v:'serie', l:'Par numéro de série' },
                    { v:'aucune', l:'Aucune' },
                  ]}/>
                <InputField label="Format n° lot" value={form.format_lot} onChange={e => setForm({...form,format_lot:e.target.value})} placeholder="LOT-YYYYMMDD-001"/>
              </div>
            </div>

            {/* BLOC 2 — Caractéristiques techniques */}
            <div>
              <div style={{ fontSize:11, fontWeight:700, color:'#0369a1', letterSpacing:1, textTransform:'uppercase', borderBottom:'2px solid #bae6fd', paddingBottom:6, marginBottom:14 }}>
                2 · Caractéristiques techniques
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:12 }}>
                <InputField label="Couleur / Aspect" value={form.couleur} onChange={e => setForm({...form,couleur:e.target.value})} placeholder="Naturel, Blanc..."/>
                <InputField label="Densité (g/cm³)" value={form.densite} onChange={e => setForm({...form,densite:e.target.value})} type="number" placeholder="0.900"/>
                <InputField label="Poids unitaire (kg)" value={form.poids_theorique_kg} onChange={e => setForm({...form,poids_theorique_kg:e.target.value})} type="number" placeholder="0.000"/>
                <InputField label="Cadence standard (pcs/h)" value={form.cadence_heure} onChange={e => setForm({...form,cadence_heure:e.target.value})} type="number" placeholder="Ex: 500"/>
                <InputField label="Temps cycle (min)" value={form.temps_cycle_min} onChange={e => setForm({...form,temps_cycle_min:e.target.value})} type="number" placeholder="Ex: 0.12"/>
                <InputField label="Temps réglage (min)" value={form.temps_reglage_min} onChange={e => setForm({...form,temps_reglage_min:e.target.value})} type="number" placeholder="30"/>
                <InputField label="Conso MP/pièce (kg)" value={form.conso_mp_kg} onChange={e => setForm({...form,conso_mp_kg:e.target.value})} type="number" placeholder="0.000"/>
                <InputField label="Taux rebut std (%)" value={form.taux_rebut_std} onChange={e => setForm({...form,taux_rebut_std:e.target.value})} type="number" placeholder="2.0"/>
                <InputField label="Épaisseur (mm)" value={form.epaisseur_mm} onChange={e => setForm({...form,epaisseur_mm:e.target.value})} type="number" placeholder="0.00"/>
                <InputField label="Temp. fusion (°C)" value={form.temperature_fusion} onChange={e => setForm({...form,temperature_fusion:e.target.value})} type="number" placeholder="165"/>
                <InputField label="Temp. traitement (°C)" value={form.temperature_traitement} onChange={e => setForm({...form,temperature_traitement:e.target.value})} type="number" placeholder="220"/>
              </div>
            </div>

            {/* BLOC 3 — Stockage & Qualité */}
            <div>
              <div style={{ fontSize:11, fontWeight:700, color:'#15803d', letterSpacing:1, textTransform:'uppercase', borderBottom:'2px solid #bbf7d0', paddingBottom:6, marginBottom:14 }}>
                3 · Stockage, Conservation & Qualité
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))', gap:12 }}>
                <InputField label="Prix achat (FCFA/unité)" value={form.prix_achat} onChange={e => setForm({...form,prix_achat:e.target.value})} type="number" placeholder="0"/>
                <InputField label="Stock minimum" value={form.stock_mini} onChange={e => setForm({...form,stock_mini:e.target.value})} type="number" placeholder="0"/>
                <InputField label="Stock maximum" value={form.stock_maxi} onChange={e => setForm({...form,stock_maxi:e.target.value})} type="number"/>
                <InputField label="Délai appro. (jours)" value={form.delai_appro_jours} onChange={e => setForm({...form,delai_appro_jours:e.target.value})} type="number" placeholder="14"/>
                <InputField label="DLC (jours)" value={form.dlc_jours} onChange={e => setForm({...form,dlc_jours:e.target.value})} type="number" note="si périssable"/>
                <InputField label="DLUO (jours)" value={form.dluo_jours} onChange={e => setForm({...form,dluo_jours:e.target.value})} type="number" note="date limite utilisation"/>
                <InputField label="Temp. stockage min (°C)" value={form.temperature_stockage_min} onChange={e => setForm({...form,temperature_stockage_min:e.target.value})} type="number"/>
                <InputField label="Temp. stockage max (°C)" value={form.temperature_stockage_max} onChange={e => setForm({...form,temperature_stockage_max:e.target.value})} type="number"/>
              </div>
              <div style={{ marginTop:12 }}>
                <InputField label="Conditions de stockage" value={form.conditions_stockage} onChange={e => setForm({...form,conditions_stockage:e.target.value})} placeholder="À l"/>
              </div>
              <div style={{ marginTop:12, display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <InputField label="Normes / Certifications" value={form.normes_iso} onChange={e => setForm({...form,normes_iso:e.target.value})} placeholder="ISO 9001, REACH, RoHS..."/>
                <InputField label="Certifications qualité" value={form.certifications} onChange={e => setForm({...form,certifications:e.target.value})} placeholder="COA, COC, FDA..."/>
              </div>
            </div>

            {/* BLOC 4 — Sécurité (QHSE) */}
            <div>
              <div style={{ fontSize:11, fontWeight:700, color:'#dc2626', letterSpacing:1, textTransform:'uppercase', borderBottom:'2px solid #fecaca', paddingBottom:6, marginBottom:14 }}>
                4 · Sécurité & QHSE
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div>
                  <InputField label="Risques sécurité / Mentions H" value={form.risques_securite} onChange={e => setForm({...form,risques_securite:e.target.value})} placeholder="H351: Susceptible de provoquer le cancer..."/>
                </div>
                <div>
                  <InputField label="EPI requis" value={form.epi_requis} onChange={e => setForm({...form,epi_requis:e.target.value})} placeholder="Gants nitrile, lunettes, masque FFP2..."/>
                </div>
                <div>
                  <InputField label="Allergènes (alimentaire)" value={form.allergenes} onChange={e => setForm({...form,allergenes:e.target.value})} placeholder="Gluten, Lait, Arachides..."/>
                </div>
                <div style={{ display:'flex', alignItems:'center', gap:8, paddingTop:20 }}>
                  <input type="checkbox" id="chk-mp-ccp" checked={!!form.points_ccp}
                    onChange={e => setForm({...form, points_ccp:e.target.checked})}
                    style={{ width:16, height:16, cursor:'pointer' }}/>
                  <label htmlFor="chk-mp-ccp" style={{ fontSize:13, cursor:'pointer' }}>
                    Point Critique de Contrôle (CCP) — HACCP
                  </label>
                </div>
              </div>
              <div style={{ marginTop:12 }}>
                <InputField label="Notes / Observations" value={form.notes} onChange={e => setForm({...form,notes:e.target.value})} placeholder="Informations complémentaires..."/>
              </div>
            </div>

            {/* BLOC 5 — Documents */}
            <div>
              <div style={{ fontSize:11, fontWeight:700, color:'#374151', letterSpacing:1, textTransform:'uppercase', borderBottom:'2px solid #e5e7eb', paddingBottom:6, marginBottom:14 }}>
                5 · Documents techniques
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12 }}>
                <FileField label="Fiche Technique (TDS)" file={files.fiche_technique} onFile={f => setFiles({...files,fiche_technique:f})} accept=".pdf,.doc,.docx" icon="📄"/>
                <FileField label="Fiche de Sécurité (FDS/SDS)" file={files.fiche_securite} onFile={f => setFiles({...files,fiche_securite:f})} accept=".pdf,.doc,.docx" icon="⚠"/>
                <FileField label="Photo / Image" file={files.photo} onFile={f => setFiles({...files,photo:f})} accept=".jpg,.jpeg,.png,.webp" icon="🖼"/>
              </div>
              <div style={{ marginTop:10, background:'#f0fdf4', borderRadius:8, padding:'10px 14px', fontSize:12, color:'#15803d' }}>
                💡 La fiche de sécurité (FDS) est obligatoire pour les matières dangereuses — REACH, CLP. La fiche technique (TDS) contient les paramètres de mise en œuvre.
              </div>
            </div>

            {/* Boutons */}
            <div style={{ display:'flex', gap:12, paddingTop:16, borderTop:'2px solid #f3f4f6' }}>
              <button onClick={sauvegarder}
                style={{ background:'#1d4ed8', color:'#fff', border:'none', padding:'13px 36px', borderRadius:10, cursor:'pointer', fontWeight:800, fontSize:15 }}>
                {modeEdition ? '✓ Enregistrer les modifications' : '✓ Créer la matière première'}
              </button>
              <button onClick={() => setShowForm(false)}
                style={{ background:'#f3f4f6', color:'#374151', border:'none', padding:'13px 24px', borderRadius:10, cursor:'pointer', fontWeight:600 }}>
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Synthèse (compteurs calculés sur la liste chargée) */}
      {(() => {
        const enAlerte = mps.filter(m => parseFloat(m.stock_mini||0) > 0 && parseFloat(m.stock_total||0) <= parseFloat(m.stock_mini||0)).length;
        const sansPrix = mps.filter(m => !parseFloat(m.prix_achat||0)).length;
        return (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))', gap:12, marginBottom:16 }}>
            {[
              { label:'Matières premières', value:mps.length, icone:'🧱', fond:'#dbeafe', couleur:'#1d4ed8' },
              { label:'Stock bas', value:enAlerte, icone:'⚠', fond:enAlerte>0?'#fee2e2':'#dcfce7', couleur:enAlerte>0?'#dc2626':'#15803d' },
              { label:'Sans prix d’achat', value:sansPrix, icone:'💲', fond:sansPrix>0?'#fef3c7':'#dcfce7', couleur:sansPrix>0?'#d97706':'#15803d' },
            ].map(k => (
              <AnimatedCard key={k.label} className="naido-kpi" style={{ background:'#fff', '--kpi-bg':'#fff', borderRadius:20, border:'1px solid #e1e7ee', boxShadow:'0 2px 10px #223a5312', padding:16 }}>
                <span className="naido-pastille" style={{ background:k.fond }}>{k.icone}</span>
                <div style={{ fontSize:11, color:'#586a7e', fontWeight:700, textTransform:'uppercase', letterSpacing:'.04em', marginTop:10 }}>{k.label}</div>
                <div style={{ fontSize:28, fontWeight:800, color:k.couleur, marginTop:4, letterSpacing:'-.03em', fontVariantNumeric:'tabular-nums' }}><AnimatedCounter valeur={k.value}/></div>
              </AnimatedCard>
            ))}
          </div>
        );
      })()}

      {/* ══ LISTE MATIÈRES ══ */}
      <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee', boxShadow:'0 2px 10px #223a5312', overflow:'auto' }}>
        <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13, minWidth:700 }}>
          <thead>
            <tr style={{ background:'#eff6ff' }}>
              {['Code','Désignation','Groupe MP','Fournisseur','Unité','Stock','Stock mini','Stock maxi','Prix achat','Prix moyen','Actions'].map(h => (
                <th key={h} style={{ padding:'10px 14px', textAlign:'left', fontWeight:700, color:'#1d4ed8', borderBottom:'2px solid #bfdbfe', whiteSpace:'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {mps.map((m, i) => (
              <tr key={m.id}
                style={{ borderBottom:'1px solid #eff6ff', background: detail?.id===m.id ? '#eff6ff' : i%2===0?'#fff':'#f8faff', cursor:'pointer' }}
                onClick={() => setDetail(detail?.id === m.id ? null : m)}>
                <td style={{ padding:'9px 14px', fontFamily:'monospace', fontWeight:800, color:'#1d4ed8', fontSize:12 }}>{m.code}</td>
                <td style={{ padding:'9px 14px', fontWeight:500 }}>{m.designation}</td>
                <td style={{ padding:'9px 14px' }}>
                  {m.famille_libelle ? (
                    <span style={{ background:'#fef3c7', color:'#92400e', padding:'2px 8px', borderRadius:20, fontSize:11, fontWeight:700 }}>
                      {m.famille_libelle}
                    </span>
                  ) : <span style={{ color:'#dc2626', fontSize:11 }}>⚠ Sans groupe</span>}
                </td>
                <td style={{ padding:'9px 14px', color:'#6b7280', fontSize:12 }}>{m.fournisseur||'—'}</td>
                <td style={{ padding:'9px 14px' }}>
                  <span style={{ fontFamily:'monospace', background:'#dbeafe', color:'#1d4ed8', padding:'2px 6px', borderRadius:4, fontSize:12, fontWeight:700 }}>
                    {m.unite_code||'—'}
                  </span>
                </td>
                <td style={{ padding:'9px 14px', fontWeight:700,
                  color: parseFloat(m.stock_mini||0) > 0 && parseFloat(m.stock_total||0) <= parseFloat(m.stock_mini||0) ? '#dc2626' : '#15803d' }}>
                  {parseFloat(m.stock_total||0).toFixed(1)}
                </td>
                <td style={{ padding:'9px 14px', color:'#6b7280', fontSize:12 }}>{m.stock_mini||0}</td>
                <td style={{ padding:'9px 14px', color:'#6b7280', fontSize:12 }}>{m.stock_maxi||'—'}</td>
                <td style={{ padding:'9px 14px', color:'#6b7280', fontSize:12 }}>{m.prix_achat?parseFloat(m.prix_achat).toLocaleString('fr-FR')+' FCFA':'—'}</td>
                <td style={{ padding:'9px 14px', color:'#6b7280', fontSize:12 }}>{prixMoyens[m.id]?`${prixMoyens[m.id].prix_moyen.toLocaleString('fr-FR')} FCFA`:'—'}</td>
                <td style={{ padding:'9px 14px' }}>
                  <div style={{ display:'flex', gap:4 }}>
                    {m.fiche_technique_path && (
                      <a href="#"
                        onClick={e => { e.preventDefault(); e.stopPropagation(); ouvrirFichier(m.fiche_technique_path); }}
                        style={{ background:'#dbeafe', color:'#1d4ed8', padding:'2px 8px', borderRadius:6, fontSize:11, textDecoration:'none', fontWeight:600 }}>
                        📄 TDS
                      </a>
                    )}
                    {m.fiche_securite_path && (
                      <a href="#"
                        onClick={e => { e.preventDefault(); e.stopPropagation(); ouvrirFichier(m.fiche_securite_path); }}
                        style={{ background:'#fee2e2', color:'#dc2626', padding:'2px 8px', borderRadius:6, fontSize:11, textDecoration:'none', fontWeight:600 }}>
                        ⚠ FDS
                      </a>
                    )}
                  </div>
                </td>
                <td style={{ padding:'9px 14px' }}>
                  <div style={{ display:'flex', gap:6 }}>
                    <button onClick={e => { e.stopPropagation(); setDetail(detail?.id===m.id ? null : m); }}
                      style={{ background:'#dbeafe', color:'#1d4ed8', border:'none', padding:'4px 10px', borderRadius:6, cursor:'pointer', fontSize:11, fontWeight:600 }}>
                      {detail?.id===m.id ? '▲ Fermer' : '▼ Voir'}
                    </button>
                    {estAdminArt && <button onClick={e => { e.stopPropagation(); modifierMP(m); }}
                      style={{ background:'#fef3c7', color:'#92400e', border:'none', padding:'4px 10px', borderRadius:6, cursor:'pointer', fontSize:11, fontWeight:600 }}>
                      ✏ Modifier
                    </button>}
                    {estAdminArt && <button onClick={async e => {
                        e.stopPropagation();
                        if (!(await confirmer('Supprimer "'+m.designation+'" ?'))) return;
                        try { await axios.delete(`${API}/articles/${m.id}`); toast.success('Supprimé'); setDetail(null); charger(); }
                        catch { toast.error('Erreur suppression'); }
                      }}
                      style={{ background:'#fee2e2', color:'#dc2626', border:'none', padding:'4px 10px', borderRadius:6, cursor:'pointer', fontSize:11, fontWeight:600 }}>
                      ✕ Suppr.
                    </button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {mps.length === 0 && (
          <div style={{ textAlign:'center', padding:56, color:'#9ca3af' }}>
            <div style={{ fontSize:40, marginBottom:12 }}>🧪</div>
            <p style={{ fontWeight:600, color:'#6b7280' }}>Aucune matière première</p>
            <p style={{ fontSize:12 }}>Créez vos matières premières : granulés, colorants, additifs, emballages...</p>
            <button onClick={ouvrir} style={{ background:'#1d4ed8', color:'#fff', border:'none', padding:'10px 24px', borderRadius:8, cursor:'pointer', marginTop:12, fontWeight:600 }}>
              + Créer la première
            </button>
          </div>
        )}
      </div>

      {/* Détail matière */}
      {detail && (
        <div style={{ background:'#fff', borderRadius:12, padding:20, border:'2px solid #93c5fd', marginTop:12 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
            <div>
              <span style={{ fontFamily:'monospace', fontWeight:800, fontSize:16, color:'#1d4ed8' }}>{detail.code}</span>
              <span style={{ marginLeft:12, fontSize:14, fontWeight:500 }}>{detail.designation}</span>
            </div>
            <button onClick={() => setDetail(null)} style={{ background:'none', border:'none', fontSize:20, cursor:'pointer', color:'#9ca3af' }}>✕</button>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(140px,1fr))', gap:10, marginBottom:14 }}>
            {[
              ['Fournisseur', detail.fournisseur],
              ['Réf. fournisseur', detail.reference_fournisseur],
              ['Unité', detail.unite_code],
              ['Densité', detail.densite ? detail.densite+' g/cm³' : null],
              ['Poids unitaire', detail.poids_theorique_kg ? detail.poids_theorique_kg+' kg' : null],
              ['Temp. fusion', detail.temperature_fusion ? detail.temperature_fusion+'°C' : null],
              ['Temp. traitement', detail.temperature_traitement ? detail.temperature_traitement+'°C' : null],
              ['Couleur', detail.couleur],
              ['Prix achat', detail.prix_achat ? detail.prix_achat+' FCFA' : null],
              ['Prix moyen (receptions)', prixMoyens[detail.id] ? prixMoyens[detail.id].prix_moyen.toLocaleString('fr-FR')+' FCFA' : null],
              ['Stock mini', detail.stock_mini||'0'],
              ['Stock maxi', detail.stock_maxi||null],
              ['Délai appro.', detail.delai_appro_jours ? detail.delai_appro_jours+' j' : null],
              ['DLC', detail.dlc_jours ? detail.dlc_jours+' j' : null],
              ['Temp. stockage', detail.temperature_stockage_min ? `${detail.temperature_stockage_min}→${detail.temperature_stockage_max}°C` : null],
              ['Normes', detail.normes_iso],
              ['Certifications', detail.certifications],
              ['EPI requis', detail.epi_requis],
              ['CCP HACCP', detail.points_ccp ? '✓ Oui' : 'Non'],
              ['Traçabilité', detail.tracabilite_type],
            ].filter(([,v]) => v).map(([l, v]) => (
              <div key={l} style={{ background:'#eff6ff', borderRadius:8, padding:'8px 12px' }}>
                <div style={{ fontSize:10, color:'#93c5fd', marginBottom:2 }}>{l}</div>
                <div style={{ fontWeight:600, fontSize:12, color:'#1d4ed8' }}>{v}</div>
              </div>
            ))}
          </div>
          {detail.risques_securite && (
            <div style={{ background:'#fef2f2', borderRadius:8, padding:'10px 14px', fontSize:12, color:'#dc2626', marginBottom:10 }}>
              <strong>⚠ Risques sécurité :</strong> {detail.risques_securite}
            </div>
          )}
          {detail.conditions_stockage && (
            <div style={{ background:'#f0fdf4', borderRadius:8, padding:'10px 14px', fontSize:12, color:'#15803d' }}>
              <strong>📦 Conditions stockage :</strong> {detail.conditions_stockage}
            </div>
          )}
        </div>
      )}
    </div>
  );
}


function BonsCession() {
  const [bons, setBons] = useState([]);
  const [ateliers, setAteliers] = useState([]);
  const [articles, setArticles] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [detail, setDetail] = useState(null);
  const [filtreStatut, setFiltreStatut] = useState('');
  const [lignes, setLignes] = useState([{ article_id:'', designation:'', qte_prevue:'', unite_id:'', poids_theorique_kg:'', notes:'' }]);
  const [form, setForm] = useState({
    type_mouvement:'cession_interne',
    atelier_source_id:'', atelier_dest_id:'',
    date_mouvement: new Date().toISOString().split('T')[0],
    demandeur:'', destinataire:'', motif:'', notes:''
  });

  const TYPE_LABELS = {
    cession_interne: '🔄 Cession interne',
    retour_production: '↩ Retour production',
    transfert_mp: '📦 Transfert MP',
    livraison_interne: '🚚 Livraison interne',
  };

  const STATUT_COLORS = {
    brouillon:   { bg:'#f3f4f6', tx:'#6b7280' },
    valide:      { bg:'#dcfce7', tx:'#15803d' },
    receptionne: { bg:'#dbeafe', tx:'#1d4ed8' },
    annule:      { bg:'#fee2e2', tx:'#dc2626' },
  };

  const charger = async () => {
    try {
      const [m, a, arts] = await Promise.all([
        axios.get(`${API}/mouvements${filtreStatut ? `?statut=${filtreStatut}` : ''}`),
        axios.get(`${API}/ateliers`),
        axios.get(`${API}/articles`),
      ]);
      setBons(m.data); setAteliers(a.data); setArticles(arts.data);
    } catch {}
  };

  useEffect(() => { charger(); }, [filtreStatut]);

  const creer = async () => {
    const lignesValides = lignes.filter(l => l.article_id && l.qte_prevue);
    if (!lignesValides.length) return toast.error('Ajoutez au moins une ligne');
    if (!form.atelier_source_id || !form.atelier_dest_id) return toast.error('Source et destination requises');
    try {
      await axios.post(`${API}/mouvements`, { ...form, lignes: lignesValides });
      toast.success('Bon de cession créé');
      setShowForm(false);
      setLignes([{ article_id:'', designation:'', qte_prevue:'', unite_id:'', poids_theorique_kg:'', notes:'' }]);
      charger();
    } catch(e) { toast.error(e.response?.data?.error || 'Erreur'); }
  };

  const valider = async (id) => {
    try {
      await axios.put(`${API}/mouvements/${id}/valider`);
      toast.success('Bon validé ✓');
      charger();
      if (detail?.id === id) setDetail({ ...detail, statut:'valide' });
    } catch(e) { toast.error(e.response?.data?.error || 'Erreur validation'); }
  };

  const receptionner = async (id) => {
    try {
      await axios.put(`${API}/mouvements/${id}/receptionner`);
      toast.success('Réception confirmée ✓');
      charger();
    } catch(e) { toast.error(e.response?.data?.error || 'Erreur'); }
  };

  const voirDetail = async (bon) => {
    try {
      const { data } = await axios.get(`${API}/mouvements/${bon.id}`);
      setDetail(data);
    } catch { setDetail(bon); }
  };

  const imprimer = (bon) => {
    const lignesHtml = (bon.lignes || []).map(l => `
      <tr>
        <td style="padding:8px;border:1px solid #ddd;font-family:monospace;font-weight:bold">${l.article_code || '—'}</td>
        <td style="padding:8px;border:1px solid #ddd">${l.designation || l.article_designation || '—'}</td>
        <td style="padding:8px;border:1px solid #ddd;text-align:center">${l.unite_code || l.unite || '—'}</td>
        <td style="padding:8px;border:1px solid #ddd;text-align:center;font-weight:bold;font-size:14px">${parseFloat(l.qte_prevue||0).toFixed(3)}</td>
        <td style="padding:8px;border:1px solid #ddd;color:#666">${l.notes||'—'}</td>
      </tr>
    `).join('');

    const html = `<!DOCTYPE html><html><head>
      <meta charset="utf-8">
      <title>Bon de Cession ${bon.numero_bon}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
        .header { display: flex; justify-content: space-between; margin-bottom: 24px; border-bottom: 3px solid #4338ca; padding-bottom: 16px; }
        .title { font-size: 22px; font-weight: bold; color: #4338ca; }
        .subtitle { font-size: 13px; color: #666; margin-top: 4px; }
        .numero { font-size: 18px; font-weight: bold; color: #4338ca; text-align: right; }
        .date { font-size: 12px; color: #666; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; background: #f8f9ff; padding: 16px; border-radius: 8px; }
        .info-item label { font-size: 11px; color: #666; font-weight: bold; text-transform: uppercase; }
        .info-item p { margin: 4px 0 0; font-size: 14px; font-weight: 600; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
        thead tr { background: #4338ca; color: white; }
        thead th { padding: 10px; text-align: left; font-size: 12px; }
        tbody tr:nth-child(even) { background: #f8f9ff; }
        .statut { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; background: #dcfce7; color: #15803d; }
        .signatures { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; margin-top: 40px; }
        .sig-box { border: 1px solid #ddd; border-radius: 8px; padding: 16px; text-align: center; }
        .sig-box label { font-size: 11px; color: #666; font-weight: bold; }
        .sig-line { border-top: 1px solid #333; margin-top: 40px; }
        .footer { text-align: center; font-size: 11px; color: #999; margin-top: 32px; border-top: 1px solid #ddd; padding-top: 12px; }
      </style>
    </head><body>
      <div class="header">
        <div>
          <div class="title">GREEN INDUSTRY</div>
          <div class="subtitle">BON DE CESSION / MOUVEMENT INTER-ATELIERS</div>
        </div>
        <div>
          <div class="numero">${bon.numero_bon}</div>
          <div class="date">Date : ${new Date(bon.date_mouvement||bon.created_at).toLocaleDateString('fr-FR')}</div>
          <div class="date">Statut : <span class="statut">${bon.statut?.toUpperCase()}</span></div>
        </div>
      </div>

      <div class="info-grid">
        <div class="info-item">
          <label>Type de mouvement</label>
          <p>${TYPE_LABELS[bon.type_mouvement] || bon.type_mouvement}</p>
        </div>
        <div class="info-item">
          <label>Date</label>
          <p>${new Date(bon.date_mouvement||bon.created_at).toLocaleDateString('fr-FR')}</p>
        </div>
        <div class="info-item">
          <label>Atelier source</label>
          <p>${bon.source_code || '—'} — ${bon.source_libelle || '—'}</p>
        </div>
        <div class="info-item">
          <label>Atelier destination</label>
          <p>${bon.dest_code || '—'} — ${bon.dest_libelle || '—'}</p>
        </div>
        ${bon.demandeur ? `<div class="info-item"><label>Demandeur</label><p>${bon.demandeur}</p></div>` : ''}
        ${bon.destinataire ? `<div class="info-item"><label>Destinataire</label><p>${bon.destinataire}</p></div>` : ''}
        ${bon.motif ? `<div class="info-item" style="grid-column:1/-1"><label>Motif</label><p>${bon.motif}</p></div>` : ''}
      </div>

      <table>
        <thead>
          <tr>
            <th>Code</th>
            <th>Désignation</th>
            <th>Unité</th>
            <th>Quantité</th>
            <th>Observations</th>
          </tr>
        </thead>
        <tbody>${lignesHtml}</tbody>
      </table>

      <div class="signatures">
        <div class="sig-box">
          <label>RESPONSABLE ATELIER EXPÉDITEUR</label>
          <p style="font-size:12px;font-weight:bold;margin:8px 0 4px">${bon.demandeur || '.................................'}</p>
          <div class="sig-line"></div>
          <p style="font-size:11px;color:#666;margin-top:4px">Signature électronique / Cachet</p>
        </div>
        <div class="sig-box">
          <label>RESPONSABLE RÉCEPTIONNAIRE</label>
          <p style="font-size:12px;font-weight:bold;margin:8px 0 4px">${bon.destinataire || '.................................'}</p>
          <div class="sig-line"></div>
          <p style="font-size:11px;color:#666;margin-top:4px">Signature électronique / Cachet</p>
        </div>
      </div>

      ${bon.notes ? `<p style="margin-top:20px;padding:12px;background:#fffbeb;border-radius:8px;font-size:13px"><strong>Notes :</strong> ${bon.notes}</p>` : ''}

      <div class="footer">
        NAIdo ERP/MES — NAI © ${new Date().getFullYear()} — Document généré le ${new Date().toLocaleString('fr-FR')}
      </div>
    </body></html>`;

    const w = window.open('', '_blank');
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 500);
  };

  return (
    <div>
      {/* Header + filtres */}
      <div style={{ display:'flex', gap:10, marginBottom:16, flexWrap:'wrap', alignItems:'center' }}>
        <div style={{ display:'flex', gap:0 }}>
          {['','brouillon','valide','receptionne','annule'].map(s => (
            <button key={s} onClick={() => { setFiltreStatut(s); setDetail(null); }} style={{
              padding:'7px 14px', border:'1px solid #e5e7eb',
              background: filtreStatut===s ? '#4338ca' : '#fff',
              color: filtreStatut===s ? '#fff' : '#6b7280',
              cursor:'pointer', fontSize:12, fontWeight: filtreStatut===s ? 700 : 400,
              borderRadius: s==='' ? '8px 0 0 8px' : s==='annule' ? '0 8px 8px 0' : '0'
            }}>
              {s || 'Tous'}
            </button>
          ))}
        </div>
        <button onClick={() => setShowForm(true)}
          style={{ background:'#4338ca', color:'#fff', border:'none', padding:'9px 20px', borderRadius:8, cursor:'pointer', fontWeight:700, marginLeft:'auto' }}>
          + Nouveau bon de cession
        </button>
      </div>

      {/* Formulaire création */}
      {showForm && (
        <div style={{ background:'#fff', borderRadius:14, border:'2px solid #a5b4fc', marginBottom:16 }}>
          <div style={{ background:'linear-gradient(135deg,#4338ca,#6366f1)', padding:'14px 24px', borderRadius:'12px 12px 0 0', display:'flex', justifyContent:'space-between' }}>
            <span style={{ color:'#fff', fontWeight:800, fontSize:15 }}>🔄 Nouveau Bon de Cession</span>
            <button onClick={() => setShowForm(false)} style={{ background:'rgba(255,255,255,0.2)', border:'none', color:'#fff', borderRadius:6, padding:'4px 12px', cursor:'pointer' }}>✕</button>
          </div>
          <div style={{ padding:20 }}>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:12, marginBottom:16 }}>
              <div>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Type de mouvement</label>
                <select value={form.type_mouvement} onChange={e => setForm({...form,type_mouvement:e.target.value})}
                  style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13 }}>
                  {Object.entries(TYPE_LABELS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Atelier Source *</label>
                <select value={form.atelier_source_id} onChange={e => setForm({...form,atelier_source_id:e.target.value})}
                  style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13 }}>
                  <option value="">-- Sélectionner --</option>
                  {ateliers.map(a => <option key={a.id} value={a.id}>{a.code} — {a.libelle}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Atelier Destination *</label>
                <select value={form.atelier_dest_id} onChange={e => setForm({...form,atelier_dest_id:e.target.value})}
                  style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13 }}>
                  <option value="">-- Sélectionner --</option>
                  {ateliers.map(a => <option key={a.id} value={a.id}>{a.code} — {a.libelle}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Date</label>
                <input type="date" value={form.date_mouvement} onChange={e => setForm({...form,date_mouvement:e.target.value})}
                  style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13, boxSizing:'border-box' }}/>
              </div>
              <div>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Demandeur</label>
                <input value={form.demandeur} onChange={e => setForm({...form,demandeur:e.target.value})}
                  placeholder="Nom du demandeur"
                  style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13, boxSizing:'border-box' }}/>
              </div>
              <div>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Destinataire</label>
                <input value={form.destinataire} onChange={e => setForm({...form,destinataire:e.target.value})}
                  placeholder="Nom du destinataire"
                  style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13, boxSizing:'border-box' }}/>
              </div>
              <div style={{ gridColumn:'1/-1' }}>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Motif / Objet</label>
                <input value={form.motif} onChange={e => setForm({...form,motif:e.target.value})}
                  placeholder="Ex: Approvisionnement production semaine 18"
                  style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13, boxSizing:'border-box' }}/>
              </div>
            </div>

            {/* Lignes articles */}
            <div style={{ background:'#f8f9ff', borderRadius:10, padding:14, marginBottom:16 }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:10 }}>
                <span style={{ fontWeight:700, color:'#4338ca', fontSize:13 }}>Articles à céder</span>
                <button onClick={() => setLignes([...lignes, { article_id:'', designation:'', qte_prevue:'', unite_id:'', poids_theorique_kg:'', notes:'' }])}
                  style={{ background:'#4338ca', color:'#fff', border:'none', padding:'5px 14px', borderRadius:6, cursor:'pointer', fontSize:12, fontWeight:700 }}>
                  + Ajouter ligne
                </button>
              </div>
              {lignes.map((l, i) => (
                <div key={i} style={{ display:'grid', gridTemplateColumns:'2fr 1fr 1fr 1fr auto', gap:8, marginBottom:8, alignItems:'end' }}>
                  <div>
                    <label style={{ fontSize:10, color:'#6b7280', display:'block', marginBottom:2 }}>Article</label>
                    <select value={l.article_id} onChange={e => {
                      const art = articles.find(a => a.id === e.target.value);
                      const nl = [...lignes];
                      nl[i] = { ...nl[i], article_id:e.target.value, designation:art?.designation||'', poids_theorique_kg:art?.poids_theorique_kg||'' };
                      setLignes(nl);
                    }} style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:6, padding:'8px', fontSize:12 }}>
                      <option value="">-- Article --</option>
                      {articles.map(a => <option key={a.id} value={a.id}>{a.code} — {a.designation}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize:10, color:'#6b7280', display:'block', marginBottom:2 }}>Quantité</label>
                    <input type="number" value={l.qte_prevue} onChange={e => { const nl=[...lignes]; nl[i]={...nl[i],qte_prevue:e.target.value}; setLignes(nl); }}
                      style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:6, padding:'8px', fontSize:12, textAlign:'center', boxSizing:'border-box' }}/>
                  </div>
                  <div>
                    <label style={{ fontSize:10, color:'#6b7280', display:'block', marginBottom:2 }}>Poids (kg)</label>
                    <input type="number" value={l.poids_theorique_kg} onChange={e => { const nl=[...lignes]; nl[i]={...nl[i],poids_theorique_kg:e.target.value}; setLignes(nl); }}
                      style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:6, padding:'8px', fontSize:12, textAlign:'center', boxSizing:'border-box' }}/>
                  </div>
                  <div>
                    <label style={{ fontSize:10, color:'#6b7280', display:'block', marginBottom:2 }}>Obs.</label>
                    <input value={l.notes||''} onChange={e => { const nl=[...lignes]; nl[i]={...nl[i],notes:e.target.value}; setLignes(nl); }}
                      style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:6, padding:'8px', fontSize:12, boxSizing:'border-box' }}/>
                  </div>
                  <button onClick={() => setLignes(lignes.filter((_,j) => j!==i))}
                    style={{ background:'#fee2e2', color:'#dc2626', border:'none', padding:'8px 10px', borderRadius:6, cursor:'pointer', fontWeight:700 }}>✕</button>
                </div>
              ))}
            </div>

            <div style={{ display:'flex', gap:10 }}>
              <button onClick={creer}
                style={{ background:'#4338ca', color:'#fff', border:'none', padding:'12px 32px', borderRadius:10, cursor:'pointer', fontWeight:800, fontSize:14 }}>
                ✓ Créer le bon
              </button>
              <button onClick={() => setShowForm(false)}
                style={{ background:'#f3f4f6', border:'none', padding:'12px 20px', borderRadius:10, cursor:'pointer' }}>
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Détail bon sélectionné */}
      {detail && (
        <div style={{ background:'#fff', borderRadius:12, border:'2px solid #a5b4fc', marginBottom:16, padding:20 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
            <div>
              <span style={{ fontFamily:'monospace', fontWeight:800, fontSize:16, color:'#4338ca' }}>{detail.numero_bon}</span>
              <span style={{ marginLeft:10, fontSize:12, background: STATUT_COLORS[detail.statut]?.bg, color: STATUT_COLORS[detail.statut]?.tx, padding:'2px 10px', borderRadius:20, fontWeight:700 }}>
                {detail.statut}
              </span>
            </div>
            <div style={{ display:'flex', gap:8 }}>
              {detail.statut === 'brouillon' && (
                <button onClick={() => valider(detail.id)}
                  style={{ background:'#dcfce7', color:'#15803d', border:'none', padding:'7px 16px', borderRadius:8, cursor:'pointer', fontWeight:700 }}>
                  ✓ Valider
                </button>
              )}
              {detail.statut === 'valide' && (
                <button onClick={() => receptionner(detail.id)}
                  style={{ background:'#dbeafe', color:'#1d4ed8', border:'none', padding:'7px 16px', borderRadius:8, cursor:'pointer', fontWeight:700 }}>
                  📥 Réceptionner
                </button>
              )}
              <button onClick={() => imprimer(detail)}
                style={{ background:'#4338ca', color:'#fff', border:'none', padding:'7px 16px', borderRadius:8, cursor:'pointer', fontWeight:700 }}>
                🖨 Imprimer
              </button>
              <button onClick={() => setDetail(null)}
                style={{ background:'#f3f4f6', border:'none', padding:'7px 14px', borderRadius:8, cursor:'pointer', color:'#6b7280' }}>✕</button>
            </div>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:10, marginBottom:14 }}>
            {[
              ['Type', TYPE_LABELS[detail.type_mouvement] || detail.type_mouvement],
              ['Source', `${detail.source_code||''} — ${detail.source_libelle||''}`],
              ['Destination', `${detail.dest_code||''} — ${detail.dest_libelle||''}`],
              ['Date', detail.date_mouvement ? new Date(detail.date_mouvement).toLocaleDateString('fr-FR') : '—'],
              ['Demandeur', detail.demandeur],
              ['Destinataire', detail.destinataire],
              ['Motif', detail.motif],
              ['Poids total', detail.poids_total_kg ? `${detail.poids_total_kg} kg` : null],
            ].filter(([,v]) => v).map(([l,v]) => (
              <div key={l} style={{ background:'#f0f4ff', borderRadius:8, padding:'8px 12px' }}>
                <div style={{ fontSize:10, color:'#818cf8', marginBottom:2 }}>{l}</div>
                <div style={{ fontWeight:600, fontSize:12, color:'#4338ca' }}>{v}</div>
              </div>
            ))}
          </div>
          {detail.lignes?.length > 0 && (
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
              <thead>
                <tr style={{ background:'#eef2ff' }}>
                  {['Code','Article','Unité','Quantité','Obs.'].map(h => (
                    <th key={h} style={{ padding:'8px 12px', textAlign:'left', fontWeight:700, color:'#4338ca', borderBottom:'2px solid #c7d2fe' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {detail.lignes.map((l, i) => (
                  <tr key={i} style={{ borderBottom:'1px solid #eef2ff', background: i%2===0?'#fff':'#f8f9ff' }}>
                    <td style={{ padding:'8px 12px', fontFamily:'monospace', color:'#4338ca', fontWeight:700 }}>{l.article_code || '—'}</td>
                    <td style={{ padding:'8px 12px' }}>{l.designation || l.article_designation || '—'}</td>
                    <td style={{ padding:'8px 12px', textAlign:'center' }}>{l.unite_code || l.unite || '—'}</td>
                    <td style={{ padding:'8px 12px', textAlign:'center', fontWeight:700, fontSize:14 }}>{parseFloat(l.qte_prevue||0).toFixed(3)}</td>
                    <td style={{ padding:'8px 12px', color:'#6b7280' }}>{l.notes||'—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Liste bons */}
      <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312', overflow:'auto' }}>
        <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13, minWidth:700 }}>
          <thead>
            <tr style={{ background:'#eef2ff' }}>
              {['N° Bon','Type','Source → Destination','Date','Articles','Statut','Actions'].map(h => (
                <th key={h} style={{ padding:'10px 14px', textAlign:'left', fontWeight:700, color:'#4338ca', borderBottom:'2px solid #c7d2fe', whiteSpace:'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bons.map((b, i) => {
              const sc = STATUT_COLORS[b.statut] || STATUT_COLORS.brouillon;
              return (
                <tr key={b.id} style={{ borderBottom:'1px solid #eef2ff', background: i%2===0?'#fff':'#f8f9ff', cursor:'pointer' }}>
                  <td style={{ padding:'9px 14px', fontFamily:'monospace', fontWeight:800, color:'#4338ca', fontSize:12 }}>{b.numero_bon}</td>
                  <td style={{ padding:'9px 14px', fontSize:12 }}>{TYPE_LABELS[b.type_mouvement] || b.type_mouvement}</td>
                  <td style={{ padding:'9px 14px', fontSize:12 }}>
                    <span style={{ fontWeight:600 }}>{b.source_code || '—'}</span>
                    <span style={{ color:'#9ca3af', margin:'0 6px' }}>→</span>
                    <span style={{ fontWeight:600 }}>{b.dest_code || '—'}</span>
                  </td>
                  <td style={{ padding:'9px 14px', fontSize:12, color:'#6b7280' }}>
                    {b.date_mouvement ? new Date(b.date_mouvement).toLocaleDateString('fr-FR') : '—'}
                  </td>
                  <td style={{ padding:'9px 14px', textAlign:'center' }}>
                    <span style={{ background:'#e0e7ff', color:'#4338ca', padding:'2px 8px', borderRadius:20, fontSize:11, fontWeight:700 }}>
                      {b.nb_lignes || 0}
                    </span>
                  </td>
                  <td style={{ padding:'9px 14px' }}>
                    <span style={{ background:sc.bg, color:sc.tx, padding:'3px 10px', borderRadius:20, fontSize:11, fontWeight:700 }}>
                      {b.statut}
                    </span>
                  </td>
                  <td style={{ padding:'9px 14px' }}>
                    <div style={{ display:'flex', gap:5 }}>
                      <button onClick={() => voirDetail(b)}
                        style={{ background:'#e0e7ff', color:'#4338ca', border:'none', padding:'4px 10px', borderRadius:6, cursor:'pointer', fontSize:11, fontWeight:600 }}>
                        👁 Voir
                      </button>
                      <button onClick={() => imprimer(b)}
                        style={{ background:'#f5f3ff', color:'#6d28d9', border:'none', padding:'4px 10px', borderRadius:6, cursor:'pointer', fontSize:11, fontWeight:600 }}>
                        🖨
                      </button>
                      {b.statut === 'brouillon' && (
                        <button onClick={() => valider(b.id)}
                          style={{ background:'#dcfce7', color:'#15803d', border:'none', padding:'4px 10px', borderRadius:6, cursor:'pointer', fontSize:11, fontWeight:600 }}>
                          ✓
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {bons.length === 0 && (
          <div style={{ textAlign:'center', padding:56, color:'#9ca3af' }}>
            <div style={{ fontSize:40, marginBottom:12 }}>🔄</div>
            <p style={{ fontWeight:600 }}>Aucun bon de cession</p>
            <p style={{ fontSize:12 }}>Créez un bon pour tracer les mouvements inter-ateliers</p>
            <button onClick={() => setShowForm(true)}
              style={{ background:'#4338ca', color:'#fff', border:'none', padding:'10px 24px', borderRadius:8, cursor:'pointer', marginTop:12, fontWeight:600 }}>
              + Créer le premier bon
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// Module Alertes : vue V2 par défaut, gestion avancée (suggestions) en classique
function AlertesModule({ onOuvrir }) {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <AlertesV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <Alertes onOuvrir={onOuvrir} />
    </div>
  );
}

// Module Ordres de livraison : vue V2 par défaut, création et impression en classique
function OrdresLivraisonModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <OrdresLivraisonV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <OrdresLivraison />
    </div>
  );
}

// Modèle commun : vue V2 par défaut, écran classique accessible via « Gestion avancée »
function ModuleV2({ Vue, Classique }) {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <Vue onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <Classique />
    </div>
  );
}

// Module Bons de cession : vue V2 par défaut (lecture), création et validation en classique
function BonsCessionModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <BonsCessionV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <BonsCession />
    </div>
  );
}

// Module QHSE : vue V2 par défaut, gestion avancée (classique) pour tous les onglets
function QHSEModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <QhseV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <QHSE />
    </div>
  );
}

function QHSE() {
  const [onglet, setOnglet] = useState('dashboard');
  const [dashboard, setDashboard] = useState({});
  const [processus, setProcessus] = useState([]);
  const [ncs, setNcs] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [audits, setAudits] = useState([]);
  const [risques, setRisques] = useState([]);
  const [indicateurs, setIndicateurs] = useState([]);
  const [accidents, setAccidents] = useState([]);
  const [habilitations, setHabilitations] = useState([]);
  const [normes, setNormes] = useState([]);
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [ateliers, setAteliers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState('');
  const [form, setForm] = useState({});
  const [detail, setDetail] = useState(null);
  const [filtreStatut, setFiltreStatut] = useState('');
  const [filtreNorme, setFiltreNorme] = useState('');

  const charger = async () => {
    try { const {data} = await axios.get(`${API}/qhse/dashboard`); setDashboard(data); } catch {}
    try { const {data} = await axios.get(`${API}/qhse/normes`); setNormes(data); } catch {}
    try { const {data} = await axios.get(`${API}/users`); setUtilisateurs(data); } catch {}
    try { const {data} = await axios.get(`${API}/ateliers`); setAteliers(data); } catch {}
  };

  const chargerOnglet = async (tab) => {
    setOnglet(tab);
    try {
      if (tab === 'processus') { const {data} = await axios.get(`${API}/qhse/processus`); setProcessus(data); }
      else if (tab === 'nc') { const {data} = await axios.get(`${API}/qhse/nc${filtreStatut?`?statut=${filtreStatut}`:''}`); setNcs(data); }
      else if (tab === 'documents') { const {data} = await axios.get(`${API}/qhse/documents`); setDocuments(data); }
      else if (tab === 'audits') { const {data} = await axios.get(`${API}/qhse/audits`); setAudits(data); }
      else if (tab === 'risques') { const {data} = await axios.get(`${API}/qhse/risques`); setRisques(data); }
      else if (tab === 'indicateurs') { const {data} = await axios.get(`${API}/qhse/indicateurs`); setIndicateurs(data); }
      else if (tab === 'sst') { const {data} = await axios.get(`${API}/qhse/accidents`); setAccidents(data); }
      else if (tab === 'habilitations') { const {data} = await axios.get(`${API}/qhse/habilitations`); setHabilitations(data); }
    } catch(e) { toast.error('Erreur chargement: ' + e.message); }
  };

  useEffect(() => { charger(); chargerOnglet('dashboard'); }, []);

  const ouvrir = (type, data={}) => { setFormType(type); setForm(data); setShowForm(true); };

  const sauvegarder = async () => {
    try {
      const urls = {
        processus: '/qhse/processus', nc: '/qhse/nc',
        document: '/qhse/documents', audit: '/qhse/audits',
        risque: '/qhse/risques', indicateur: '/qhse/indicateurs',
        accident: '/qhse/accidents', habilitation: '/qhse/habilitations'
      };
      const url = urls[formType];
      if (!url) return;
      if (form.id) await axios.put(`${API}${url}/${form.id}`, form);
      else await axios.post(`${API}${url}`, form);
      toast.success('Enregistré ✓');
      setShowForm(false);
      chargerOnglet(
        formType === 'nc' ? 'nc' :
        formType === 'document' ? 'documents' :
        formType === 'audit' ? 'audits' :
        formType === 'risque' ? 'risques' :
        formType === 'indicateur' ? 'indicateurs' :
        formType === 'accident' ? 'sst' :
        formType === 'habilitation' ? 'habilitations' : 'processus'
      );
      charger();
    } catch(e) { toast.error(e.response?.data?.error || 'Erreur'); }
  };

  const NORMES_COLORS = {
    ISO9001:   { bg:'#dbeafe', tx:'#1d4ed8' },
    ISO14001:  { bg:'#dcfce7', tx:'#15803d' },
    ISO45001:  { bg:'#fef3c7', tx:'#92400e' },
    FSSC22000: { bg:'#fce7f3', tx:'#9d174d' },
  };

  const GRAVITE_COLORS = {
    observation: { bg:'#f3f4f6', tx:'#6b7280' },
    mineure:     { bg:'#fef3c7', tx:'#92400e' },
    majeure:     { bg:'#fed7aa', tx:'#c2410c' },
    critique:    { bg:'#fee2e2', tx:'#dc2626' },
  };

  const STATUT_COLORS = {
    ouverte:        { bg:'#fee2e2', tx:'#dc2626' },
    en_cours:       { bg:'#fef3c7', tx:'#92400e' },
    en_verification:{ bg:'#dbeafe', tx:'#1d4ed8' },
    clos:           { bg:'#dcfce7', tx:'#15803d' },
    planifie:       { bg:'#f3f4f6', tx:'#6b7280' },
    realise:        { bg:'#dcfce7', tx:'#15803d' },
    approuve:       { bg:'#dcfce7', tx:'#15803d' },
    brouillon:      { bg:'#f3f4f6', tx:'#6b7280' },
    identifie:      { bg:'#fef3c7', tx:'#92400e' },
    traite:         { bg:'#dcfce7', tx:'#15803d' },
  };

  const NormesBadges = ({normes_applicables}) => {
    const ns = Array.isArray(normes_applicables) ? normes_applicables : [];
    return (
      <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
        {ns.map(n => {
          const c = NORMES_COLORS[n] || {bg:'#f3f4f6',tx:'#374151'};
          return <span key={n} style={{background:c.bg,color:c.tx,padding:'1px 6px',borderRadius:20,fontSize:10,fontWeight:700}}>{n}</span>;
        })}
      </div>
    );
  };

  const IPRBadge = ({ipr}) => {
    const v = parseInt(ipr||0);
    const c = v >= 100 ? '#dc2626' : v >= 50 ? '#d97706' : v >= 20 ? '#f59e0b' : '#15803d';
    return <span style={{fontWeight:800,color:c,fontSize:13}}>{v}</span>;
  };

  const F = ({label, k, type='text', ph='', required=false}) => (
    <div>
      <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>{label}{required&&<span style={{color:'#dc2626'}}> *</span>}</label>
      <input type={type} value={form[k]||''} onChange={e=>setForm({...form,[k]:e.target.value})} placeholder={ph}
        style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box'}}/>
    </div>
  );

  const S = ({label, k, opts, required=false}) => (
    <div>
      <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>{label}{required&&<span style={{color:'#dc2626'}}> *</span>}</label>
      <select value={form[k]||''} onChange={e=>setForm({...form,[k]:e.target.value})}
        style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13}}>
        <option value="">-- Sélectionner --</option>
        {opts.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
    </div>
  );

  const ONGLETS = [
    {id:'dashboard', label:'📊 Tableau de bord'},
    {id:'processus', label:'🗺 Processus'},
    {id:'nc', label:'⚠ Non-conformités'},
    {id:'documents', label:'📄 Documents'},
    {id:'audits', label:'🔍 Audits'},
    {id:'risques', label:'🎯 Risques'},
    {id:'indicateurs', label:'📈 Indicateurs'},
    {id:'sst', label:'🦺 SST'},
    {id:'habilitations', label:'🏅 Habilitations'},
  ];

  return (
    <div>
      {/* Navigation onglets */}
      <div style={{display:'flex',gap:0,marginBottom:20,borderBottom:'2px solid #e5e7eb',overflowX:'auto'}}>
        {ONGLETS.map(o=>(
          <button key={o.id} onClick={()=>chargerOnglet(o.id)} style={{
            padding:'10px 16px',border:'none',background:'none',cursor:'pointer',
            fontSize:12,whiteSpace:'nowrap',
            fontWeight:onglet===o.id?700:400,
            color:onglet===o.id?'#b45309':'#6b7280',
            borderBottom:onglet===o.id?'3px solid #b45309':'3px solid transparent',
          }}>{o.label}</button>
        ))}
      </div>

      {/* ══ DASHBOARD ══ */}
      {onglet==='dashboard' && (
        <div>
          {/* KPIs */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:12,marginBottom:24}}>
            {[
              {icon:'⚠',label:'NC ouvertes',value:dashboard.nc_ouvertes||0,color:'#dc2626',bg:'#fee2e2'},
              {icon:'🔴',label:'NC critiques',value:dashboard.nc_critiques||0,color:'#dc2626',bg:'#fee2e2'},
              {icon:'🔍',label:'Audits planifiés',value:dashboard.audits_planifies||0,color:'#1d4ed8',bg:'#dbeafe'},
              {icon:'🎯',label:'Risques élevés',value:dashboard.risques_eleves||0,color:'#d97706',bg:'#fef3c7'},
              {icon:'🏅',label:'Habilitations expirantes',value:dashboard.habilitations_expiration||0,color:'#9d174d',bg:'#fce7f3'},
              {icon:'🦺',label:'Accidents (année)',value:dashboard.accidents_annee||0,color:'#92400e',bg:'#fed7aa'},
              {icon:'📄',label:'Docs à réviser',value:dashboard.docs_revision||0,color:'#6d28d9',bg:'#f5f3ff'},
              {icon:'🗺',label:'Processus actifs',value:dashboard.nb_processus||0,color:'#15803d',bg:'#dcfce7'},
            ].map(k=>(
              <AnimatedCard key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
                <span className="naido-pastille" style={{background:k.bg}}>{k.icon}</span>
                <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginTop:10}}>{k.label}</div>
                <div style={{fontSize:28,fontWeight:800,color:k.color,marginTop:4,fontVariantNumeric:'tabular-nums'}}><AnimatedCounter valeur={Number(k.value)||0}/></div>
              </AnimatedCard>
            ))}
          </div>
          {/* Normes */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:12}}>
            {[
              {code:'ISO9001',label:'Qualité',color:'#1d4ed8',bg:'#dbeafe',icone:'✅',desc:'Satisfaction client, amélioration continue'},
              {code:'ISO14001',label:'Environnement',color:'#15803d',bg:'#dcfce7',icone:'🌿',desc:'Impacts environnementaux, conformité réglementaire'},
              {code:'ISO45001',label:'Santé & Sécurité',color:'#92400e',bg:'#fef3c7',icone:'🦺',desc:'Prévention accidents, bien-être au travail'},
              {code:'FSSC22000',label:'Sécurité Alimentaire',color:'#9d174d',bg:'#fce7f3',icone:'🍽',desc:'HACCP, sécurité des denrées alimentaires'},
            ].map(n=>(
              <div key={n.code} style={{background:'#fff',borderRadius:12,border:`2px solid ${n.bg}`,padding:16}}>
                <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:8}}>
                  <span style={{fontSize:24}}>{n.icone}</span>
                  <div>
                    <div style={{fontWeight:800,color:n.color,fontSize:14}}>{n.code}</div>
                    <div style={{fontSize:11,color:'#6b7280'}}>{n.label}</div>
                  </div>
                </div>
                <p style={{fontSize:11,color:'#6b7280',margin:0}}>{n.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══ PROCESSUS ══ */}
      {onglet==='processus' && (
        <div>
          <div style={{display:'flex',justifyContent:'flex-end',marginBottom:16}}>
            <button onClick={()=>ouvrir('processus',{type_processus:'realisation',normes_applicables:['ISO9001']})}
              style={{background:'#b45309',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
              + Nouveau processus
            </button>
          </div>
          {['management','realisation','support'].map(type=>(
            <div key={type} style={{marginBottom:20}}>
              <div style={{fontSize:12,fontWeight:700,color:'#6b7280',letterSpacing:1,textTransform:'uppercase',marginBottom:10,borderBottom:'2px solid #f3f4f6',paddingBottom:6}}>
                {type==='management'?'🎯 Processus de Management':type==='realisation'?'⚙ Processus de Réalisation':'🔧 Processus Support'}
              </div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))',gap:12}}>
                {processus.filter(p=>p.type_processus===type).map(p=>(
                  <div key={p.id} style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:16,cursor:'pointer'}}
                    onClick={()=>setDetail(detail?.id===p.id?null:p)}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:8}}>
                      <div>
                        <span style={{fontFamily:'monospace',fontWeight:800,color:'#b45309',fontSize:13}}>{p.code}</span>
                        <div style={{fontWeight:600,fontSize:14,marginTop:2}}>{p.libelle}</div>
                      </div>
                      <span style={{background:STATUT_COLORS[p.statut]?.bg||'#f3f4f6',color:STATUT_COLORS[p.statut]?.tx||'#374151',padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>{p.statut}</span>
                    </div>
                    <NormesBadges normes_applicables={p.normes_applicables}/>
                    <div style={{display:'flex',gap:12,marginTop:8,fontSize:11,color:'#6b7280'}}>
                      <span>👤 {p.pilote_nom||'—'}</span>
                      <span>📄 {p.nb_documents||0} docs</span>
                      <span>⚠ {p.nb_nc_ouvertes||0} NC</span>
                    </div>
                    {detail?.id===p.id && (
                      <div style={{marginTop:12,paddingTop:12,borderTop:'1px solid #f3f4f6'}}>
                        {p.finalite&&<p style={{fontSize:12,color:'#374151',margin:'0 0 8px'}}><strong>Finalité :</strong> {p.finalite}</p>}
                        {p.donnees_entree&&<p style={{fontSize:12,color:'#374151',margin:'0 0 4px'}}><strong>Entrées :</strong> {p.donnees_entree}</p>}
                        {p.donnees_sortie&&<p style={{fontSize:12,color:'#374151',margin:'0 0 8px'}}><strong>Sorties :</strong> {p.donnees_sortie}</p>}
                        <div style={{display:'flex',gap:8}}>
                          <button onClick={e=>{e.stopPropagation();ouvrir('processus',p);}}
                            style={{background:'#fef3c7',color:'#92400e',border:'none',padding:'5px 12px',borderRadius:6,cursor:'pointer',fontSize:11,fontWeight:600}}>✏ Modifier</button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                {processus.filter(p=>p.type_processus===type).length===0&&(
                  <div style={{color:'#9ca3af',fontSize:12,padding:16}}>Aucun processus de ce type</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ══ NON-CONFORMITÉS ══ */}
      {onglet==='nc' && (
        <div>
          <NcMatieresPanel />
          <div style={{display:'flex',gap:10,marginBottom:16,flexWrap:'wrap',alignItems:'center'}}>
            <div style={{display:'flex',gap:0}}>
              {['','ouverte','en_cours','en_verification','clos'].map(s=>(
                <button key={s} onClick={()=>{setFiltreStatut(s);chargerOnglet('nc');}} style={{
                  padding:'7px 12px',border:'1px solid #e5e7eb',
                  background:filtreStatut===s?'#b45309':'#fff',
                  color:filtreStatut===s?'#fff':'#6b7280',
                  cursor:'pointer',fontSize:11,fontWeight:filtreStatut===s?700:400,
                  borderRadius:s===''?'8px 0 0 8px':s==='clos'?'0 8px 8px 0':'0'
                }}>{s||'Toutes'}</button>
              ))}
            </div>
            <button onClick={()=>ouvrir('nc',{source:'interne',type_nc:'qualite',gravite:'mineure'})}
              style={{background:'#b45309',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700,marginLeft:'auto'}}>
              + Nouvelle NC
            </button>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:12,marginBottom:14}}>
            {[
              {label:'Non-conformités',value:ncs.length,icone:'⚠️',fond:'#fef3c7',couleur:'#b45309'},
              {label:'Ouvertes',value:ncs.filter(n=>n.statut==='ouverte').length,icone:'📂',fond:'#fee2e2',couleur:'#dc2626'},
              {label:'En cours',value:ncs.filter(n=>n.statut==='en_cours').length,icone:'⚙️',fond:'#e0f2fe',couleur:'#0369a1'},
              {label:'Closes',value:ncs.filter(n=>n.statut==='clos').length,icone:'✅',fond:'#dcfce7',couleur:'#15803d'},
            ].map(k=>(
              <AnimatedCard key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
                <span className="naido-pastille" style={{background:k.fond}}>{k.icone}</span>
                <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginTop:10}}>{k.label}</div>
                <div style={{fontSize:28,fontWeight:800,color:k.couleur,marginTop:4,letterSpacing:'-.03em',fontVariantNumeric:'tabular-nums'}}><AnimatedCounter valeur={k.value}/></div>
              </AnimatedCard>
            ))}
          </div>
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:700}}>
              <thead>
                <tr style={{background:'#fffbeb'}}>
                  {['N° NC','Titre','Type','Gravité','Source','Processus','IPR','Statut','Actions'].map(h=>(
                    <th key={h} style={{padding:'10px 14px',textAlign:'left',fontWeight:700,color:'#92400e',borderBottom:'2px solid #fde68a',whiteSpace:'nowrap'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ncs.map((nc,i)=>{
                  const gs=GRAVITE_COLORS[nc.gravite]||{bg:'#f3f4f6',tx:'#374151'};
                  const ss=STATUT_COLORS[nc.statut]||{bg:'#f3f4f6',tx:'#374151'};
                  return (
                    <tr key={nc.id} style={{borderBottom:'1px solid #fffbeb',background:i%2===0?'#fff':'#fffdf5'}}>
                      <td style={{padding:'9px 14px',fontFamily:'monospace',fontWeight:700,color:'#b45309',fontSize:11}}>{nc.numero_nc}</td>
                      <td style={{padding:'9px 14px',fontWeight:500,maxWidth:200}}>{nc.titre}</td>
                      <td style={{padding:'9px 14px',fontSize:11,color:'#6b7280'}}>{nc.type_nc}</td>
                      <td style={{padding:'9px 14px'}}><span style={{background:gs.bg,color:gs.tx,padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>{nc.gravite}</span></td>
                      <td style={{padding:'9px 14px',fontSize:11,color:'#6b7280'}}>{nc.source}</td>
                      <td style={{padding:'9px 14px',fontSize:11,color:'#6b7280'}}>{nc.processus_libelle||'—'}</td>
                      <td style={{padding:'9px 14px',textAlign:'center'}}><IPRBadge ipr={nc.ipr_amdec}/></td>
                      <td style={{padding:'9px 14px'}}><span style={{background:ss.bg,color:ss.tx,padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>{nc.statut}</span></td>
                      <td style={{padding:'9px 14px'}}>
                        <div style={{display:'flex',gap:5}}>
                          <button onClick={()=>ouvrir('nc',{...nc})}
                            style={{background:'#fef3c7',color:'#92400e',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>✏</button>
                          {nc.statut==='ouverte'&&<button onClick={async()=>{await axios.put(`${API}/qhse/nc/${nc.id}`,{statut:'en_cours'});chargerOnglet('nc');toast.success('NC en cours');}}
                            style={{background:'#dbeafe',color:'#1d4ed8',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>Traiter</button>}
                          {nc.statut==='en_cours'&&<button onClick={async()=>{await axios.put(`${API}/qhse/nc/${nc.id}`,{statut:'clos',date_cloture:new Date().toISOString().split('T')[0]});chargerOnglet('nc');toast.success('NC clôturée');}}
                            style={{background:'#dcfce7',color:'#15803d',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>Clôturer</button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {ncs.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>✅</div><p>Aucune non-conformité — tout va bien !</p></div>}
          </div>
        </div>
      )}

      {/* ══ DOCUMENTS GED ══ */}
      {onglet==='documents' && (
        <div>
          {/* Barre d'outils */}
          <div style={{display:'flex',gap:10,marginBottom:16,flexWrap:'wrap',alignItems:'center'}}>
            <input id="ged-search" placeholder="🔍 Recherche full-text dans les documents..."
              style={{flex:1,minWidth:200,border:'2px solid #d1d5db',borderRadius:8,padding:'9px 14px',fontSize:13}}
              onKeyDown={async e=>{
                if (e.key!=='Enter') return;
                const q = e.target.value.trim();
                if (!q || q.length<2) return;
                try {
                  const {data}=await axios.get(`${API}/qhse/documents/recherche?q=${encodeURIComponent(q)}`);
                  setDocuments(data.resultats||[]);
                  toast.info(`${data.nb_resultats} résultat(s) pour "${q}"`);
                } catch { toast.error('Erreur recherche'); }
              }}/>
            <button onClick={()=>chargerOnglet('documents')}
              style={{background:'#f3f4f6',border:'1px solid #d1d5db',padding:'9px 12px',borderRadius:8,cursor:'pointer'}}>🔄</button>
            
            {/* Upload fichier unique */}
            <label style={{background:'#059669',color:'#fff',padding:'9px 18px',borderRadius:8,cursor:'pointer',fontWeight:700,fontSize:13}}>
              📄 Ajouter document
              <input type="file" accept=".docx,.doc,.pdf,.xlsx,.xls,.pptx" style={{display:'none'}}
                onChange={e=>{
                  const file = e.target.files[0];
                  if (!file) return;
                  ouvrir('document_upload', {_file: file, file_name: file.name});
                }}/>
            </label>
            
            {/* Import ZIP en masse */}
            <label style={{background:'#1d4ed8',color:'#fff',padding:'9px 18px',borderRadius:8,cursor:'pointer',fontWeight:700,fontSize:13}}>
              📦 Import ZIP
              <input type="file" accept=".zip" style={{display:'none'}} onChange={async e=>{
                const file = e.target.files[0]; if (!file) return;
                const fd = new FormData(); fd.append('file', file);
                try {
                  toast.info('⏳ Import en cours...');
                  const {data}=await axios.post(`${API}/qhse/import-zip`, fd, {headers:{'Content-Type':'multipart/form-data'}});
                  toast.success(`✓ ${data.importes} docs importés, ${data.ignores} ignorés, ${data.erreurs} erreurs`);
                  chargerOnglet('documents');
                } catch(err) { toast.error('Erreur: '+(err.response?.data?.detail||err.message)); }
              }}/>
            </label>
            
            <button onClick={()=>ouvrir('document',{type_document:'procedure',version:'v1'})}
              style={{background:'#b45309',color:'#fff',border:'none',padding:'9px 18px',borderRadius:8,cursor:'pointer',fontWeight:700,fontSize:13}}>
              + Saisie manuelle
            </button>
          </div>

          {/* Modal upload document */}
          {showForm && formType==='document_upload' && (
            <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'rgba(0,0,0,0.5)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center'}}>
              <div style={{background:'#fff',borderRadius:14,width:'95%',maxWidth:600,padding:24}}>
                <div style={{display:'flex',justifyContent:'space-between',marginBottom:16}}>
                  <h3 style={{margin:0,color:'#b45309',fontSize:15,fontWeight:800}}>📄 Upload Document QHSE</h3>
                  <button onClick={()=>setShowForm(false)} style={{background:'none',border:'none',fontSize:20,cursor:'pointer'}}>✕</button>
                </div>
                <div style={{background:'#f0fdf4',borderRadius:10,padding:12,marginBottom:16,border:'2px solid #bbf7d0'}}>
                  <div style={{fontWeight:600,color:'#15803d',marginBottom:4}}>📎 {form._file?.name}</div>
                  <div style={{fontSize:12,color:'#6b7280'}}>
                    Les champs sont pré-remplis depuis le nom du fichier. Vérifiez et complétez.
                  </div>
                </div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:16}}>
                  {[['Code','code','PRO-QUA-001'],['Titre','titre','Contrôle réception'],['Version','version','v1'],['Type','type','']].map(([l,k,ph])=>
                    k==='type' ? (
                      <div key={k}>
                        <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>{l}</label>
                        <select value={form.type_document||'procedure'} onChange={e=>setForm({...form,type_document:e.target.value})}
                          style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13}}>
                          {[['procedure','Procédure'],['instruction','Instruction'],['formulaire','Formulaire'],['enregistrement','Enregistrement'],['manuel','Manuel'],['specification','Spécification'],['autre','Autre']].map(([v,l])=>
                            <option key={v} value={v}>{l}</option>
                          )}
                        </select>
                      </div>
                    ) : (
                      <div key={k}>
                        <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>{l}</label>
                        <input value={form[k]||''} onChange={e=>setForm({...form,[k]:e.target.value})} placeholder={ph}
                          style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box'}}/>
                      </div>
                    )
                  )}
                  <div style={{gridColumn:'1/-1',display:'flex',alignItems:'center',gap:10,background:'#fffbeb',borderRadius:8,padding:10}}>
                    <input type="checkbox" id="analyserIA" checked={!!form.analyser_ia}
                      onChange={e=>setForm({...form,analyser_ia:e.target.checked})}/>
                    <label htmlFor="analyserIA" style={{fontSize:13,fontWeight:600,cursor:'pointer'}}>
                      🤖 Analyser avec l'IA (génère un résumé automatique)
                    </label>
                  </div>
                </div>
                <div style={{display:'flex',gap:10}}>
                  <button onClick={async()=>{
                    const fd = new FormData();
                    fd.append('file', form._file);
                    fd.append('code', form.code||'');
                    fd.append('titre', form.titre||'');
                    fd.append('type_document', form.type_document||'procedure');
                    fd.append('version', form.version||'v1');
                    fd.append('analyser_ia', form.analyser_ia?'true':'false');
                    try {
                      toast.info('⏳ Upload en cours...');
                      const {data}=await axios.post(`${API}/qhse/documents/upload`, fd, {headers:{'Content-Type':'multipart/form-data'}});
                      toast.success(`✓ ${data.action==='creation'?'Créé':'Mis à jour'}: ${data.code} — ${data.nb_mots} mots extraits`);
                      if (data.resume_ia) toast.info('🤖 Résumé IA généré !');
                      setShowForm(false); chargerOnglet('documents');
                    } catch(err) { toast.error(err.response?.data?.detail||'Erreur upload'); }
                  }} style={{background:'#059669',color:'#fff',border:'none',padding:'12px 28px',borderRadius:10,cursor:'pointer',fontWeight:800,flex:1}}>
                    ✓ Importer
                  </button>
                  <button onClick={()=>setShowForm(false)}
                    style={{background:'#f3f4f6',border:'none',padding:'12px 20px',borderRadius:10,cursor:'pointer'}}>
                    Annuler
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tableau documents */}
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:800}}>
              <thead>
                <tr style={{background:'#fffbeb'}}>
                  {['Code','Titre','Type','Processus','Version','Mots','Normes','IA','Statut','Actions'].map(h=>(
                    <th key={h} style={{padding:'10px 12px',textAlign:'left',fontWeight:700,color:'#92400e',borderBottom:'2px solid #fde68a',whiteSpace:'nowrap'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {documents.map((d,i)=>{
                  const ss=STATUT_COLORS[d.statut]||{bg:'#f3f4f6',tx:'#374151'};
                  return (
                    <tr key={d.id} style={{borderBottom:'1px solid #fffbeb',background:i%2===0?'#fff':'#fffdf5'}}>
                      <td style={{padding:'9px 12px',fontFamily:'monospace',fontWeight:700,color:'#b45309',fontSize:11}}>{d.code}</td>
                      <td style={{padding:'9px 12px',fontWeight:500,maxWidth:200}}>
                        <div>{d.titre}</div>
                        {d.extrait&&<div style={{fontSize:10,color:'#9ca3af',marginTop:2}} dangerouslySetInnerHTML={{__html:d.extrait}}/>}
                      </td>
                      <td style={{padding:'9px 12px',fontSize:11,color:'#6b7280'}}>{d.type_document}</td>
                      <td style={{padding:'9px 12px',fontSize:11,color:'#6b7280'}}>{d.processus_libelle||'—'}</td>
                      <td style={{padding:'9px 12px',textAlign:'center'}}><span style={{fontFamily:'monospace',background:'#f3f4f6',padding:'2px 6px',borderRadius:4,fontSize:11}}>{d.version}</span></td>
                      <td style={{padding:'9px 12px',textAlign:'center',fontSize:11,color:'#9ca3af'}}>{d.nb_mots||'—'}</td>
                      <td style={{padding:'9px 12px'}}><NormesBadges normes_applicables={d.normes_applicables}/></td>
                      <td style={{padding:'9px 12px',textAlign:'center'}}>
                        {d.resume_ia ? <span title={d.resume_ia} style={{cursor:'help',fontSize:16}}>🤖</span> : 
                         d.file_path ? <button onClick={async()=>{
                           try{toast.info('IA analyse...');await axios.post(`${API}/qhse/documents/${d.id}/analyser-ia`);chargerOnglet('documents');toast.success('Résumé généré !');}
                           catch{toast.error('Erreur IA');}
                         }} style={{background:'none',border:'1px solid #c7d2fe',borderRadius:6,padding:'2px 6px',cursor:'pointer',fontSize:10,color:'#4338ca'}}>Analyser</button> : '—'}
                      </td>
                      <td style={{padding:'9px 12px'}}><span style={{background:ss.bg,color:ss.tx,padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>{d.statut}</span></td>
                      <td style={{padding:'9px 12px'}}>
                        <div style={{display:'flex',gap:5}}>
                          {d.file_path&&<button onClick={async()=>{
                            try{telechargerSecurise(`${API}/qhse/documents/${d.id}/telecharger`, d.file_name || d.titre || 'document');}
                            catch{toast.error('Erreur téléchargement');}
                          }} style={{background:'#dbeafe',color:'#1d4ed8',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>⬇</button>}
                          {d.statut==='brouillon'&&<button onClick={async()=>{await axios.put(`${API}/qhse/documents/${d.id}/statut`,{statut:'approuve'});chargerOnglet('documents');toast.success('Approuvé');}}
                            style={{background:'#dcfce7',color:'#15803d',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>✓</button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {documents.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}>
              <div style={{fontSize:36,marginBottom:8}}>📄</div>
              <p style={{fontWeight:600}}>Aucun document</p>
              <p style={{fontSize:12}}>Importez votre ZIP existant ou uploadez un fichier</p>
            </div>}
          </div>
        </div>
      )}

      {/* ══ AUDITS ══ */}
      {onglet==='audits' && (
        <div>
          <div style={{display:'flex',justifyContent:'flex-end',marginBottom:16}}>
            <button onClick={()=>ouvrir('audit',{type_audit:'interne'})}
              style={{background:'#b45309',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
              + Planifier un audit
            </button>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:12}}>
            {audits.map(a=>{
              const ss=STATUT_COLORS[a.statut]||{bg:'#f3f4f6',tx:'#374151'};
              const nc=NORMES_COLORS[a.norme_auditee]||{bg:'#f3f4f6',tx:'#374151'};
              return (
                <div key={a.id} style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:16}}>
                  <div style={{display:'flex',justifyContent:'space-between',marginBottom:10}}>
                    <div>
                      <span style={{fontFamily:'monospace',fontWeight:800,color:'#b45309',fontSize:12}}>{a.numero_audit}</span>
                      <div style={{fontWeight:600,fontSize:13,marginTop:2}}>{a.titre}</div>
                    </div>
                    <span style={{background:ss.bg,color:ss.tx,padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>{a.statut}</span>
                  </div>
                  <div style={{display:'flex',gap:8,marginBottom:8}}>
                    {a.norme_auditee&&<span style={{background:nc.bg,color:nc.tx,padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>{a.norme_auditee}</span>}
                    <span style={{background:'#f3f4f6',color:'#374151',padding:'2px 8px',borderRadius:20,fontSize:10}}>{a.type_audit}</span>
                  </div>
                  <div style={{fontSize:11,color:'#6b7280',display:'grid',gridTemplateColumns:'1fr 1fr',gap:4}}>
                    <span>📅 {a.date_planifiee?new Date(a.date_planifiee).toLocaleDateString('fr-FR'):'Non planifié'}</span>
                    <span>⏱ {a.duree_jours}j</span>
                    <span>🔴 {a.nb_ecarts_majeurs||0} majeurs</span>
                    <span>🟡 {a.nb_ecarts_mineurs||0} mineurs</span>
                  </div>
                  <div style={{marginTop:10}}>
                    <button onClick={()=>ouvrir('audit',{...a})}
                      style={{background:'#fef3c7',color:'#92400e',border:'none',padding:'5px 12px',borderRadius:6,cursor:'pointer',fontSize:11,fontWeight:600}}>✏ Modifier</button>
                  </div>
                </div>
              );
            })}
            {audits.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af',gridColumn:'1/-1'}}><div style={{fontSize:36,marginBottom:8}}>🔍</div><p>Aucun audit planifié</p></div>}
          </div>
        </div>
      )}

      {/* ══ RISQUES ══ */}
      {onglet==='risques' && (
        <div>
          <div style={{display:'flex',justifyContent:'flex-end',marginBottom:16}}>
            <button onClick={()=>ouvrir('risque',{type:'risque',categorie:'qualite',probabilite:'1',gravite:'1',detectabilite:'1'})}
              style={{background:'#b45309',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
              + Nouveau risque/opportunité
            </button>
          </div>
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:600}}>
              <thead>
                <tr style={{background:'#fffbeb'}}>
                  {['Type','Titre','Catégorie','P','G','D','IPR','Criticité','Statut','Actions'].map(h=>(
                    <th key={h} style={{padding:'10px 12px',textAlign:'left',fontWeight:700,color:'#92400e',borderBottom:'2px solid #fde68a'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {risques.map((r,i)=>{
                  const ss=STATUT_COLORS[r.statut]||{bg:'#f3f4f6',tx:'#374151'};
                  return (
                    <tr key={r.id} style={{borderBottom:'1px solid #fffbeb',background:i%2===0?'#fff':'#fffdf5'}}>
                      <td style={{padding:'9px 12px'}}>
                        <span style={{background:r.type==='risque'?'#fee2e2':'#dcfce7',color:r.type==='risque'?'#dc2626':'#15803d',padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>
                          {r.type==='risque'?'⚠ Risque':'💡 Opportunité'}
                        </span>
                      </td>
                      <td style={{padding:'9px 12px',fontWeight:500,maxWidth:180}}>{r.titre}</td>
                      <td style={{padding:'9px 12px',fontSize:11,color:'#6b7280'}}>{r.categorie}</td>
                      <td style={{padding:'9px 12px',textAlign:'center',fontWeight:700}}>{r.probabilite}</td>
                      <td style={{padding:'9px 12px',textAlign:'center',fontWeight:700}}>{r.gravite}</td>
                      <td style={{padding:'9px 12px',textAlign:'center',fontWeight:700}}>{r.detectabilite}</td>
                      <td style={{padding:'9px 12px',textAlign:'center'}}><IPRBadge ipr={r.ipr}/></td>
                      <td style={{padding:'9px 12px',textAlign:'center'}}>
                        <span style={{fontWeight:700,color:parseInt(r.criticite||0)>=12?'#dc2626':parseInt(r.criticite||0)>=6?'#d97706':'#15803d'}}>
                          {r.criticite}
                        </span>
                      </td>
                      <td style={{padding:'9px 12px'}}><span style={{background:ss.bg,color:ss.tx,padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>{r.statut}</span></td>
                      <td style={{padding:'9px 12px'}}>
                        <button onClick={()=>ouvrir('risque',{...r})}
                          style={{background:'#fef3c7',color:'#92400e',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>✏</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {risques.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>🎯</div><p>Aucun risque identifié</p></div>}
          </div>
        </div>
      )}

      {/* ══ INDICATEURS ══ */}
      {onglet==='indicateurs' && (
        <div>
          <div style={{display:'flex',justifyContent:'flex-end',marginBottom:16}}>
            <button onClick={()=>ouvrir('indicateur',{frequence_mesure:'mensuel',sens:'hausse'})}
              style={{background:'#b45309',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
              + Nouvel indicateur
            </button>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))',gap:12}}>
            {indicateurs.map(ind=>{
              const val = parseFloat(ind.derniere_valeur||0);
              const obj = parseFloat(ind.objectif_valeur||0);
              const pct = obj > 0 ? Math.min(100, (val/obj)*100) : 0;
              const ok = ind.sens==='hausse' ? val >= obj : val <= obj;
              return (
                <div key={ind.id} style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:16}}>
                  <div style={{display:'flex',justifyContent:'space-between',marginBottom:8}}>
                    <div>
                      <span style={{fontFamily:'monospace',fontWeight:800,color:'#b45309',fontSize:11}}>{ind.code}</span>
                      <div style={{fontWeight:600,fontSize:13,marginTop:2}}>{ind.libelle}</div>
                    </div>
                    {ind.norme_associee&&<span style={{background:NORMES_COLORS[ind.norme_associee]?.bg||'#f3f4f6',color:NORMES_COLORS[ind.norme_associee]?.tx||'#374151',padding:'2px 6px',borderRadius:20,fontSize:10,fontWeight:700}}>{ind.norme_associee}</span>}
                  </div>
                  <div style={{display:'flex',justifyContent:'space-between',marginBottom:8}}>
                    <div style={{textAlign:'center'}}>
                      <div style={{fontSize:22,fontWeight:800,color:ok?'#15803d':'#dc2626'}}>{val.toFixed(1)}</div>
                      <div style={{fontSize:10,color:'#9ca3af'}}>{ind.unite||'—'}</div>
                    </div>
                    <div style={{textAlign:'center'}}>
                      <div style={{fontSize:14,fontWeight:600,color:'#6b7280'}}>/{obj.toFixed(1)}</div>
                      <div style={{fontSize:10,color:'#9ca3af'}}>objectif</div>
                    </div>
                    <div style={{textAlign:'center'}}>
                      <div style={{fontSize:14,fontWeight:700,color:ok?'#15803d':'#dc2626'}}>{ok?'✓':'✗'}</div>
                      <div style={{fontSize:10,color:'#9ca3af'}}>{pct.toFixed(0)}%</div>
                    </div>
                  </div>
                  <div style={{background:'#f3f4f6',borderRadius:20,height:6,marginBottom:8}}>
                    <div style={{background:ok?'#15803d':'#dc2626',borderRadius:20,height:6,width:`${Math.min(100,pct)}%`,transition:'width 0.3s'}}/>
                  </div>
                  <div style={{fontSize:10,color:'#9ca3af'}}>{ind.frequence_mesure} | {ind.processus_libelle||'—'}</div>
                </div>
              );
            })}
            {indicateurs.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af',gridColumn:'1/-1'}}><div style={{fontSize:36,marginBottom:8}}>📈</div><p>Aucun indicateur — définissez vos KPIs QHSE</p></div>}
          </div>
        </div>
      )}

      {/* ══ SST ══ */}
      {onglet==='sst' && (
        <div>
          <div style={{display:'flex',justifyContent:'flex-end',marginBottom:16}}>
            <button onClick={()=>ouvrir('accident',{type:'incident',gravite_sst:'leger'})}
              style={{background:'#dc2626',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
              🚨 Déclarer un accident/incident
            </button>
          </div>
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:600}}>
              <thead>
                <tr style={{background:'#fef2f2'}}>
                  {['N°','Type','Gravité','Titre','Date','Victime','Jours arrêt','Statut','Actions'].map(h=>(
                    <th key={h} style={{padding:'10px 12px',textAlign:'left',fontWeight:700,color:'#dc2626',borderBottom:'2px solid #fecaca',whiteSpace:'nowrap'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {accidents.map((a,i)=>{
                  const gs = {
                    leger:{bg:'#fef3c7',tx:'#92400e'},
                    moyen:{bg:'#fed7aa',tx:'#c2410c'},
                    grave:{bg:'#fee2e2',tx:'#dc2626'},
                    mortel:{bg:'#7f1d1d',tx:'#fff'},
                    sans_arret:{bg:'#f3f4f6',tx:'#6b7280'},
                  }[a.gravite_sst]||{bg:'#f3f4f6',tx:'#374151'};
                  const ss=STATUT_COLORS[a.statut]||{bg:'#f3f4f6',tx:'#374151'};
                  return (
                    <tr key={a.id} style={{borderBottom:'1px solid #fef2f2',background:i%2===0?'#fff':'#fff5f5'}}>
                      <td style={{padding:'9px 12px',fontFamily:'monospace',fontWeight:700,color:'#dc2626',fontSize:11}}>{a.numero}</td>
                      <td style={{padding:'9px 12px',fontSize:11}}>{a.type}</td>
                      <td style={{padding:'9px 12px'}}><span style={{background:gs.bg,color:gs.tx,padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>{a.gravite_sst}</span></td>
                      <td style={{padding:'9px 12px',fontWeight:500}}>{a.titre}</td>
                      <td style={{padding:'9px 12px',fontSize:11,color:'#6b7280'}}>{new Date(a.date_accident).toLocaleDateString('fr-FR')}</td>
                      <td style={{padding:'9px 12px',fontSize:11}}>{a.victime_nom||a.victime_nom_user||'—'}</td>
                      <td style={{padding:'9px 12px',textAlign:'center',fontWeight:700,color:a.nb_jours_arret>0?'#dc2626':'#6b7280'}}>{a.nb_jours_arret||0}</td>
                      <td style={{padding:'9px 12px'}}><span style={{background:ss.bg,color:ss.tx,padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>{a.statut}</span></td>
                      <td style={{padding:'9px 12px'}}>
                        <button onClick={()=>ouvrir('accident',{...a})}
                          style={{background:'#fef3c7',color:'#92400e',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>✏</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {accidents.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>🦺</div><p>Aucun accident/incident déclaré</p></div>}
          </div>
        </div>
      )}

      {/* ══ HABILITATIONS ══ */}
      {onglet==='habilitations' && (
        <div>
          <div style={{display:'flex',justifyContent:'flex-end',marginBottom:16}}>
            <button onClick={()=>ouvrir('habilitation',{})}
              style={{background:'#b45309',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
              + Nouvelle habilitation
            </button>
          </div>
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:600}}>
              <thead>
                <tr style={{background:'#fffbeb'}}>
                  {['Employé','Type habilitation','N°','Organisme','Obtention','Expiration','Statut'].map(h=>(
                    <th key={h} style={{padding:'10px 12px',textAlign:'left',fontWeight:700,color:'#92400e',borderBottom:'2px solid #fde68a'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {habilitations.map((h,i)=>{
                  const exp = h.date_expiration ? new Date(h.date_expiration) : null;
                  const joursRestants = exp ? Math.ceil((exp - new Date())/86400000) : null;
                  const expColor = joursRestants !== null ? (joursRestants < 0 ? '#dc2626' : joursRestants < 30 ? '#d97706' : '#15803d') : '#9ca3af';
                  const ss=STATUT_COLORS[h.statut]||{bg:'#f3f4f6',tx:'#374151'};
                  return (
                    <tr key={h.id} style={{borderBottom:'1px solid #fffbeb',background:i%2===0?'#fff':'#fffdf5'}}>
                      <td style={{padding:'9px 12px',fontWeight:600}}>{h.nom} {h.prenom}</td>
                      <td style={{padding:'9px 12px'}}>{h.type_habilitation}</td>
                      <td style={{padding:'9px 12px',fontFamily:'monospace',fontSize:11}}>{h.numero||'—'}</td>
                      <td style={{padding:'9px 12px',fontSize:11,color:'#6b7280'}}>{h.organisme_delivrant||'—'}</td>
                      <td style={{padding:'9px 12px',fontSize:11,color:'#6b7280'}}>{h.date_obtention?new Date(h.date_obtention).toLocaleDateString('fr-FR'):'—'}</td>
                      <td style={{padding:'9px 12px',fontWeight:700,color:expColor}}>
                        {exp?exp.toLocaleDateString('fr-FR'):'—'}
                        {joursRestants!==null&&<span style={{fontSize:10,marginLeft:4}}>({joursRestants}j)</span>}
                      </td>
                      <td style={{padding:'9px 12px'}}><span style={{background:ss.bg,color:ss.tx,padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>{h.statut}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {habilitations.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>🏅</div><p>Aucune habilitation enregistrée</p></div>}
          </div>
        </div>
      )}

      {/* ══ FORMULAIRES MODAUX ══ */}
      {showForm && (
        <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'rgba(0,0,0,0.5)',zIndex:1000,display:'flex',alignItems:'flex-start',justifyContent:'center',paddingTop:60,overflowY:'auto'}}>
          <div style={{background:'#fff',borderRadius:14,width:'95%',maxWidth:700,padding:24,maxHeight:'85vh',overflowY:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:20}}>
              <h3 style={{margin:0,color:'#b45309',fontSize:16,fontWeight:800}}>
                {formType==='processus'?'🗺 Processus':
                 formType==='nc'?'⚠ Non-conformité':
                 formType==='document'?'📄 Document':
                 formType==='audit'?'🔍 Audit':
                 formType==='risque'?'🎯 Risque/Opportunité':
                 formType==='indicateur'?'📈 Indicateur':
                 formType==='accident'?'🚨 Accident/Incident':
                 '🏅 Habilitation'}
              </h3>
              <button onClick={()=>setShowForm(false)} style={{background:'none',border:'none',fontSize:20,cursor:'pointer',color:'#9ca3af'}}>✕</button>
            </div>

            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12,marginBottom:16}}>

              {/* PROCESSUS */}
              {formType==='processus' && <>
                <F label="Code *" k="code" ph="PROC-001" required/>
                <F label="Libellé *" k="libelle" ph="Management de la qualité" required/>
                <S label="Type *" k="type_processus" required opts={[
                  {v:'management',l:'🎯 Management'},{v:'realisation',l:'⚙ Réalisation'},{v:'support',l:'🔧 Support'}
                ]}/>
                <S label="Pilote" k="pilote_id" opts={utilisateurs.map(u=>({v:u.id,l:`${u.prenom} ${u.nom}`}))}/>
                <S label="Co-pilote" k="copilote_id" opts={utilisateurs.map(u=>({v:u.id,l:`${u.prenom} ${u.nom}`}))}/>
                <F label="Version" k="version" ph="v1"/>
                <div style={{gridColumn:'1/-1'}}><F label="Finalité" k="finalite" ph="Décrire la finalité du processus"/></div>
                <div style={{gridColumn:'1/-1'}}><F label="Données d'entrée" k="donnees_entree" ph="Commandes clients, exigences réglementaires..."/></div>
                <div style={{gridColumn:'1/-1'}}><F label="Données de sortie" k="donnees_sortie" ph="Produits conformes, rapports, enregistrements..."/></div>
              </>}

              {/* NON-CONFORMITÉ */}
              {formType==='nc' && <>
                <F label="Titre *" k="titre" ph="Description courte de la NC" required/>
                <S label="Source" k="source" opts={[
                  {v:'interne',l:'Interne'},{v:'client',l:'Client'},{v:'audit_interne',l:'Audit interne'},
                  {v:'audit_externe',l:'Audit externe'},{v:'fournisseur',l:'Fournisseur'},
                  {v:'accident',l:'Accident'},{v:'inspection',l:'Inspection'}
                ]}/>
                <S label="Type" k="type_nc" opts={[
                  {v:'qualite',l:'Qualité'},{v:'securite',l:'Sécurité'},
                  {v:'environnement',l:'Environnement'},{v:'alimentaire',l:'Alimentaire'},{v:'reglementaire',l:'Réglementaire'}
                ]}/>
                <S label="Gravité" k="gravite" opts={[
                  {v:'observation',l:'Observation'},{v:'mineure',l:'Mineure'},{v:'majeure',l:'Majeure'},{v:'critique',l:'Critique'}
                ]}/>
                <S label="Processus" k="processus_id" opts={processus.map(p=>({v:p.id,l:`${p.code} — ${p.libelle}`}))}/>
                <F label="Produit concerné" k="produit_concerne" ph="Réf. produit"/>
                <F label="N° Lot" k="lot_concerne" ph="LOT-2026-001"/>
                <F label="Date détection" k="date_detection" type="date"/>
                <S label="Responsable traitement" k="responsable_traitement_id" opts={utilisateurs.map(u=>({v:u.id,l:`${u.prenom} ${u.nom}`}))}/>
                <div style={{gridColumn:'1/-1'}}><label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Description</label>
                  <textarea value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})} rows={3}
                    style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box',resize:'vertical'}}/></div>
                <div style={{gridColumn:'1/-1'}}><label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Action immédiate</label>
                  <textarea value={form.action_immediate||''} onChange={e=>setForm({...form,action_immediate:e.target.value})} rows={2}
                    style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box',resize:'vertical'}}/></div>
                <div style={{gridColumn:'1/-1'}}><label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Action corrective</label>
                  <textarea value={form.action_corrective||''} onChange={e=>setForm({...form,action_corrective:e.target.value})} rows={2}
                    style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box',resize:'vertical'}}/></div>
                <div style={{background:'#f8f9ff',borderRadius:8,padding:12,gridColumn:'1/-1'}}>
                  <div style={{fontSize:11,fontWeight:700,color:'#4338ca',marginBottom:10}}>Cotation AMDEC (IPR = G × O × D)</div>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}>
                    {[['Gravité (1-5)','gravite_score'],['Occurrence (1-5)','occurrence_score'],['Détectabilité (1-5)','detectabilite_score']].map(([label,k])=>(
                      <div key={k}>
                        <label style={{fontSize:10,fontWeight:600,display:'block',marginBottom:3}}>{label}</label>
                        <input type="number" min="1" max="5" value={form[k]||1} onChange={e=>setForm({...form,[k]:parseInt(e.target.value)||1})}
                          style={{width:'100%',border:'1px solid #d1d5db',borderRadius:6,padding:'8px',fontSize:13,textAlign:'center',boxSizing:'border-box'}}/>
                      </div>
                    ))}
                  </div>
                  <div style={{textAlign:'center',marginTop:8,fontSize:13,fontWeight:800,color:'#4338ca'}}>
                    IPR = {(form.gravite_score||1)*(form.occurrence_score||1)*(form.detectabilite_score||1)}
                  </div>
                </div>
              </>}

              {/* DOCUMENT */}
              {formType==='document' && <>
                <F label="Code *" k="code" ph="PRO-QUA-001" required/>
                <F label="Titre *" k="titre" ph="Procédure de contrôle qualité" required/>
                <S label="Type" k="type_document" opts={[
                  {v:'procedure',l:'Procédure'},{v:'instruction',l:'Instruction de travail'},
                  {v:'formulaire',l:'Formulaire'},{v:'enregistrement',l:'Enregistrement'},
                  {v:'plan',l:'Plan'},{v:'manuel',l:'Manuel'},{v:'specification',l:'Spécification'},{v:'autre',l:'Autre'}
                ]}/>
                <S label="Processus" k="processus_id" opts={processus.map(p=>({v:p.id,l:`${p.code} — ${p.libelle}`}))}/>
                <F label="Version" k="version" ph="v1"/>
                <F label="Date prochaine révision" k="date_prochaine_revision" type="date"/>
                <S label="Rédacteur" k="redacteur_id" opts={utilisateurs.map(u=>({v:u.id,l:`${u.prenom} ${u.nom}`}))}/>
                <S label="Approbateur" k="approbateur_id" opts={utilisateurs.map(u=>({v:u.id,l:`${u.prenom} ${u.nom}`}))}/>
                <div style={{gridColumn:'1/-1'}}><F label="Mots-clés" k="mots_cles" ph="qualité, contrôle, réception..."/></div>
              </>}

              {/* AUDIT */}
              {formType==='audit' && <>
                <F label="Titre *" k="titre" ph="Audit ISO 9001 — Production" required/>
                <S label="Type" k="type_audit" opts={[
                  {v:'interne',l:'Interne'},{v:'externe',l:'Externe'},{v:'fournisseur',l:'Fournisseur'},
                  {v:'certification',l:'Certification'},{v:'surveillance',l:'Surveillance'}
                ]}/>
                <S label="Norme auditée" k="norme_auditee" opts={normes.map(n=>({v:n.code,l:`${n.code} — ${n.libelle}`}))}/>
                <F label="Date planifiée" k="date_planifiee" type="date"/>
                <F label="Durée (jours)" k="duree_jours" type="number" ph="1"/>
                <S label="Chef auditeur" k="auditeur_chef_id" opts={utilisateurs.map(u=>({v:u.id,l:`${u.prenom} ${u.nom}`}))}/>
                {form.id && <>
                  <S label="Statut" k="statut" opts={[
                    {v:'planifie',l:'Planifié'},{v:'en_cours',l:'En cours'},{v:'realise',l:'Réalisé'},{v:'clos',l:'Clos'}
                  ]}/>
                  <F label="Écarts majeurs" k="nb_ecarts_majeurs" type="number" ph="0"/>
                  <F label="Écarts mineurs" k="nb_ecarts_mineurs" type="number" ph="0"/>
                  <F label="Observations" k="nb_observations" type="number" ph="0"/>
                  <div style={{gridColumn:'1/-1'}}><label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Conclusion</label>
                    <textarea value={form.conclusion||''} onChange={e=>setForm({...form,conclusion:e.target.value})} rows={3}
                      style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box',resize:'vertical'}}/></div>
                </>}
              </>}

              {/* RISQUE */}
              {formType==='risque' && <>
                <S label="Type" k="type" opts={[{v:'risque',l:'⚠ Risque'},{v:'opportunite',l:'💡 Opportunité'}]}/>
                <S label="Catégorie" k="categorie" opts={[
                  {v:'qualite',l:'Qualité'},{v:'securite',l:'Sécurité'},{v:'environnement',l:'Environnement'},
                  {v:'alimentaire',l:'Alimentaire'},{v:'strategique',l:'Stratégique'},{v:'operationnel',l:'Opérationnel'}
                ]}/>
                <F label="Titre *" k="titre" ph="Description du risque" required/>
                <S label="Norme" k="norme_ref" opts={normes.map(n=>({v:n.code,l:n.code}))}/>
                <S label="Processus" k="processus_id" opts={processus.map(p=>({v:p.id,l:`${p.code} — ${p.libelle}`}))}/>
                <S label="Responsable" k="responsable_id" opts={utilisateurs.map(u=>({v:u.id,l:`${u.prenom} ${u.nom}`}))}/>
                <F label="Échéance" k="date_echeance" type="date"/>
                <div style={{background:'#f8f9ff',borderRadius:8,padding:12,gridColumn:'1/-1'}}>
                  <div style={{fontSize:11,fontWeight:700,color:'#4338ca',marginBottom:10}}>Cotation (1 à 5)</div>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}>
                    {[['Probabilité','probabilite'],['Gravité','gravite'],['Détectabilité','detectabilite']].map(([l,k])=>(
                      <div key={k}>
                        <label style={{fontSize:10,fontWeight:600,display:'block',marginBottom:3}}>{l}</label>
                        <input type="number" min="1" max="5" value={form[k]||1} onChange={e=>setForm({...form,[k]:parseInt(e.target.value)||1})}
                          style={{width:'100%',border:'1px solid #d1d5db',borderRadius:6,padding:'8px',fontSize:13,textAlign:'center',boxSizing:'border-box'}}/>
                      </div>
                    ))}
                  </div>
                  <div style={{textAlign:'center',marginTop:8,fontSize:13,fontWeight:800,color:'#4338ca'}}>
                    Criticité = {(form.probabilite||1)*(form.gravite||1)} | IPR = {(form.probabilite||1)*(form.gravite||1)*(form.detectabilite||1)}
                  </div>
                </div>
                <div style={{gridColumn:'1/-1'}}><label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Plan de traitement</label>
                  <textarea value={form.plan_traitement||''} onChange={e=>setForm({...form,plan_traitement:e.target.value})} rows={3}
                    style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box',resize:'vertical'}}/></div>
              </>}

              {/* INDICATEUR */}
              {formType==='indicateur' && <>
                <F label="Code *" k="code" ph="IND-QUA-001" required/>
                <F label="Libellé *" k="libelle" ph="Taux de conformité produit" required/>
                <S label="Norme" k="norme_associee" opts={normes.map(n=>({v:n.code,l:n.code}))}/>
                <S label="Processus" k="processus_id" opts={processus.map(p=>({v:p.id,l:`${p.code} — ${p.libelle}`}))}/>
                <F label="Unité" k="unite" ph="%, ppm, nombre..."/>
                <F label="Objectif" k="objectif_valeur" type="number" ph="0"/>
                <F label="Seuil alerte" k="seuil_alerte" type="number" ph="0"/>
                <S label="Sens" k="sens" opts={[{v:'hausse',l:'↑ Hausse = Bon'},{v:'baisse',l:'↓ Baisse = Bon'}]}/>
                <S label="Fréquence" k="frequence_mesure" opts={[
                  {v:'journalier',l:'Journalier'},{v:'hebdo',l:'Hebdomadaire'},
                  {v:'mensuel',l:'Mensuel'},{v:'trimestriel',l:'Trimestriel'},{v:'annuel',l:'Annuel'}
                ]}/>
                <S label="Responsable" k="responsable_id" opts={utilisateurs.map(u=>({v:u.id,l:`${u.prenom} ${u.nom}`}))}/>
                <F label="Formule de calcul" k="formule" ph="NC closes / NC totales * 100"/>
              </>}

              {/* ACCIDENT */}
              {formType==='accident' && <>
                <S label="Type" k="type" opts={[
                  {v:'accident',l:'🔴 Accident'},{v:'incident',l:'🟡 Incident'},
                  {v:'presqu_accident',l:'🟠 Presqu-accident'},{v:'maladie_pro',l:'🔵 Maladie pro'},
                  {v:'danger_grave',l:'⛔ Danger grave'}
                ]}/>
                <S label="Gravité" k="gravite_sst" opts={[
                  {v:'sans_arret',l:'Sans arrêt'},{v:'leger',l:'Léger'},{v:'moyen',l:'Moyen'},
                  {v:'grave',l:'Grave'},{v:'mortel',l:'Mortel'}
                ]}/>
                <F label="Titre *" k="titre" ph="Description courte" required/>
                <F label="Date" k="date_accident" type="datetime-local"/>
                <S label="Atelier" k="atelier_id" opts={ateliers.map(a=>({v:String(a.id),l:`${a.code} — ${a.libelle}`}))}/>
                <F label="Victime" k="victime_nom" ph="Nom de la victime"/>
                <F label="Jours d'arrêt" k="nb_jours_arret" type="number" ph="0"/>
                <div style={{gridColumn:'1/-1'}}><label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Description</label>
                  <textarea value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})} rows={3}
                    style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box',resize:'vertical'}}/></div>
                <div style={{gridColumn:'1/-1'}}><label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Cause immédiate</label>
                  <textarea value={form.cause_immediate||''} onChange={e=>setForm({...form,cause_immediate:e.target.value})} rows={2}
                    style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box',resize:'vertical'}}/></div>
                <div style={{gridColumn:'1/-1'}}><label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Action immédiate</label>
                  <textarea value={form.action_immediate||''} onChange={e=>setForm({...form,action_immediate:e.target.value})} rows={2}
                    style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box',resize:'vertical'}}/></div>
              </>}

              {/* HABILITATION */}
              {formType==='habilitation' && <>
                <S label="Employé *" k="utilisateur_id" required opts={utilisateurs.map(u=>({v:u.id,l:`${u.prenom} ${u.nom}`}))}/>
                <F label="Type habilitation *" k="type_habilitation" ph="CACES R489, Habilitation électrique..." required/>
                <F label="N° habilitation" k="numero" ph="HE-B1-2026-001"/>
                <F label="Organisme" k="organisme_delivrant" ph="AFPA, APAVE..."/>
                <F label="Date obtention" k="date_obtention" type="date"/>
                <F label="Date expiration" k="date_expiration" type="date"/>
                <div style={{gridColumn:'1/-1'}}><F label="Notes" k="notes" ph="Conditions, restrictions..."/></div>
              </>}

            </div>

            <div style={{display:'flex',gap:10,paddingTop:16,borderTop:'1px solid #f3f4f6'}}>
              <button onClick={sauvegarder}
                style={{background:'#b45309',color:'#fff',border:'none',padding:'12px 32px',borderRadius:10,cursor:'pointer',fontWeight:800,fontSize:14}}>
                ✓ Enregistrer
              </button>
              <button onClick={()=>setShowForm(false)}
                style={{background:'#f3f4f6',border:'none',padding:'12px 20px',borderRadius:10,cursor:'pointer'}}>
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AssistantIA() {
  const [conversations, setConversations] = React.useState(() => {
    try { return JSON.parse(localStorage.getItem('naido_ia_convs') || '[]'); } catch { return []; }
  });
  const [convActuelle, setConvActuelle] = React.useState(null);
  const [messages, setMessages] = React.useState([
    { role:'assistant', content:"Bonjour ! Je suis l'assistant de NAI. Je réponds à partir des données de l'entreprise, uniquement dans les domaines auxquels votre rôle donne accès. Calcul local : aucun service externe. Posez votre question, ou tapez « mes droits »." }
  ]);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [showHistory, setShowHistory] = React.useState(false);
  const messagesEndRef = React.useRef(null);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior:'smooth' });
  }, [messages]);

  // Sauvegarder conversation dans localStorage
  const sauvegarderConv = (msgs) => {
    if (msgs.length <= 1) return;
    const titre = msgs[1]?.content?.slice(0,50) || 'Conversation';
    const conv = {
      id: convActuelle || Date.now(),
      titre,
      date: new Date().toLocaleDateString('fr-FR'),
      messages: msgs
    };
    setConvActuelle(conv.id);
    setConversations(prev => {
      const updated = [conv, ...prev.filter(c => c.id !== conv.id)].slice(0,20);
      try { localStorage.setItem('naido_ia_convs', JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  // Questions rapides : calculees dans la base, filtrees selon les droits de la personne
  const ACTIONS_RAPIDES = [
    { label:'📦 Bons à envoyer',      question:'Combien de bons à envoyer au fournisseur ?' },
    { label:'📥 À réceptionner',      question:'Commandes à réceptionner' },
    { label:'💰 Achats du mois',      question:'Montant des achats du mois' },
    { label:'📈 CA du mois',          question:'CA du mois' },
    { label:'📊 Graphique ventes',    question:'Graphique des ventes du mois' },
    { label:'🔔 Alertes non lues',    question:'Alertes non lues' },
    { label:'🧪 Non-conformités',     question:'Non-conformités ouvertes' },
    { label:'🧾 Mes droits',          question:'Mes droits' },
  ];

  const envoyer = async (msgText=null, endpoint='/assistant/ask', payload=null) => {
    const texte = msgText || input.trim();
    if (!texte && !payload) return;
    setLoading(true);
    const userMsg = { role:'user', content: texte || 'Action rapide' };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    try {
      const body = payload || { question: texte };
      const { data } = await axios.post(`${API}${endpoint}`, body);
      if (data.erreur) {
        const errMsg = { role:'assistant', content:`❌ ${data.erreur}` };
        const finalMsgs = [...newMessages, errMsg];
        setMessages(finalMsgs);
      } else {
        const assistantMsg = { role:'assistant', content: data.text || data.reponse || data, graph: data.graph || null };
        const finalMsgs = [...newMessages, assistantMsg];
        setMessages(finalMsgs);
        sauvegarderConv(finalMsgs);
      }
    } catch(e) {
      setMessages(prev => [...prev, { role:'assistant', content:`❌ Erreur: ${e.response?.data?.detail || e.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  const nouvelleConv = () => {
    setMessages([{ role:'assistant', content:"Nouvelle conversation. Comment puis-je vous aider ?" }]);
    setConvActuelle(null);
    setShowHistory(false);
  };

  const chargerConv = (conv) => {
    setMessages(conv.messages);
    setConvActuelle(conv.id);
    setShowHistory(false);
  };

  const formater = (texte) => {
    if (!texte) return '';
    return String(texte)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br/>')
      .replace(/^(\d+)\.\s/gm, '<br/><strong>$1.</strong> ');
  };

  return (
    <div style={{display:'flex',gap:12,height:'calc(100vh - 120px)'}}>
      
      {/* Panneau historique */}
      {showHistory && (
        <div style={{width:260,background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',display:'flex',flexDirection:'column',overflow:'hidden'}}>
          <div style={{padding:'12px 16px',borderBottom:'1px solid #e5e7eb',fontWeight:700,color:'#4338ca',fontSize:13,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            📋 Historique
            <button onClick={nouvelleConv} style={{background:'#4338ca',color:'#fff',border:'none',padding:'4px 10px',borderRadius:6,cursor:'pointer',fontSize:11,fontWeight:700}}>+ Nouveau</button>
          </div>
          <div style={{flex:1,overflowY:'auto',padding:8}}>
            {conversations.length === 0 ? (
              <div style={{textAlign:'center',padding:20,color:'#9ca3af',fontSize:12}}>Aucune conversation</div>
            ) : conversations.map(c=>(
              <div key={c.id} onClick={()=>chargerConv(c)}
                style={{padding:'8px 10px',borderRadius:8,cursor:'pointer',marginBottom:4,
                  background:convActuelle===c.id?'#eff6ff':'#f8f9ff',
                  border:convActuelle===c.id?'1px solid #bfdbfe':'1px solid transparent'}}>
                <div style={{fontSize:12,fontWeight:600,color:'#1d4ed8',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{c.titre}</div>
                <div style={{fontSize:10,color:'#9ca3af',marginTop:2}}>{c.date} · {c.messages?.length} messages</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Zone principale */}
      <div style={{flex:1,display:'flex',flexDirection:'column'}}>
        {/* Header */}
        <div style={{background:'linear-gradient(135deg,#4338ca,#6366f1)',borderRadius:12,padding:'12px 16px',marginBottom:10,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div>
            <div style={{fontWeight:800,color:'#fff',fontSize:14}}>🤖 Assistant IA NAI</div>
            <div style={{color:'#c7d2fe',fontSize:11}}>Calcul local · selon vos droits</div>
          </div>
          <div style={{display:'flex',gap:8}}>
            <button onClick={()=>setShowHistory(!showHistory)}
              style={{background:'rgba(255,255,255,0.2)',border:'none',color:'#fff',padding:'6px 12px',borderRadius:8,cursor:'pointer',fontSize:11,fontWeight:600}}>
              📋 {conversations.length}
            </button>
            <button onClick={nouvelleConv}
              style={{background:'rgba(255,255,255,0.2)',border:'none',color:'#fff',padding:'6px 12px',borderRadius:8,cursor:'pointer',fontSize:11}}>
              ✨ Nouveau
            </button>
          </div>
        </div>

        {/* Actions rapides */}
        <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:8}}>
          {ACTIONS_RAPIDES.map((a,i)=>(
            <button key={i} onClick={()=>envoyer(a.question)}
              style={{background:'#f0f4ff',color:'#4338ca',border:'1px solid #c7d2fe',padding:'5px 10px',borderRadius:20,cursor:'pointer',fontSize:11,fontWeight:600,whiteSpace:'nowrap'}}>
              {a.label}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div style={{flex:1,overflowY:'auto',background:'#f8f9ff',borderRadius:12,border:'1px solid #e5e7eb',padding:12,display:'flex',flexDirection:'column',gap:10}}>
          {messages.map((m,i)=>(
            <div key={i} style={{display:'flex',justifyContent:m.role==='user'?'flex-end':'flex-start'}}>
              <div style={{
                maxWidth:'82%',
                background:m.role==='user'?'#4338ca':'#fff',
                color:m.role==='user'?'#fff':'#1f2937',
                borderRadius:m.role==='user'?'14px 14px 4px 14px':'14px 14px 14px 4px',
                padding:'10px 14px',
                boxShadow:'0 1px 4px rgba(0,0,0,0.06)',
                border:m.role==='user'?'none':'1px solid #e5e7eb',
                fontSize:13, lineHeight:1.6
              }}>
                <div dangerouslySetInnerHTML={{__html:formater(m.content)}}/>
                {m.graph && (() => {
                  const max = Math.max(1, ...m.graph.values);
                  return (
                    <div style={{marginTop:10}}>
                      <div style={{fontWeight:700,fontSize:12,marginBottom:6}}>{m.graph.title}</div>
                      <div style={{display:'flex',alignItems:'flex-end',gap:3,height:140,borderBottom:'1px solid #e5e7eb',overflowX:'auto'}}>
                        {m.graph.values.map((v,k)=>(
                          <div key={k} title={`${m.graph.labels[k]} : ${v.toLocaleString('fr-FR')} FCFA`}
                            style={{flex:'1 0 14px',minWidth:14,background:'#4338ca',borderRadius:'3px 3px 0 0',height:`${Math.max(2,(v/max)*130)}px`}}/>
                        ))}
                      </div>
                      <div style={{display:'flex',gap:3,overflowX:'auto',fontSize:9,color:'#6b7280',marginTop:3}}>
                        {m.graph.labels.map((l,k)=>(<div key={k} style={{flex:'1 0 14px',minWidth:14,textAlign:'center'}}>{l}</div>))}
                      </div>
                      <div style={{fontSize:11,color:'#6b7280',marginTop:6}}>Total : {m.graph.values.reduce((a,b)=>a+b,0).toLocaleString('fr-FR')} FCFA</div>
                    </div>
                  );
                })()}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{display:'flex',justifyContent:'flex-start'}}>
              <div style={{background:'#fff',borderRadius:'14px 14px 14px 4px',padding:'10px 14px',border:'1px solid #e5e7eb',fontSize:13,color:'#9ca3af',display:'flex',gap:4,alignItems:'center'}}>
                <span>L'IA analyse vos données</span>
                {[0,1,2].map(i=>(
                  <div key={i} style={{width:6,height:6,borderRadius:'50%',background:'#6366f1',opacity:0.6}}/>
                ))}
              </div>
            </div>
          )}
          <div ref={messagesEndRef}/>
        </div>

        {/* Saisie */}
        <div style={{display:'flex',gap:8,marginTop:8}}>
          <input value={input} onChange={e=>setInput(e.target.value)}
            onKeyDown={e=>e.key==='Enter'&&!e.shiftKey&&envoyer()}
            placeholder="Posez votre question... (Entrée pour envoyer)"
            style={{flex:1,border:'2px solid #c7d2fe',borderRadius:10,padding:'10px 14px',fontSize:13,outline:'none'}}
            disabled={loading}/>
          <button onClick={()=>envoyer()} disabled={loading||!input.trim()}
            style={{background:loading||!input.trim()?'#d1d5db':'#4338ca',color:'#fff',border:'none',padding:'10px 18px',borderRadius:10,cursor:loading||!input.trim()?'default':'pointer',fontWeight:700,fontSize:13}}>
            {loading?'⏳':'▶'}
          </button>
        </div>
      </div>
    </div>
  );
}

function CoutMachineLigne({ m, onSave }) {
  const [val, setVal] = useState(m.cout_horaire_fcfa == null ? '' : String(Number(m.cout_horaire_fcfa)));
  const provisoire = m.cout_horaire_fcfa == null;
  return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,padding:'8px 0',borderBottom:'1px solid #f3f4f6'}}>
      <div>
        <div style={{fontWeight:700,fontSize:13}}>{m.nom}</div>
        <div style={{fontSize:10,color:'#6b7280'}}>{m.code} · {provisoire ? 'valeur provisoire' : 'coût propre'}</div>
      </div>
      <div style={{display:'flex',gap:6,alignItems:'center'}}>
        <input value={val} onChange={e=>setVal(e.target.value)} placeholder="FCFA/h"
          style={{width:120,border:'1px solid #d1d5db',borderRadius:8,padding:'6px 8px',fontSize:13}}/>
        <button onClick={()=>onSave(m, val)}
          style={{background:'#0369a1',color:'#fff',border:'none',padding:'6px 12px',borderRadius:8,cursor:'pointer',fontWeight:700,fontSize:12}}>Enregistrer</button>
      </div>
    </div>
  );
}

export function EcransParPoste({ onClose }) {
  const [d, setD] = useState(null);
  const [saisie, setSaisie] = useState({});
  const [initial, setInitial] = useState({});
  useEffect(() => {
    axios.get(`${API}/droits/ecrans`).then(r => {
      setD(r.data);
      setSaisie(JSON.parse(JSON.stringify(r.data.matrice || {})));
      setInitial(JSON.parse(JSON.stringify(r.data.matrice || {})));
    }).catch(e => toast.error(e.response?.data?.error || 'Erreur de chargement'));
  }, []);
  const lire = (m, p, e) => (m[p] && m[p][e]) || { voir: false, modifier: false };
  const changer = (p, e, patch) => setSaisie(s => {
    const cur = { ...lire(s, p, e), ...patch };
    if (cur.modifier) cur.voir = true;
    if (!cur.voir) cur.modifier = false;
    return { ...s, [p]: { ...(s[p] || {}), [e]: cur } };
  });
  const enregistrer = async () => {
    const changements = [];
    for (const p of d.postes) for (const ec of d.ecrans) {
      const a = lire(saisie, p.code, ec.id), b = lire(initial, p.code, ec.id);
      if (a.voir !== b.voir || a.modifier !== b.modifier) changements.push({ poste: p.code, ecran: ec.id, voir: a.voir, modifier: a.modifier });
    }
    if (!changements.length) return toast('Aucun changement à enregistrer');
    try {
      for (const c of changements) await axios.put(`${API}/droits/ecrans`, c);
      toast.success(`${changements.length} droit(s) enregistré(s) ✓`);
      onClose();
    } catch (e) { toast.error(e.response?.data?.error || "Erreur d'enregistrement"); }
  };
  return (
    <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'rgba(0,0,0,0.5)',zIndex:1000,display:'flex',alignItems:'flex-start',justifyContent:'center',paddingTop:30}}>
      <div style={{background:'#fff',borderRadius:14,width:'96%',maxWidth:1200,padding:24,maxHeight:'88vh',overflow:'auto'}}>
        <div style={{display:'flex',justifyContent:'space-between',marginBottom:10}}>
          <h3 style={{margin:0,color:'#0369a1',fontSize:16,fontWeight:800}}>Écrans visibles et modifiables, par poste</h3>
          <button onClick={onClose} style={{background:'none',border:'none',fontSize:20,cursor:'pointer'}}>✕</button>
        </div>
        <div style={{fontSize:12,color:'#6b7280',marginBottom:10}}>
          Cochez <b>voir</b> pour qu'un écran apparaisse dans le menu du poste ; cochez <b>modifier</b> pour qu'il puisse changer les données.
          La direction et le super administrateur gardent tous les écrans.
        </div>
        {!d ? <div style={{color:'#6b7280'}}>Chargement…</div> : (
          <>
            <div style={{overflowX:'auto'}}>
              <table style={{borderCollapse:'collapse',fontSize:11}}>
                <thead>
                  <tr>
                    <th style={{textAlign:'left',padding:6,border:'1px solid #e5e7eb',position:'sticky',left:0,background:'#f5f3ff',minWidth:150}}>Poste</th>
                    {d.ecrans.map(ec => (
                      <th key={ec.id} style={{padding:4,border:'1px solid #e5e7eb',minWidth:70,maxWidth:90,fontSize:10,fontWeight:700,verticalAlign:'bottom'}}>{ec.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {d.postes.map(p => (
                    <tr key={p.code}>
                      <td style={{padding:6,border:'1px solid #e5e7eb',fontWeight:700,position:'sticky',left:0,background:'#fff',whiteSpace:'nowrap'}}>{p.libelle}</td>
                      {d.ecrans.map(ec => {
                        const v = lire(saisie, p.code, ec.id);
                        return (
                          <td key={ec.id} style={{padding:3,border:'1px solid #e5e7eb',textAlign:'center',background: v.modifier ? '#dcfce7' : v.voir ? '#dbeafe' : '#fff'}}>
                            <label style={{display:'block',fontSize:9}}><input type="checkbox" checked={v.voir} onChange={e => changer(p.code, ec.id, { voir: e.target.checked })}/> voir</label>
                            <label style={{display:'block',fontSize:9}}><input type="checkbox" checked={v.modifier} onChange={e => changer(p.code, ec.id, { modifier: e.target.checked })}/> modifier</label>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{display:'flex',justifyContent:'flex-end',gap:10,marginTop:16}}>
              <button onClick={onClose} style={{border:'1px solid #d1d5db',background:'#fff',borderRadius:8,padding:'9px 16px',cursor:'pointer'}}>Annuler</button>
              <button onClick={enregistrer} style={{background:'#0369a1',color:'#fff',border:'none',padding:'9px 22px',borderRadius:8,cursor:'pointer',fontWeight:700}}>✓ Enregistrer</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Champ de la fiche utilisateur : defini hors de l'ecran, pour ne pas perdre le curseur a chaque lettre
function CampoFormulaire({label,k,type='text',ph='',required=false,form,setForm}) {
  return (
    <div>
      <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>{label}{required&&<span style={{color:'#dc2626'}}> *</span>}</label>
      <input type={type} value={form[k]||''} onChange={e=>setForm({...form,[k]:e.target.value})} placeholder={ph}
        style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box'}}/>
    </div>
  );
}

// Module Utilisateurs : vue V2 par défaut, gestion avancée (classique) à la demande
function UtilisateursModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <UtilisateursV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <Utilisateurs />
    </div>
  );
}

function Utilisateurs() {
  const [users, setUsers] = useState([]);
  const [employes, setEmployes] = useState([]);
  const [postes, setPostes] = useState([]);
  const [ateliers, setAteliers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [showReset, setShowReset] = useState(null);
  const [form, setForm] = useState({});
  const [newPwd, setNewPwd] = useState('');
  const [showJournal, setShowJournal] = useState(false);
  const [search, setSearch] = useState('');
  const [filtreRole, setFiltreRole] = useState('');
  const [showPostes, setShowPostes] = useState(false);
  const [postesAdmin, setPostesAdmin] = useState([]);
  const [nouveauPoste, setNouveauPoste] = useState('');
  const [showDroits, setShowDroits] = useState(false);
  const [droits, setDroits] = useState(null);
  const [droitsSaisie, setDroitsSaisie] = useState({});
  const [showCouts, setShowCouts] = useState(false);
  const [showEcrans, setShowEcrans] = useState(false);
  const [machinesCout, setMachinesCout] = useState([]);

  const charger = async () => {
    try {
      const [u, e, p, at, r] = await Promise.all([
        axios.get(`${API}/users`),
        axios.get(`${API}/rh/employes`).catch(() => ({ data: [] })),
        axios.get(`${API}/rh/postes`).catch(() => ({ data: [] })),
        axios.get(`${API}/ateliers`),
        axios.get(`${API}/users/roles`),
      ]);
      setUsers(u.data); setEmployes(e.data); setPostes(p.data);
      setAteliers(at.data); setRoles(r.data);
    } catch(e) { toast.error('Erreur chargement'); }
  };

  useEffect(() => { charger(); }, []);

  // Postes de la personne en cours de modification
  useEffect(() => {
    if (showForm && form.id) axios.get(`${API}/users/${form.id}/postes`)
      .then(r => setForm(f => f.id ? {...f, postes: r.data.postes} : f)).catch(() => {});
  }, [showForm, form.id]);

  // Gestion des postes (creer, renommer, supprimer)
  const chargerPostesAdmin = async () => {
    try { const { data } = await axios.get(`${API}/users/postes`); setPostesAdmin(data); }
    catch(e) { toast.error('Erreur chargement des postes'); }
  };
  useEffect(() => { if (showPostes) chargerPostesAdmin(); }, [showPostes]);
  const messageErreur = (e) => e.response?.data?.detail || e.response?.data?.error || 'Erreur';
  const creerPoste = async () => {
    if (!nouveauPoste.trim()) return toast.error('Saisissez le nom du poste');
    try { await axios.post(`${API}/users/postes`, { libelle: nouveauPoste }); setNouveauPoste(''); toast.success('Poste créé ✓'); chargerPostesAdmin(); charger(); }
    catch(e) { toast.error(messageErreur(e)); }
  };
  const renommerPoste = async (p) => {
    const libelle = (await saisir('Nouveau nom du poste', p.libelle));
    if (!libelle || libelle === p.libelle) return;
    try { await axios.put(`${API}/users/postes/${p.code}`, { libelle }); toast.success('Poste renommé ✓'); chargerPostesAdmin(); charger(); }
    catch(e) { toast.error(messageErreur(e)); }
  };
  const supprimerPoste = async (p) => {
    if (!(await confirmer(`Supprimer le poste « ${p.libelle} » ?`))) return;
    try { await axios.delete(`${API}/users/postes/${p.code}`); toast.success('Poste supprimé ✓'); chargerPostesAdmin(); charger(); }
    catch(e) { toast.error(messageErreur(e)); }
  };

  // Droits : matrice poste x domaine (lecture et modification)
  const chargerDroits = async () => {
    try { const { data } = await axios.get(`${API}/utilisateurs/droits/matrice`); if (!data || !data.matrice || !Array.isArray(data.domaines)) throw new Error('reponse inattendue'); setDroits(data); setDroitsSaisie(data.matrice); }
    catch(e) { toast.error(messageErreur(e)); }
  };
  useEffect(() => { if (showDroits || showForm) chargerDroits(); }, [showDroits, showForm]);
  const chargerMachinesCout = async () => {
    try { const { data } = await axios.get(`${API}/couts-of/machines`); setMachinesCout(Array.isArray(data) ? data : []); }
    catch(e) { toast.error(messageErreur(e)); }
  };
  useEffect(() => { if (showCouts) chargerMachinesCout(); }, [showCouts]);
  const enregistrerCoutMachine = async (m, valeur) => {
    const v = String(valeur).trim() === '' ? null : Number(String(valeur).replace(/\s/g, '').replace(',', '.'));
    if (v !== null && (!Number.isFinite(v) || v < 0)) return toast.error('Montant invalide');
    try { await axios.put(`${API}/couts-of/machines/${m.id}/cout-horaire`, { cout_horaire_fcfa: v }); toast.success('Coût enregistré ✓'); chargerMachinesCout(); }
    catch(e) { toast.error(messageErreur(e)); }
  };
  const enregistrerDroits = async () => {
    try { await axios.put(`${API}/utilisateurs/droits/matrice`, { matrice: droitsSaisie }); toast.success('Droits enregistrés ✓ (effectifs dans la minute)'); chargerDroits(); }
    catch(e) { toast.error(messageErreur(e)); }
  };
  const revenirDroits = async () => {
    if (!(await confirmer('Revenir à la politique précédente ?'))) return;
    try { await axios.post(`${API}/utilisateurs/droits/annuler`); toast.success('Droits restaurés ✓'); chargerDroits(); }
    catch(e) { toast.error(messageErreur(e)); }
  };

  // Quand on sélectionne un employé, on prérempli
  const selectionnerEmploye = (empId) => {
    const emp = employes.find(e => e.id === empId);
    if (!emp) return setForm({...form, employe_id:''});
    // Déduire le rôle depuis le poste
    const poste = postes.find(p => p.id === emp.poste_id);
    const roleDevine = deduireRole(poste?.intitule || '');
    const loginAuto = `${emp.prenom.toLowerCase().replace(/\s/g,'.')}.${emp.nom.toLowerCase().replace(/\s/g,'').substring(0,8)}`;
    setForm({
      ...form,
      employe_id: empId,
      nom: emp.nom,
      prenom: emp.prenom,
      email: emp.email || '',
      atelier_id: emp.atelier_id ? String(emp.atelier_id) : '',
      role: roleDevine,
      login: loginAuto,
    });
  };

  const deduireRole = (intitule) => {
    const i = intitule.toLowerCase();
    if (i.includes('directeur') || i.includes('dg')) return 'directeur';
    if (i.includes('chef') && i.includes('atelier')) return 'chef_atelier';
    if (i.includes('qhse') || i.includes('qualité')) return 'responsable_qhse';
    if (i.includes('rh') || i.includes('ressources humaines')) return 'responsable_rh';
    if (i.includes('r\u00e9gleur') || i.includes('regleur')) return 'technicien_regleur';
    if (i.includes('contrôleur') || i.includes('qualit')) return 'controleur_qualite';
    if (i.includes('comptable') || i.includes('finance')) return 'comptable';
    if (i.includes('gmao') || i.includes('maintenance')) return 'technicien_gmao';
    if (i.includes('commercial') || i.includes('vente')) return 'commercial';
    if (i.includes('emballeur')) return 'emballeur';
    if (i.includes('opérateur') || i.includes('operateur')) return 'operateur';
    return 'operateur';
  };

  const sauvegarder = async () => {
    try {
      if (form.id) {
        await axios.put(`/api/users/${form.id}`, form);
        if (form.postes && form.postes.length) await axios.put(`${API}/users/${form.id}/postes`, { postes: form.postes, principal: form.role });
        toast.success('Utilisateur modifié ✓');
      } else {
        if (!form.email) return toast.error('Adresse e-mail obligatoire : le lien pour choisir le mot de passe y sera envoyé');
        const rep = await axios.post('/api/users', { ...form, role_nom: form.role });
        toast.success(rep.data.avertissement || 'Utilisateur créé : un lien pour choisir son mot de passe a été envoyé ✓');
      }
      setShowForm(false); charger();
    } catch(e) { toast.error(e.response?.data?.detail || e.response?.data?.error || 'Erreur'); }
  };

  const enverrLien = async (u) => {
    if (!u.email) return toast.error('Ce compte n\'a pas d\'adresse e-mail : renseignez-la dans Modifier');
    try { await axios.post(`${API}/users/${u.id}/lien-mot-de-passe`); toast.success('Lien envoyé à l\'adresse e-mail du compte ✓'); }
    catch (e) { toast.error(e.response?.data?.error || 'Envoi impossible'); }
  };

  const resetPwd = async () => {
    if (!newPwd || newPwd.length < 6) return toast.error('Mot de passe trop court');
    try {
      await axios.post(`${API}/utilisateurs/${showReset}/reset-password`, {password:newPwd});
      toast.success('Mot de passe réinitialisé ✓');
      setShowReset(null); setNewPwd('');
    } catch { toast.error('Erreur'); }
  };

  const ROLE_COLORS = {
    super_admin:'#7f1d1d', directeur:'#1e3a5f', chef_atelier:'#1d4ed8',
    responsable_qhse:'#92400e', responsable_rh:'#0891b2', technicien_regleur:'#059669',
    operateur:'#374151', controleur_qualite:'#6d28d9', comptable:'#9d174d',
    responsable_stock:'#065f46', commercial:'#b45309', technicien_gmao:'#7c3aed',
    emballeur:'#6b7280',
  };

  const usersFiltres = users.filter(u =>
    (!filtreRole || u.role === filtreRole) &&
    (!search || `${u.nom} ${u.prenom} ${u.login}`.toLowerCase().includes(search.toLowerCase()))
  );


  return (
    <div>
      {/* Header */}
      <div style={{display:'flex',gap:10,marginBottom:16,flexWrap:'wrap',alignItems:'center'}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Nom, prénom, login..."
          style={{flex:1,minWidth:200,border:'1px solid #d1d5db',borderRadius:8,padding:'9px 14px',fontSize:13}}/>
        <select value={filtreRole} onChange={e=>setFiltreRole(e.target.value)}
          style={{border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:12}}>
          <option value="">Tous les rôles</option>
          {roles.map(r=><option key={r.code} value={r.code}>{r.label}</option>)}
        </select>
        <button onClick={()=>{setForm({role:'operateur',actif:true});setShowForm(true);}}
          style={{background:'#1d4ed8',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
          + Nouvel utilisateur
        </button>
        <button onClick={()=>setShowJournal(true)}
          style={{background:'#fff',color:'#1d4ed8',border:'1px solid #1d4ed8',padding:'9px 16px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
          📜 Journal
        </button>
        <button onClick={()=>setShowPostes(true)}
          style={{background:'#fff',color:'#1d4ed8',border:'1px solid #1d4ed8',padding:'9px 16px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
          ⚙ Postes
        </button>
        <button onClick={()=>setShowDroits(true)}
          style={{background:'#fff',color:'#7c3aed',border:'1px solid #7c3aed',padding:'9px 16px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
          🔐 Droits
        </button>
        <button onClick={()=>setShowCouts(true)}
          style={{background:'#fff',color:'#0369a1',border:'1px solid #0369a1',padding:'9px 16px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
          🏭 Coûts machines
        </button>
        <button onClick={()=>setShowEcrans(true)}
          style={{background:'#fff',color:'#0369a1',border:'1px solid #0369a1',padding:'9px 16px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
          🧭 Écrans par poste
        </button>
      </div>

      {/* Stats par rôle */}
      <div style={{display:'flex',gap:8,marginBottom:16,flexWrap:'wrap'}}>
        {roles.slice(0,6).map(r=>{
          const count = users.filter(u=>u.role===r.code).length;
          if (!count) return null;
          return (
            <div key={r.code} style={{background:'#f8fafc',border:'1px solid #e5e7eb',borderRadius:8,padding:'6px 12px',fontSize:11,fontWeight:600,cursor:'pointer',borderLeft:`4px solid ${ROLE_COLORS[r.code]||'#374151'}`}}
              onClick={()=>setFiltreRole(filtreRole===r.code?'':r.code)}>
              <span style={{color:ROLE_COLORS[r.code]||'#374151'}}>{r.label}</span>
              <span style={{marginLeft:6,background:'#e5e7eb',borderRadius:20,padding:'1px 6px'}}>{count}</span>
            </div>
          );
        })}
      </div>

      {/* Tableau */}
      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:800}}>
          <thead>
            <tr style={{background:'#f0f4ff'}}>
              {['Login','Nom Prénom','Employé lié','Poste','Rôle','Atelier','Dernière connexion','Statut','Actions'].map(h=>(
                <th key={h} style={{padding:'10px 14px',textAlign:'left',fontWeight:700,color:'#1d4ed8',borderBottom:'2px solid #c7d2fe',whiteSpace:'nowrap'}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {usersFiltres.map((u,i)=>(
              <tr key={u.id} style={{borderBottom:'1px solid #f0f4ff',background:i%2===0?'#fff':'#f8f9ff'}}>
                <td style={{padding:'9px 14px',fontFamily:'monospace',fontWeight:700,color:'#1d4ed8',fontSize:12}}>{u.login}</td>
                <td style={{padding:'9px 14px',fontWeight:600}}>{u.nom} {u.prenom}</td>
                <td style={{padding:'9px 14px',fontSize:11}}>
                  {u.matricule ? (
                    <span style={{background:'#e0f2fe',color:'#0891b2',padding:'2px 8px',borderRadius:20,fontWeight:700,fontFamily:'monospace'}}>{u.matricule}</span>
                  ) : <span style={{color:'#d1d5db'}}>—</span>}
                </td>
                <td style={{padding:'9px 14px',fontSize:11,color:'#6b7280'}}>{u.poste_libelle||'—'}</td>
                <td style={{padding:'9px 14px'}}>
                  <span style={{background:(ROLE_COLORS[u.role]||'#374151')+'20',color:ROLE_COLORS[u.role]||'#374151',padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:700,whiteSpace:'nowrap'}}>
                    {roles.find(r=>r.code===u.role)?.label || u.role}
                  </span>
                </td>
                <td style={{padding:'9px 14px',fontSize:11,color:'#6b7280'}}>{u.atelier_code||'—'}</td>
                <td style={{padding:'9px 14px',fontSize:11,color:'#9ca3af'}}>
                  {u.derniere_connexion ? new Date(u.derniere_connexion).toLocaleDateString('fr-FR') : 'Jamais'}
                </td>
                <td style={{padding:'9px 14px'}}>
                  <span style={{background:u.actif?'#dcfce7':'#fee2e2',color:u.actif?'#15803d':'#dc2626',padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>
                    {u.actif?'Actif':'Inactif'}
                  </span>
                </td>
                <td style={{padding:'9px 14px'}}>
                  <div style={{display:'flex',gap:5}}>
                    <button onClick={()=>{setForm({...u,atelier_id:u.atelier_id?String(u.atelier_id):'',employe_id:u.employe_id||''});setShowForm(true);}}
                      style={{background:'#fef3c7',color:'#92400e',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>✏</button>
                    <button title="Renvoyer le lien pour choisir le mot de passe" onClick={()=>enverrLien(u)}
                      style={{background:'#fee2e2',color:'#dc2626',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>🔑</button>
                    <button onClick={async()=>{await axios.put(`${API}/utilisateurs/${u.id}`,{...u,actif:!u.actif,atelier_id:u.atelier_id?String(u.atelier_id):''}); charger(); toast.success(u.actif?'Désactivé':'Activé');}}
                      style={{background:u.actif?'#f3f4f6':'#dcfce7',color:u.actif?'#6b7280':'#15803d',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>
                      {u.actif?'Désactiver':'Activer'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {usersFiltres.length===0&&(
          <div style={{textAlign:'center',padding:40,color:'#9ca3af'}}>
            <div style={{fontSize:36,marginBottom:8}}>👥</div>
            <p>Aucun utilisateur trouvé</p>
          </div>
        )}
      </div>

      {showEcrans && <EcransParPoste onClose={() => setShowEcrans(false)} />}

      {/* Cout horaire des machines */}
      {showCouts && (
        <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'rgba(0,0,0,0.5)',zIndex:1000,display:'flex',alignItems:'flex-start',justifyContent:'center',paddingTop:40}}>
          <div style={{background:'#fff',borderRadius:14,width:'95%',maxWidth:640,padding:24,maxHeight:'85vh',overflowY:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:10}}>
              <h3 style={{margin:0,color:'#0369a1',fontSize:16,fontWeight:800}}>Coût horaire des machines</h3>
              <button onClick={()=>setShowCouts(false)} style={{background:'none',border:'none',fontSize:20,cursor:'pointer'}}>✕</button>
            </div>
            <div style={{fontSize:12,color:'#6b7280',marginBottom:12}}>
              Une machine sans coût propre utilise la valeur provisoire de l'atelier
              {machinesCout[0] && machinesCout[0].taux_provisoire != null ? ` (${Number(machinesCout[0].taux_provisoire).toLocaleString('fr-FR')} FCFA/h)` : ''}.
              Laissez le champ vide pour revenir à la valeur provisoire.
            </div>
            {machinesCout.map(m => <CoutMachineLigne key={m.id} m={m} onSave={enregistrerCoutMachine} />)}
          </div>
        </div>
      )}

      {/* Droits : matrice */}
      {showDroits && (
        <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'rgba(0,0,0,0.5)',zIndex:1000,display:'flex',alignItems:'flex-start',justifyContent:'center',paddingTop:30}}>
          <div style={{background:'#fff',borderRadius:14,width:'96%',maxWidth:1100,padding:24,maxHeight:'88vh',overflow:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:12}}>
              <h3 style={{margin:0,color:'#7c3aed',fontSize:16,fontWeight:800}}>Droits par poste</h3>
              <button onClick={()=>setShowDroits(false)} style={{background:'none',border:'none',fontSize:20,cursor:'pointer'}}>✕</button>
            </div>
            {!droits ? <div style={{color:'#6b7280'}}>Chargement…</div> : (
              <>
                <div style={{fontSize:12,color:'#6b7280',marginBottom:10}}>
                  Pour chaque poste et chaque domaine : <b>aucun</b>, <b>voir</b> ou <b>modifier</b> (modifier inclut voir).
                  La direction et le super administrateur gardent toujours un accès complet.
                  Dernière modification : {droits.modifie_le ? new Date(droits.modifie_le).toLocaleString('fr-FR') : '—'} par {droits.modifie_par || '—'}.
                </div>
                <div style={{overflowX:'auto'}}>
                  <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                    <thead>
                      <tr style={{background:'#f5f3ff'}}>
                        <th style={{textAlign:'left',padding:8,border:'1px solid #e5e7eb'}}>Poste</th>
                        {droits.domaines.map(d=>(
                          <th key={d.nom} style={{padding:8,border:'1px solid #e5e7eb',fontSize:11}}>{d.nom}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {droits.postes.map(p=>(
                        <tr key={p.code}>
                          <td style={{padding:8,border:'1px solid #e5e7eb',fontWeight:600,whiteSpace:'nowrap'}}>{p.libelle}</td>
                          {droits.domaines.map(d=>(
                            <td key={d.nom} style={{padding:4,border:'1px solid #e5e7eb',textAlign:'center'}}>
                              {(() => {
                                const val = (droitsSaisie[p.code]||{})[d.nom] || '';
                                const maj = (v) => setDroitsSaisie({...droitsSaisie, [p.code]: {...(droitsSaisie[p.code]||{}), [d.nom]: v}});
                                return (
                                  <div style={{display:'flex',flexDirection:'column',gap:2,alignItems:'flex-start',fontSize:11}}>
                                    <label style={{display:'flex',alignItems:'center',gap:4,cursor:'pointer'}}>
                                      <input type="checkbox" checked={val !== ''} onChange={e => maj(e.target.checked ? 'voir' : '')}/> voir
                                    </label>
                                    <label style={{display:'flex',alignItems:'center',gap:4,cursor:'pointer'}}>
                                      <input type="checkbox" checked={val === 'modifier'} onChange={e => maj(e.target.checked ? 'modifier' : (val ? 'voir' : ''))}/> modifier
                                    </label>
                                  </div>
                                );
                              })()}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{display:'flex',justifyContent:'space-between',marginTop:16,gap:8}}>
                  <button onClick={revenirDroits} disabled={!droits.revenir_possible}
                    style={{border:'1px solid #d1d5db',background:'#fff',borderRadius:8,padding:'9px 16px',cursor:droits.revenir_possible?'pointer':'not-allowed',opacity:droits.revenir_possible?1:0.5}}>
                    ↶ Revenir à l'état précédent
                  </button>
                  <button onClick={enregistrerDroits}
                    style={{background:'#7c3aed',color:'#fff',border:'none',padding:'9px 22px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
                    ✓ Enregistrer les droits
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Gestion des postes */}
      {showPostes && (
        <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'rgba(0,0,0,0.5)',zIndex:1000,display:'flex',alignItems:'flex-start',justifyContent:'center',paddingTop:40}}>
          <div style={{background:'#fff',borderRadius:14,width:'95%',maxWidth:600,padding:24,maxHeight:'85vh',overflowY:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:16}}>
              <h3 style={{margin:0,color:'#1d4ed8',fontSize:16,fontWeight:800}}>Gestion des postes</h3>
              <button onClick={()=>setShowPostes(false)} style={{background:'none',border:'none',fontSize:20,cursor:'pointer'}}>✕</button>
            </div>
            <div style={{display:'flex',gap:8,marginBottom:16}}>
              <input value={nouveauPoste} onChange={e=>setNouveauPoste(e.target.value)} placeholder="Nom du nouveau poste, ex. Chef magasin"
                style={{flex:1,border:'1px solid #d1d5db',borderRadius:8,padding:'9px 12px',fontSize:13}}/>
              <button onClick={creerPoste} style={{background:'#1d4ed8',color:'#fff',border:'none',padding:'9px 16px',borderRadius:8,cursor:'pointer',fontWeight:700}}>+ Créer</button>
            </div>
            {postesAdmin.map(p=>(
              <div key={p.code} style={{display:'flex',alignItems:'center',justifyContent:'space-between',borderBottom:'1px solid #e5e7eb',padding:'8px 0',gap:8}}>
                <div>
                  <div style={{fontWeight:600,fontSize:13}}>{p.libelle}</div>
                  <div style={{fontSize:10,color:'#6b7280'}}>code : {p.code} · {p.nb_comptes} personne(s)</div>
                </div>
                <div style={{display:'flex',gap:6}}>
                  <button onClick={()=>renommerPoste(p)} style={{border:'1px solid #d1d5db',background:'#fff',borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:12}}>Renommer</button>
                  <button onClick={()=>supprimerPoste(p)} style={{border:'1px solid #fca5a5',background:'#fff',color:'#b91c1c',borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:12}}>Supprimer</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Formulaire création/édition */}
      {showForm && (
        <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'rgba(0,0,0,0.5)',zIndex:1000,display:'flex',alignItems:'flex-start',justifyContent:'center',paddingTop:40,overflowY:'auto'}}>
          <div style={{background:'#fff',borderRadius:14,width:'95%',maxWidth:700,padding:24,maxHeight:'90vh',overflowY:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:20}}>
              <h3 style={{margin:0,color:'#1d4ed8',fontSize:16,fontWeight:800}}>
                {form.id ? '✏ Modifier utilisateur' : '+ Nouvel utilisateur'}
              </h3>
              <button onClick={()=>setShowForm(false)} style={{background:'none',border:'none',fontSize:20,cursor:'pointer'}}>✕</button>
            </div>

            {/* Sélection employé → préremplissage automatique */}
            {!form.id && (
              <div style={{background:'#eff6ff',borderRadius:10,padding:14,marginBottom:16,border:'2px solid #bfdbfe'}}>
                <div style={{fontWeight:700,color:'#1d4ed8',marginBottom:8,fontSize:13}}>👤 Lier à un employé existant (recommandé)</div>
                <select value={form.employe_id||''} onChange={e=>selectionnerEmploye(e.target.value)}
                  style={{width:'100%',border:'1px solid #bfdbfe',borderRadius:8,padding:'10px',fontSize:13}}>
                  <option value="">-- Sélectionner un employé --</option>
                  {employes.filter(e=>!users.find(u=>u.employe_id===e.id)).map(e=>(
                    <option key={e.id} value={e.id}>
                      {e.matricule} — {e.nom} {e.prenom} ({e.poste_libelle||'Sans poste'})
                    </option>
                  ))}
                </select>
                <div style={{fontSize:11,color:'#6b7280',marginTop:6}}>
                  💡 Seuls les employés sans compte utilisateur sont listés. La sélection prérempli automatiquement les champs ci-dessous.
                </div>
              </div>
            )}

            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12,marginBottom:16}}>
              <CampoFormulaire form={form} setForm={setForm} label="Nom *" k="nom" ph="NOM" required/>
              <CampoFormulaire form={form} setForm={setForm} label="Prénom *" k="prenom" ph="Prénom" required/>
              <CampoFormulaire form={form} setForm={setForm} label="Login *" k="login" ph="ali.kone" required/>
              
              <CampoFormulaire form={form} setForm={setForm} label="Email" k="email" type="email" ph="ali.kone@nai.ci"/>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Rôle *</label>
                <select value={form.role||'operateur'} onChange={e=>setForm({...form,role:e.target.value})}
                  style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13}}>
                  {roles.map(r=><option key={r.code} value={r.code}>{r.label}</option>)}
                </select>
                {form.id && (
                  <div style={{marginTop:10}}>
                    <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Postes de cette personne</label>
                    <div style={{display:'flex',flexWrap:'wrap',gap:10}}>
                      {roles.map(r=>(
                        <label key={r.code} style={{fontSize:12,display:'flex',alignItems:'center',gap:4}}>
                          <input type="checkbox" checked={(form.postes||[]).includes(r.code)}
                            onChange={e=>{
                              const cur = form.postes||[];
                              const next = e.target.checked ? [...cur, r.code] : cur.filter(c=>c!==r.code);
                              setForm({...form, postes: next, role: next.includes(form.role) ? form.role : (next[0]||form.role)});
                            }}/>
                          {r.label}
                        </label>
                      ))}
                    </div>
                    <div style={{fontSize:10,color:'#6b7280',marginTop:4}}>Le poste « Rôle » ci-dessus est le poste principal, ouvert à la connexion.</div>
                  </div>
                )}
              </div>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Atelier</label>
                <select value={form.atelier_id||''} onChange={e=>setForm({...form,atelier_id:e.target.value})}
                  style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13}}>
                  <option value="">-- Tous ateliers --</option>
                  {ateliers.map(a=><option key={a.id} value={String(a.id)}>{a.code} — {a.libelle}</option>)}
                </select>
              </div>
              {form.id && (
                <div style={{display:'flex',alignItems:'center',gap:8}}>
                  <input type="checkbox" id="actifCheck" checked={!!form.actif}
                    onChange={e=>setForm({...form,actif:e.target.checked})}/>
                  <label htmlFor="actifCheck" style={{fontSize:13,fontWeight:600}}>Compte actif</label>
                </div>
              )}
            </div>

            {/* Droits réels du poste (matrice des droits) */}
            {form.role && (
              <div style={{background:'#f0f4ff',borderRadius:10,padding:12,marginBottom:16,border:'1px solid #c7d2fe'}}>
                <div style={{fontSize:12,color:'#1d4ed8',fontWeight:700,marginBottom:6}}>
                  🔐 Droits du poste « {roles.find(r=>r.code===form.role)?.label || form.role} »
                </div>
                {droits?.matrice?.[form.role] ? (
                  <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                    {droits.domaines.map(d => {
                      const v = droits.matrice[form.role][d.nom];
                      if (!v) return null;
                      return (
                        <span key={d.nom} style={{background: v === 'modifier' ? '#dcfce7' : '#dbeafe', color: v === 'modifier' ? '#166534' : '#1d4ed8', padding:'2px 8px', borderRadius:20, fontSize:10, fontWeight:700}}>
                          {d.nom} : {v}
                        </span>
                      );
                    })}
                    {!droits.domaines.some(d => droits.matrice[form.role]?.[d.nom]) && <span style={{fontSize:11,color:'#6b7280'}}>Aucun accès aux domaines</span>}
                  </div>
                ) : (
                  <div style={{fontSize:11,color:'#6b7280'}}>
                    {['directeur','super_admin'].includes(form.role) ? 'Accès complet (direction)' : 'Droits non gérés dans la matrice pour ce code : voir l\'écran Droits, ou le code est un ancien poste'}
                  </div>
                )}
              </div>
            )}

            <div style={{display:'flex',gap:10,paddingTop:16,borderTop:'1px solid #f3f4f6'}}>
              <button onClick={sauvegarder}
                style={{background:'#1d4ed8',color:'#fff',border:'none',padding:'12px 32px',borderRadius:10,cursor:'pointer',fontWeight:800,fontSize:14}}>
                ✓ Enregistrer
              </button>
              <button onClick={()=>setShowForm(false)}
                style={{background:'#f3f4f6',border:'none',padding:'12px 20px',borderRadius:10,cursor:'pointer'}}>
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {showJournal && <JournalActivite admin onFermer={()=>setShowJournal(false)} />}
      {/* Modal reset mot de passe */}
      {showReset && (
        <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'rgba(0,0,0,0.5)',zIndex:1001,display:'flex',alignItems:'center',justifyContent:'center'}}>
          <div style={{background:'#fff',borderRadius:14,padding:24,width:380,boxShadow:'0 20px 60px rgba(0,0,0,0.3)'}}>
            <h3 style={{margin:'0 0 16px',color:'#dc2626',fontSize:15,fontWeight:800}}>🔑 Réinitialiser le mot de passe</h3>
            <p style={{fontSize:13,color:'#6b7280',marginBottom:12}}>
              Utilisateur : <strong>{users.find(u=>u.id===showReset)?.login}</strong>
            </p>
            <input type="password" value={newPwd} onChange={e=>setNewPwd(e.target.value)}
              placeholder="Nouveau mot de passe (min. 6 caractères)"
              style={{width:'100%',border:'2px solid #fecdd3',borderRadius:8,padding:'10px',fontSize:13,boxSizing:'border-box',marginBottom:12}}/>
            <div style={{display:'flex',gap:8}}>
              <button onClick={resetPwd}
                style={{background:'#dc2626',color:'#fff',border:'none',padding:'10px 24px',borderRadius:8,cursor:'pointer',fontWeight:700,flex:1}}>
                Confirmer
              </button>
              <button onClick={()=>{setShowReset(null);setNewPwd('');}}
                style={{background:'#f3f4f6',border:'none',padding:'10px 16px',borderRadius:8,cursor:'pointer'}}>
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ImportSage() {
  const [loading, setLoading] = useState(false);
  const [historique, setHistorique] = useState([]);

  useEffect(() => {
    axios.get(`${API}/import/historique`).then(({data}) => setHistorique(data)).catch(() => {});
  }, []);

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    const fd = new FormData();
    fd.append('fichier', file);
    try {
      const { data } = await axios.post(`${API}/import/sage`, fd);
      toast.success(`Import réussi — ${data.nb_of_importes} OF importés`);
      const h = await axios.get(`${API}/import/historique`);
      setHistorique(h.data);
    } catch { toast.error('Erreur import'); }
    finally { setLoading(false); e.target.value=''; }
  };

  return (
    <div style={{ maxWidth:700 }}>
      <div style={{ background:'#fff', borderRadius:14, padding:32, border:'1px solid #dcfce7', marginBottom:20 }}>
        <h3 style={{ margin:'0 0 8px', fontSize:16, fontWeight:700, color:'#14532d' }}>Import commandes depuis Sage 100</h3>
        <p style={{ color:'#6b7280', fontSize:14, margin:'0 0 24px' }}>
          Exportez vos OF depuis Sage en Excel, puis importez-les ici.<br/>
          Colonnes : N° OF · Code client · Nom client · Réf article · Désignation · Cadence/h · Temps réglage · Quantité · Date livraison
        </p>
        <label style={{ display:'block', border:'2px dashed #86efac', borderRadius:12, padding:'40px 24px', textAlign:'center', cursor:'pointer', background: loading ? '#f9fafb' : '#f0fdf4' }}>
          <div style={{ fontSize:36, marginBottom:12 }}>📂</div>
          <div style={{ fontWeight:600, color:'#15803d', marginBottom:4 }}>{loading ? 'Import en cours...' : 'Cliquez pour choisir le fichier Excel'}</div>
          <div style={{ fontSize:12, color:'#9ca3af' }}>.xlsx ou .xls</div>
          <input type="file" accept=".xlsx,.xls" onChange={handleImport} style={{ display:'none' }} disabled={loading}/>
        </label>
      </div>

      {historique.length > 0 && (
        <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312', overflow:'hidden' }}>
          <div style={{ padding:'14px 20px', borderBottom:'1px solid #e5e7eb', fontWeight:700, fontSize:14 }}>Historique des imports</div>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
            <thead>
              <tr style={{ background:'#f9fafb' }}>
                {['Fichier','OF importés','Statut','Date','Par'].map(h => (
                  <th key={h} style={{ padding:'10px 14px', textAlign:'left', fontWeight:600, color:'#374151', borderBottom:'1px solid #e5e7eb' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {historique.map((h,i) => (
                <tr key={h.id} style={{ borderBottom:'1px solid #f3f4f6', background:i%2===0?'#fff':'#fafafa' }}>
                  <td style={{ padding:'10px 14px', fontSize:12, color:'#6b7280' }}>{h.nom_fichier}</td>
                  <td style={{ padding:'10px 14px', fontWeight:700, color:'#15803d' }}>{h.nb_of_importes}</td>
                  <td style={{ padding:'10px 14px' }}><span style={{ background:'#dcfce7', color:'#15803d', padding:'2px 8px', borderRadius:20, fontSize:11 }}>{h.statut}</span></td>
                  <td style={{ padding:'10px 14px', fontSize:12 }}>{new Date(h.created_at).toLocaleString('fr-FR')}</td>
                  <td style={{ padding:'10px 14px', fontSize:12 }}>{h.importe_par_nom}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Module Référentiels : vue V2 par défaut, gestion avancée (classique) pour ajouter ou modifier
function ReferentielsModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <ReferentielsV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <Referentiels />
    </div>
  );
}

function Referentiels() {
  const [onglet, setOnglet] = useState('familles');
  const [familles, setFamilles] = useState([]);
  const [unites, setUnites] = useState([]);
  const [ateliers, setAteliers] = useState([]);
  const [groupes, setGroupes] = useState([]);
  const [formG, setFormG] = useState({ famille_id:'', code:'', libelle:'' });
  const [formF, setFormF] = useState({ code:'', libelle:'' });
  const [formU, setFormU] = useState({ code:'', libelle:'', type:'masse' });
  const [formA, setFormA] = useState({ code:'', libelle:'', type:'production', localisation:'' });

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/referentiels/familles`),
      axios.get(`${API}/referentiels/unites`),
      axios.get(`${API}/ateliers`),
      axios.get(`${API}/referentiels/groupes`),
    ]).then(([f,u,a,g]) => { setFamilles(f.data); setUnites(u.data); setAteliers(a.data); setGroupes(g.data); }).catch(() => {});
  }, []);

  const creerGroupe = async () => {
    if (!formG.famille_id || !formG.code || !formG.libelle) return toast.error('Famille, code et libellé requis');
    try {
      await axios.post(`${API}/referentiels/groupes`, formG);
      toast.success('Groupe créé');
      setFormG({famille_id:'',code:'',libelle:''});
      const {data} = await axios.get(`${API}/referentiels/groupes`);
      setGroupes(data);
    } catch(e) { toast.error(e.response?.data?.error||'Erreur'); }
  };
  const creerFamille = async () => {
    try { await axios.post(`${API}/referentiels/familles`, formF); toast.success('Famille créée'); setFormF({code:'',libelle:''}); const {data}=await axios.get(`${API}/referentiels/familles`); setFamilles(data); } catch(e){ toast.error(e.response?.data?.error||'Erreur'); }
  };
  const creerAtelier = async () => {
    try { await axios.post(`${API}/ateliers`, formA); toast.success('Atelier créé'); setFormA({code:'',libelle:'',type:'production',localisation:''}); const {data}=await axios.get(`${API}/ateliers`); setAteliers(data); } catch(e){ toast.error(e.response?.data?.error||'Erreur'); }
  };
  const creerUnite = async () => {
    try { await axios.post(`${API}/referentiels/unites`, formU); toast.success('Unité créée'); setFormU({code:'',libelle:'',type:'masse'}); const {data}=await axios.get(`${API}/referentiels/unites`); setUnites(data); } catch(e){ toast.error(e.response?.data?.error||'Erreur'); }
  };

  return (
    <div>
      <div style={{ display:'flex', gap:8, marginBottom:20, borderBottom:'2px solid #e5e7eb', paddingBottom:0 }}>
        {['familles','groupes','unites','ateliers'].map(t => (
          <button key={t} onClick={() => setOnglet(t)} style={{ padding:'10px 18px', border:'none', background:'none', cursor:'pointer', fontWeight:onglet===t?700:400, color:onglet===t?'#14532d':'#6b7280', borderBottom:onglet===t?'3px solid #14532d':'3px solid transparent', fontSize:13 }}>
            {t==='familles'?'📁 Familles':t==='groupes'?'📂 Groupes MP':t==='unites'?'📏 Unités':'🏭 Ateliers'}
          </button>
        ))}
      </div>

      {onglet === 'familles' && (
        <div>
          <div style={{ background:'#fff', borderRadius:12, padding:16, border:'1px solid #e5e7eb', marginBottom:14, display:'flex', gap:10, alignItems:'flex-end' }}>
            {[['Code','code'],['Libellé','libelle']].map(([label,key]) => (
              <div key={key} style={{ flex:1 }}>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>{label}</label>
                <input value={formF[key]} onChange={e => setFormF({...formF,[key]:e.target.value})} style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:13, boxSizing:'border-box' }}/>
              </div>
            ))}
            <button onClick={creerFamille} style={{ background:'#14532d', color:'#fff', border:'none', padding:'9px 18px', borderRadius:8, cursor:'pointer', fontWeight:600, flexShrink:0 }}>+ Ajouter</button>
          </div>
          <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312', overflow:'hidden' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
              <thead><tr style={{ background:'#f0fdf4' }}>{['Code','Libellé','Nb articles'].map(h => <th key={h} style={{ padding:'10px 14px', textAlign:'left', fontWeight:600, color:'#14532d', borderBottom:'2px solid #dcfce7' }}>{h}</th>)}</tr></thead>
              <tbody>{familles.map((f,i) => <tr key={f.id} style={{ borderBottom:'1px solid #f0fdf4', background:i%2===0?'#fff':'#f9fefb' }}><td style={{ padding:'10px 14px', fontFamily:'monospace', fontWeight:700 }}>{f.code}</td><td style={{ padding:'10px 14px' }}>{f.libelle}</td><td style={{ padding:'10px 14px', color:'#6b7280' }}>{f.nb_articles}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}

      {onglet === 'groupes' && (
        <div>
          <div style={{background:'#fff',borderRadius:12,padding:16,border:'1px solid #e5e7eb',marginBottom:14}}>
            <div style={{fontWeight:700,fontSize:13,color:'#374151',marginBottom:12}}>
              Créer un groupe de matières premières
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr auto',gap:10,alignItems:'flex-end'}}>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Famille *</label>
                <select value={formG.famille_id} onChange={e=>setFormG({...formG,famille_id:e.target.value})}
                  style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'8px',fontSize:13}}>
                  <option value="">-- Choisir --</option>
                  {familles.map(f=><option key={f.id} value={f.id}>{f.libelle}</option>)}
                </select>
              </div>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Code *</label>
                <input value={formG.code} onChange={e=>setFormG({...formG,code:e.target.value.toUpperCase()})}
                  placeholder="ex: GRP-RESINE" style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'8px',fontSize:13,boxSizing:'border-box'}}/>
              </div>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Libellé *</label>
                <input value={formG.libelle} onChange={e=>setFormG({...formG,libelle:e.target.value})}
                  placeholder="ex: Résine PP" style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'8px',fontSize:13,boxSizing:'border-box'}}/>
              </div>
              <button onClick={creerGroupe} style={{background:'#14532d',color:'#fff',border:'none',padding:'9px 18px',borderRadius:8,cursor:'pointer',fontWeight:600}}>+ Créer</button>
            </div>
            <div style={{marginTop:10,fontSize:11,color:'#6b7280'}}>
              💡 Exemple : Famille = "Matières Premières" → Groupe = "Résine PP" → Articles = PP-EXXO, PP-LOTRENE, PP-SHELL
            </div>
          </div>
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'hidden'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
              <thead><tr style={{background:'#f0fdf4'}}>
                {['Famille','Code Groupe','Libellé Groupe','Nb MP'].map(h=>(
                  <th key={h} style={{padding:'10px 14px',textAlign:'left',fontWeight:600,color:'#14532d',borderBottom:'2px solid #dcfce7'}}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {groupes.map((g,i)=>(
                  <tr key={g.id} style={{borderBottom:'1px solid #f0fdf4',background:i%2===0?'#fff':'#f9fefb'}}>
                    <td style={{padding:'10px 14px',color:'#6b7280',fontSize:12}}>{g.famille_libelle||'—'}</td>
                    <td style={{padding:'10px 14px',fontFamily:'monospace',fontWeight:700,color:'#14532d'}}>{g.code}</td>
                    <td style={{padding:'10px 14px',fontWeight:600}}>{g.libelle}</td>
                    <td style={{padding:'10px 14px',color:'#6b7280'}}>{g.nb_articles||0}</td>
                  </tr>
                ))}
                {groupes.length===0&&<tr><td colSpan={4} style={{padding:24,textAlign:'center',color:'#9ca3af'}}>Aucun groupe — créez-en ci-dessus</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {onglet === 'unites' && (
        <div>
          <div style={{ background:'#fffbeb', border:'1px solid #fde68a', borderRadius:12, padding:'12px 18px', marginBottom:18, fontSize:13, color:'#92400e' }}>
            <strong>⚠ Important :</strong> Les unités sont prédéfinies et standardisées. Activez uniquement celles que vous utilisez. Cela garantit que tous les calculs (poids, stocks, bilan matière) sont cohérents.
          </div>

          {[
            { type:'masse', label:'⚖️ Masse', couleur:'#dbeafe', texte:'#1d4ed8', unites:[
              { code:'KG', libelle:'Kilogramme' },
              { code:'G',  libelle:'Gramme' },
              { code:'T',  libelle:'Tonne' },
              { code:'MG', libelle:'Milligramme' },
              { code:'LB', libelle:'Livre (lb)' },
            ]},
            { type:'longueur', label:'📏 Longueur', couleur:'#dcfce7', texte:'#15803d', unites:[
              { code:'M',  libelle:'Mètre' },
              { code:'ML', libelle:'Mètre linéaire' },
              { code:'CM', libelle:'Centimètre' },
              { code:'MM', libelle:'Millimètre' },
              { code:'KM', libelle:'Kilomètre' },
            ]},
            { type:'surface', label:'📐 Surface', couleur:'#fef3c7', texte:'#92400e', unites:[
              { code:'M2',  libelle:'Mètre carré' },
              { code:'CM2', libelle:'Centimètre carré' },
              { code:'MM2', libelle:'Millimètre carré' },
              { code:'HA',  libelle:'Hectare' },
            ]},
            { type:'volume', label:'🧴 Volume', couleur:'#e0e7ff', texte:'#4338ca', unites:[
              { code:'L',   libelle:'Litre' },
              { code:'ML2', libelle:'Millilitre' },
              { code:'M3',  libelle:'Mètre cube' },
              { code:'CL',  libelle:'Centilitre' },
            ]},
            { type:'piece', label:'📦 Pièce / Colis', couleur:'#fce7f3', texte:'#9d174d', unites:[
              { code:'PC',     libelle:'Pièce' },
              { code:'SAC',    libelle:'Sac' },
              { code:'BOB',    libelle:'Bobine' },
              { code:'ROUL',   libelle:'Rouleau' },
              { code:'CARTON', libelle:'Carton' },
              { code:'PALETTE',libelle:'Palette' },
              { code:'BOTTE',  libelle:'Botte' },
              { code:'PACK',   libelle:'Pack' },
            ]},
            { type:'temps', label:'⏱ Temps', couleur:'#f0fdf4', texte:'#14532d', unites:[
              { code:'H',   libelle:'Heure' },
              { code:'MIN', libelle:'Minute' },
              { code:'J',   libelle:'Jour' },
            ]},
          ].map(groupe => {
            const actives = unites.filter(u => u.type === groupe.type).map(u => u.code);
            return (
              <div key={groupe.type} style={{ background:'#fff', borderRadius:12, border:'1px solid #e5e7eb', marginBottom:14, overflow:'hidden' }}>
                <div style={{ background:groupe.couleur, padding:'10px 18px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <span style={{ fontWeight:700, fontSize:13, color:groupe.texte }}>{groupe.label}</span>
                  <span style={{ fontSize:12, color:groupe.texte, opacity:0.7 }}>{actives.length} activée{actives.length > 1 ? 's' : ''}</span>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))', padding:'12px 16px', gap:8 }}>
                  {groupe.unites.map(u => {
                    const active = actives.includes(u.code);
                    const toggle = async () => {
                      try {
                        // Chercher dans TOUTES les unités (actives et inactives)
                        const { data: toutesUnites } = await axios.get(`${API}/referentiels/unites/toutes`);
                        const existante = toutesUnites.find(x => x.code === u.code);
                        if (active) {
                          // Désactiver
                          if (existante) await axios.put(`${API}/referentiels/unites/${existante.id}`, { libelle:existante.libelle, type:existante.type, actif:false });
                        } else {
                          if (existante) {
                            // Réactiver (existe déjà en base)
                            await axios.put(`${API}/referentiels/unites/${existante.id}`, { libelle:u.libelle, type:groupe.type, actif:true });
                          } else {
                            // Créer (n'existe pas encore)
                            await axios.post(`${API}/referentiels/unites`, { code:u.code, libelle:u.libelle, type:groupe.type });
                          }
                        }
                        const { data } = await axios.get(`${API}/referentiels/unites`);
                        setUnites(data);
                      } catch(e) { toast.error(e.response?.data?.error || 'Erreur'); }
                    };
                    return (
                      <div key={u.code} onClick={toggle} style={{
                        display:'flex', alignItems:'center', gap:10, padding:'10px 14px',
                        borderRadius:8, cursor:'pointer', border:'2px solid',
                        borderColor: active ? groupe.texte : '#e5e7eb',
                        background: active ? groupe.couleur : '#fafafa',
                        transition:'all .15s'
                      }}>
                        <div style={{
                          width:20, height:20, borderRadius:4, border:`2px solid ${active ? groupe.texte : '#d1d5db'}`,
                          background: active ? groupe.texte : '#fff',
                          display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0
                        }}>
                          {active && <span style={{ color:'#fff', fontSize:13, fontWeight:700 }}>✓</span>}
                        </div>
                        <div>
                          <div style={{ fontFamily:'monospace', fontWeight:700, fontSize:13, color: active ? groupe.texte : '#374151' }}>{u.code}</div>
                          <div style={{ fontSize:11, color:'#6b7280' }}>{u.libelle}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div style={{ background:'#f0fdf4', borderRadius:10, padding:'12px 16px', fontSize:12, color:'#15803d', border:'1px solid #86efac' }}>
            ✓ <strong>Unités activées ({unites.length}) :</strong> {unites.map(u => u.code).join(' · ') || 'Aucune — cliquez sur les unités pour les activer'}
          </div>
        </div>
      )}

            {onglet === 'ateliers' && (
        <div>
          {/* Formulaire ajout */}
          <div style={{ background:'#fff', borderRadius:12, padding:16, border:'1px solid #e5e7eb', marginBottom:14 }}>
            <div style={{ fontSize:13, fontWeight:700, color:'#374151', marginBottom:10 }}>Ajouter un atelier / service</div>
            <div style={{ display:'flex', gap:10, flexWrap:'wrap', alignItems:'flex-end' }}>
              <div style={{ flex:'0 0 90px' }}>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Code *</label>
                <input value={formA?.code||''} onChange={e => setFormA({...formA, code:e.target.value})} placeholder="AT3" style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:13, boxSizing:'border-box', textTransform:'uppercase' }}/>
              </div>
              <div style={{ flex:'1 1 180px' }}>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Libellé *</label>
                <input value={formA?.libelle||''} onChange={e => setFormA({...formA, libelle:e.target.value})} placeholder="Atelier 3 — Production" style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:13, boxSizing:'border-box' }}/>
              </div>
              <div style={{ flex:'0 0 150px' }}>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Type</label>
                <select value={formA?.type||'production'} onChange={e => setFormA({...formA, type:e.target.value})} style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:13 }}>
                  <option value="production">Production</option>
                  <option value="mecanique">Mécanique</option>
                  <option value="technique">Technique</option>
                  <option value="achat">Achat</option>
                  <option value="vente">Vente</option>
                  <option value="transit">Transit</option>
                  <option value="qhse">QHSE</option>
                  <option value="magasin">Magasin</option>
                  <option value="rh">RH</option>
                  <option value="direction">Direction</option>
                </select>
              </div>
              <div style={{ flex:'1 1 140px' }}>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Localisation</label>
                <input value={formA?.localisation||''} onChange={e => setFormA({...formA, localisation:e.target.value})} placeholder="Bâtiment A..." style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:13, boxSizing:'border-box' }}/>
              </div>
              <button onClick={creerAtelier} style={{ background:'#14532d', color:'#fff', border:'none', padding:'9px 18px', borderRadius:8, cursor:'pointer', fontWeight:600, flexShrink:0 }}>+ Ajouter</button>
            </div>
          </div>

          {/* Charger tous les ateliers (actifs + inactifs) */}
          {(() => {
            const chargerTous = () => axios.get(`${API}/ateliers?actif=tous`).then(({data}) => setAteliers(data)).catch(() => {});
            const toggleAtelier = async (a) => {
              try {
                await axios.put(`${API}/ateliers/${a.id}`, { ...a, actif: !a.actif });
                toast.success(a.actif ? 'Atelier désactivé' : 'Atelier réactivé');
                const { data } = await axios.get(`${API}/ateliers?actif=tous`);
                setAteliers(data);
              } catch(e) { toast.error(e.response?.data?.error || 'Erreur'); }
            };

            const TYPE_COLORS2 = {
              production:'#dcfce7', mecanique:'#dbeafe', technique:'#e0e7ff',
              achat:'#fef3c7', vente:'#fce7f3', transit:'#f3f4f6',
              qhse:'#fee2e2', magasin:'#f0fdf4', rh:'#ede9fe', direction:'#fff7ed'
            };
            const TYPE_TEXTS2 = {
              production:'#15803d', mecanique:'#1d4ed8', technique:'#4338ca',
              achat:'#92400e', vente:'#9d174d', transit:'#374151',
              qhse:'#b91c1c', magasin:'#14532d', rh:'#7c3aed', direction:'#c2410c'
            };

            return (
              <div>
                <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:10 }}>
                  <button onClick={chargerTous} style={{ background:'#eff6ff', border:'1px solid #93c5fd', color:'#1d4ed8', padding:'6px 14px', borderRadius:8, cursor:'pointer', fontSize:12 }}>
                    Afficher tous (actifs + inactifs)
                  </button>
                </div>
                <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312', overflow:'hidden' }}>
                  <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
                    <thead>
                      <tr style={{ background:'#f0fdf4' }}>
                        {['Code','Libellé','Type','Localisation','Statut','Action'].map(h => (
                          <th key={h} style={{ padding:'10px 14px', textAlign:'left', fontWeight:600, color:'#14532d', borderBottom:'2px solid #dcfce7' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {ateliers.map((a,i) => (
                        <tr key={a.id} style={{ borderBottom:'1px solid #f0fdf4', background: !a.actif ? '#f9f9f9' : i%2===0?'#fff':'#f9fefb', opacity: a.actif ? 1 : 0.6 }}>
                          <td style={{ padding:'10px 14px', fontFamily:'monospace', fontWeight:700, color: a.actif ? '#14532d' : '#9ca3af' }}>{a.code}</td>
                          <td style={{ padding:'10px 14px', fontWeight:500 }}>{a.libelle}</td>
                          <td style={{ padding:'10px 14px' }}>
                            <span style={{ background:TYPE_COLORS2[a.type]||'#f3f4f6', color:TYPE_TEXTS2[a.type]||'#374151', padding:'2px 8px', borderRadius:20, fontSize:11, fontWeight:600 }}>
                              {a.type}
                            </span>
                          </td>
                          <td style={{ padding:'10px 14px', color:'#6b7280', fontSize:12 }}>{a.localisation||'—'}</td>
                          <td style={{ padding:'10px 14px' }}>
                            <span style={{ color: a.actif ? '#16a34a' : '#dc2626', fontWeight:700, fontSize:12 }}>
                              {a.actif ? '● Actif' : '○ Inactif'}
                            </span>
                          </td>
                          <td style={{ padding:'10px 14px' }}>
                            <button onClick={() => toggleAtelier(a)} style={{
                              background: a.actif ? '#fee2e2' : '#dcfce7',
                              color: a.actif ? '#dc2626' : '#15803d',
                              border: `1px solid ${a.actif ? '#fca5a5' : '#86efac'}`,
                              padding:'4px 12px', borderRadius:6, cursor:'pointer', fontSize:11, fontWeight:600
                            }}>
                              {a.actif ? 'Désactiver' : '✓ Réactiver'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {ateliers.length === 0 && (
                    <div style={{ textAlign:'center', padding:32, color:'#9ca3af' }}>
                      <div style={{ fontSize:32, marginBottom:8 }}>🏭</div>
                      <p>Aucun atelier — créez le premier ci-dessus</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}

// Module Journal : vue V2 par défaut, journal classique à la demande
function JournalModule({ admin }) {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <JournalV2 admin={admin} onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <JournalActivite admin={admin} embarque />
    </div>
  );
}

// Module KPI : vue V2 par défaut, gestion avancée (classique) pour générer les rapports
function KPIModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <KpiV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <KPIRapports />
    </div>
  );
}

function KPIRapports() {
  const { effets } = useMotion();
  const perms = usePerms();
  const { user } = useAuth();
  const hasFinance = () => perms.has_finance || perms.is_super_admin || (user && user.role === "super_admin");
  const [trs, setTrs] = useState([]);
  const [rapports, setRapports] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [form, setForm] = useState({
    debut: (() => { const d=new Date(); d.setDate(d.getDate()-6); return d.toISOString().split('T')[0]; })(),
    fin: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/kpi/trs`),
      axios.get(`${API}/rapports`),
    ]).then(([t,r]) => { setTrs(t.data); setRapports(r.data); }).catch(() => {});
  }, []);

  const generer = async () => {
    setGenerating(true);
    try {
      await axios.post(`${API}/rapports/generer`, form);
      toast.success('Rapport généré !');
      const { data } = await axios.get(`${API}/rapports`);
      setRapports(data);
    } catch { toast.error('Erreur génération'); }
    finally { setGenerating(false); }
  };

  const couleurTRS = v => v >= 80 ? '#16a34a' : v >= 60 ? '#d97706' : '#dc2626';

  return (
    <div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
        <div style={{ background:'#fff', borderRadius:14, padding:20, border:'1px solid #e5e7eb' }}>
          <h3 style={{ margin:'0 0 16px', fontSize:14, fontWeight:700, color:'#be185d' }}>Générer un rapport</h3>
          <div style={{ display:'flex', gap:10, marginBottom:14, flexWrap:'wrap' }}>
            <div style={{ flex:1 }}>
              <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Du</label>
              <input type="date" value={form.debut} onChange={e => setForm({...form,debut:e.target.value})} style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:13, boxSizing:'border-box' }}/>
            </div>
            <div style={{ flex:1 }}>
              <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Au</label>
              <input type="date" value={form.fin} onChange={e => setForm({...form,fin:e.target.value})} style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'8px', fontSize:13, boxSizing:'border-box' }}/>
            </div>
          </div>
          <button onClick={generer} disabled={generating} style={{ background:generating?'#d1d5db':'#be185d', color:'#fff', border:'none', padding:'10px 20px', borderRadius:10, cursor:'pointer', fontWeight:700, width:'100%' }}>
            {generating ? '⏳ Génération...' : '📄 Générer PDF + Excel'}
          </button>
        </div>

        {trs.length > 0 && (
          <div style={{ background:'#fff', borderRadius:14, padding:20, border:'1px solid #e5e7eb' }}>
            <h3 style={{ margin:'0 0 14px', fontSize:14, fontWeight:700, color:'#14532d' }}>TRS par machine</h3>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={trs.slice(0,8)}>
                <XAxis dataKey="machine_code" tick={{ fontSize:10 }}/>
                <YAxis domain={[0,100]} tick={{ fontSize:10 }}/>
                <Tooltip formatter={v => v+'%'}/>
                <Bar dataKey="trs_pct" radius={[4,4,0,0]} isAnimationActive={effets.graphiques} animationDuration={800} animationEasing="ease-out">
                  {trs.slice(0,8).map((e,i) => <Cell key={i} fill={couleurTRS(e.trs_pct)}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {rapports.length > 0 && (
        <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312', overflow:'hidden', marginTop:20 }}>
          <div style={{ padding:'14px 20px', borderBottom:'1px solid #e5e7eb', fontWeight:700, fontSize:14 }}>Rapports générés</div>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
            <thead><tr style={{ background:'#fdf2f8' }}>{['Type','Période','Généré le','Télécharger'].map(h => <th key={h} style={{ padding:'10px 14px', textAlign:'left', fontWeight:600, color:'#be185d', borderBottom:'2px solid #fbcfe8' }}>{h}</th>)}</tr></thead>
            <tbody>
              {Object.values(rapports.reduce((acc,r)=>{
                const key=r.periode_debut+'_'+r.periode_fin;
                if(!acc[key]) acc[key]={...r,pdf_id:null,excel_id:null};
                if(r.pdf_path) acc[key].pdf_id=r.id;
                if(r.excel_path) acc[key].excel_id=r.id;
                return acc;
              },{})).map((r,i) => (
                <tr key={i} style={{ borderBottom:'1px solid #fdf2f8', background:i%2===0?'#fff':'#fdfafc' }}>
                  <td style={{ padding:'10px 14px' }}><span style={{ background:'#fce7f3', color:'#be185d', padding:'2px 8px', borderRadius:20, fontSize:11, fontWeight:700 }}>{r.type}</span></td>
                  <td style={{ padding:'10px 14px', fontFamily:'monospace', fontSize:12 }}>{r.periode_debut} → {r.periode_fin}</td>
                  <td style={{ padding:'10px 14px', fontSize:12, color:'#6b7280' }}>{new Date(r.created_at).toLocaleString('fr-FR')}</td>
                  <td style={{ padding:'10px 14px', display:'flex', gap:6 }}>
                    {r.pdf_id && <button onClick={async()=>{const {data}=await axios.get(`${API}/rapports/${r.pdf_id}/pdf`,{responseType:'blob'});const url=URL.createObjectURL(data);ouvrirPdfSecurise(url);}} style={{ background:'#fee2e2', color:'#dc2626', border:'1px solid #fca5a5', padding:'3px 10px', borderRadius:6, cursor:'pointer', fontSize:11 }}>📄 PDF</button>}
                    {r.excel_id && <button onClick={async()=>{const {data}=await axios.get(`${API}/rapports/${r.excel_id}/excel`,{responseType:'blob'});const url=URL.createObjectURL(data);const a=document.createElement('a');a.href=url;a.download='rapport.xlsx';a.click();}} style={{ background:'#dcfce7', color:'#15803d', border:'1px solid #86efac', padding:'3px 10px', borderRadius:6, cursor:'pointer', fontSize:11 }}>📊 Excel</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Module Stock : vue V2 par défaut, gestion avancée (classique) à la demande
function StockModule() {
  const perms = usePerms();
  const { user } = useAuth();
  const financier = !!(perms.has_finance || perms.is_super_admin || user?.role === 'super_admin');
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <StockV2 onAvance={() => setAvance(true)} financier={financier} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <Stock />
    </div>
  );
}

function Stock() {
  const perms = usePerms();
  const { user } = useAuth();
  const hasFinance = () => perms.has_finance || perms.is_super_admin || (user && user.role === "super_admin");
  const [onglet, setOnglet] = useState('inventaire');
  const [inventaire, setInventaire] = useState([]);
  const [resume, setResume] = useState({});
  const [lots, setLots] = useState([]);
  const [mouvements, setMouvements] = useState([]);
  const [emplacements, setEmplacements] = useState([]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  // Filtres
  const [filtreArt, setFiltreArt] = useState('');
  const [filtreEmpl, setFiltreEmpl] = useState('');
  const [filtreStatut, setFiltreStatut] = useState('disponible');
  // Formulaire entrée/sortie rapide
  const [showMvt, setShowMvt] = useState(false);
  const [typeMvt, setTypeMvt] = useState('entree');
  const [formMvt, setFormMvt] = useState({
    article_id:'', emplacement_id:'', qte:'', numero_lot:'',
    date_dlc:'', prix_unitaire:'', notes:'', type_mouvement:'reception_achat'
  });
  // Formulaire nouveau lot
  const [showLot, setShowLot] = useState(false);
  const [formLot, setFormLot] = useState({
    article_id:'', emplacement_id:'', numero_lot:'',
    qte_initiale:'', prix_unitaire:'0',
    date_fabrication:'', date_dlc:'', date_dluo:'',
    fournisseur_id:'', certificat_path:''
  });

  const charger = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filtreArt) params.append('search', filtreArt);
    if (filtreEmpl) params.append('emplacement_id', filtreEmpl);
    try { const {data} = await axios.get(`${API}/stock/inventaire?${params}`); setInventaire(data); } 
    catch(e) { console.error('inventaire:',e.message); setInventaire([]); }
    try { const {data} = await axios.get(`${API}/stock/resume`); setResume(data); }
    catch(e) { console.error('resume:',e.message); }
    try { const {data} = await axios.get(`${API}/stock/lots?statut=${filtreStatut}${filtreArt?`&search=${filtreArt}`:''}`); setLots(data); }
    catch(e) { console.error('lots:',e.message); setLots([]); }
    try { const {data} = await axios.get(`${API}/emplacements`); setEmplacements(data); }
    catch(e) { console.error('emplacements:',e.message); setEmplacements([]); }
    try { const {data} = await axios.get(`${API}/articles`); setArticles(data); }
    catch(e) { console.error('articles:',e.message); setArticles([]); }
    finally { setLoading(false); }
  };

  const chargerMouvements = async () => {
    try {
      const { data } = await axios.get(`${API}/stock/mouvements?limit=50`);
      setMouvements(data);
    } catch {}
  };

  useEffect(() => { charger(); }, [filtreArt, filtreStatut, filtreEmpl]);
  useEffect(() => { if (onglet === 'mouvements') chargerMouvements(); }, [onglet]);

  const creerLot = async () => {
    if (!formLot.article_id) return toast.error('Article requis');
    if (!formLot.numero_lot) return toast.error('Numéro de lot requis');
    if (!formLot.qte_initiale) return toast.error('Quantité requise');
    try {
      await axios.post(`${API}/stock/lots`, formLot);
      toast.success(`Lot ${formLot.numero_lot} créé`);
      setShowLot(false);
      setFormLot({ article_id:'', emplacement_id:'', numero_lot:'', qte_initiale:'', prix_unitaire:'0', date_fabrication:'', date_dlc:'', date_dluo:'', fournisseur_id:'', certificat_path:'' });
      charger();
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur'); }
  };

  const mvtRapide = async () => {
    if (!formMvt.article_id) return toast.error('Sélectionnez un article');
    if (!formMvt.qte || parseFloat(formMvt.qte) <= 0) return toast.error('Quantité invalide');
    try {
      const endpoint = typeMvt === 'entree' ? `${API}/stock/entree` : `${API}/stock/sortie`;
      // Envoyer en JSON avec types corrects
      const payload = {
        article_id: formMvt.article_id,
        emplacement_id: formMvt.emplacement_id || null,
        qte: parseFloat(formMvt.qte),
        notes: formMvt.notes || null,
        type_mouvement: typeMvt === 'entree' ? 'entree_manuelle' : 'sortie_manuelle',
      };
      if (typeMvt === 'entree') {
        payload.numero_lot = formMvt.numero_lot || null;
        payload.date_dlc = formMvt.date_dlc || null;
        payload.prix_unitaire = parseFloat(formMvt.prix_unitaire) || 0;
      }
      await axios.post(endpoint, payload);
      toast.success(typeMvt === 'entree' ? '✓ Entrée enregistrée' : '✓ Sortie enregistrée');
      setShowMvt(false);
      setFormMvt({ article_id:'', emplacement_id:'', qte:'', numero_lot:'', date_dlc:'', prix_unitaire:'', notes:'' });
      charger();
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur entrée/sortie'); }
  };

  const STATUT_LOT = {
    disponible: { bg:'#dcfce7', tx:'#15803d' },
    quarantaine: { bg:'#fef3c7', tx:'#92400e' },
    bloque:      { bg:'#fee2e2', tx:'#dc2626' },
    perime:      { bg:'#f3f4f6', tx:'#6b7280' },
    epuise:      { bg:'#f3f4f6', tx:'#9ca3af' },
  };

  const stockTotal = inventaire.reduce((s, i) => s + parseFloat(i.stock_total_dispo || 0), 0);
  const alertesBas = inventaire.filter(i => i.alerte_stock_bas).length;
  const lotsExpires = lots.filter(l => l.date_dlc && new Date(l.date_dlc) < new Date()).length;
  const lotsProches = lots.filter(l => {
    if (!l.date_dlc) return false;
    const diff = (new Date(l.date_dlc) - new Date()) / 86400000;
    return diff >= 0 && diff <= 30;
  }).length;

  return (
    <div>
      {/* KPI résumé */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))', gap:12, marginBottom:20 }}>
        {[
          { label:'Articles en stock', value: resume.nb_articles || inventaire.length, color:'#1d4ed8', bg:'#dbeafe', icon:'📦' },
          { label:'Valeur totale', value: hasFinance() ? `${parseFloat(resume.valeur_totale||0).toLocaleString('fr-FR')} FCFA` : '••••', color:'#15803d', bg:'#dcfce7', icon:'💰' },
          { label:'Alertes stock bas', value: resume.nb_alertes || alertesBas, color: (resume.nb_alertes||alertesBas)>0?'#dc2626':'#15803d', bg: (resume.nb_alertes||alertesBas)>0?'#fee2e2':'#dcfce7', icon:'⚠' },
          { label:'Lots actifs', value: resume.nb_lots_actifs || lots.filter(l=>l.statut==='disponible').length, color:'#15803d', bg:'#dcfce7', icon:'🏷' },
          { label:'Lots expirés', value: resume.nb_lots_expires || lotsExpires, color: (resume.nb_lots_expires||lotsExpires)>0?'#dc2626':'#15803d', bg: (resume.nb_lots_expires||lotsExpires)>0?'#fee2e2':'#dcfce7', icon:'⏰' },
          { label:'DLC < 30 jours', value: resume.nb_lots_proches || lotsProches, color: (resume.nb_lots_proches||lotsProches)>0?'#d97706':'#15803d', bg: (resume.nb_lots_proches||lotsProches)>0?'#fef3c7':'#dcfce7', icon:'📅' },
        ].map(k => {
          const texte = k.label === 'Valeur totale';
          return (
            <AnimatedCard key={k.label} className="naido-kpi" style={{ background:'#fff', '--kpi-bg':'#fff', borderRadius:20, border:'1px solid #e1e7ee', boxShadow:'0 2px 10px #223a5312', padding:16 }}>
              <span className="naido-pastille" style={{ background:k.bg }}>{k.icon}</span>
              <div style={{ fontSize:11, color:'#586a7e', fontWeight:700, textTransform:'uppercase', letterSpacing:'.04em', marginTop:10 }}>{k.label}</div>
              <div style={{ fontSize:texte?18:28, fontWeight:800, color:k.color, marginTop:4, letterSpacing:'-.03em', fontVariantNumeric:'tabular-nums' }}>
                {texte ? k.value : <AnimatedCounter valeur={Number(k.value) || 0}/>}
              </div>
            </AnimatedCard>
          );
        })}
      </div>

      {/* Barre actions */}
      <div style={{ display:'flex', gap:10, marginBottom:16, flexWrap:'wrap', alignItems:'center' }}>
        <input value={filtreArt} onChange={e => setFiltreArt(e.target.value)}
          placeholder="🔍 Filtrer par article..."
          style={{ flex:1, minWidth:200, border:'1px solid #d1d5db', borderRadius:8, padding:'9px 14px', fontSize:13 }}/>
        <button onClick={() => { setTypeMvt('entree'); setShowMvt(true); }}
          style={{ background:'#15803d', color:'#fff', border:'none', padding:'9px 18px', borderRadius:8, cursor:'pointer', fontWeight:700 }}>
          + Entrée
        </button>
        <button onClick={() => { setTypeMvt('sortie'); setShowMvt(true); }}
          style={{ background:'#dc2626', color:'#fff', border:'none', padding:'9px 18px', borderRadius:8, cursor:'pointer', fontWeight:700 }}>
          − Sortie
        </button>
        <button onClick={() => setShowLot(true)}
          style={{ background:'#0369a1', color:'#fff', border:'none', padding:'9px 18px', borderRadius:8, cursor:'pointer', fontWeight:700 }}>
          🏷 Nouveau lot
        </button>
        <button onClick={charger} style={{ background:'#f3f4f6', color:'#374151', border:'1px solid #d1d5db', padding:'9px 14px', borderRadius:8, cursor:'pointer' }}>
          🔄
        </button>
      </div>

      {/* Formulaire entrée/sortie rapide */}
      {showMvt && (
        <div style={{ background:'#fff', borderRadius:12, padding:20, border:`2px solid ${typeMvt==='entree'?'#86efac':'#fca5a5'}`, marginBottom:16, position:'relative', zIndex:10 }}>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:14 }}>
            <h4 style={{ margin:0, color:typeMvt==='entree'?'#15803d':'#dc2626', fontWeight:700, fontSize:15 }}>
              {typeMvt==='entree' ? '+ Entrée stock' : '− Sortie stock'}
            </h4>
            <button onClick={() => setShowMvt(false)} style={{ background:'none', border:'none', fontSize:18, cursor:'pointer', color:'#9ca3af' }}>✕</button>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))', gap:12, marginBottom:12 }}>
            <div>
              <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Article *</label>
              <select value={formMvt.article_id} onChange={e => setFormMvt({...formMvt,article_id:e.target.value})}
                style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13 }}>
                <option value="">-- Sélectionner --</option>
                {articles.map(a => <option key={a.id} value={a.id}>{a.code} — {a.designation}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Emplacement</label>
              <select value={formMvt.emplacement_id} onChange={e => setFormMvt({...formMvt,emplacement_id:e.target.value})}
                style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13 }}>
                <option value="">-- Sélectionner --</option>
                {emplacements.map(e => <option key={e.id} value={e.id}>{e.code} — {e.libelle}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Quantité *</label>
              <input type="number" step="0.001" value={formMvt.qte} onChange={e => setFormMvt({...formMvt,qte:e.target.value})}
                placeholder="0.000" style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13, textAlign:'center', boxSizing:'border-box' }}/>
            </div>
            {typeMvt === 'entree' && (
              <>
                <div>
                  <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>N° Lot</label>
                  <input value={formMvt.numero_lot} onChange={e => setFormMvt({...formMvt,numero_lot:e.target.value})}
                    placeholder="LOT-20260429-001"
                    style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13, fontFamily:'monospace', boxSizing:'border-box' }}/>
                </div>
                <div>
                  <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Date DLC</label>
                  <input type="date" value={formMvt.date_dlc} onChange={e => setFormMvt({...formMvt,date_dlc:e.target.value})}
                    style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13, boxSizing:'border-box' }}/>
                </div>
                <div>
                  <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Prix unitaire</label>
                  <input type="number" value={formMvt.prix_unitaire} onChange={e => setFormMvt({...formMvt,prix_unitaire:e.target.value})}
                    placeholder="0" style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13, textAlign:'center', boxSizing:'border-box' }}/>
                </div>
              </>
            )}
            <div>
              <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>Notes</label>
              <input value={formMvt.notes} onChange={e => setFormMvt({...formMvt,notes:e.target.value})}
                placeholder="Motif, référence..."
                style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13, boxSizing:'border-box' }}/>
            </div>
          </div>
          <div style={{ display:'flex', gap:10 }}>
            <button onClick={mvtRapide}
              style={{ background:typeMvt==='entree'?'#15803d':'#dc2626', color:'#fff', border:'none', padding:'10px 28px', borderRadius:10, cursor:'pointer', fontWeight:700, fontSize:14 }}>
              ✓ Confirmer {typeMvt==='entree'?'l\'entrée':'la sortie'}
            </button>
            <button onClick={() => setShowMvt(false)} style={{ background:'#f3f4f6', border:'none', padding:'10px 20px', borderRadius:10, cursor:'pointer' }}>Annuler</button>
          </div>
        </div>
      )}

      {/* Formulaire nouveau lot */}
      {showLot && (
        <div style={{ background:'#fff', borderRadius:12, padding:20, border:'2px solid #93c5fd', marginBottom:16, position:'relative', zIndex:10 }}>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:14 }}>
            <h4 style={{ margin:0, color:'#0369a1', fontWeight:700, fontSize:15 }}>🏷 Créer un nouveau lot</h4>
            <button onClick={() => setShowLot(false)} style={{ background:'none', border:'none', fontSize:18, cursor:'pointer', color:'#9ca3af' }}>✕</button>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))', gap:12, marginBottom:14 }}>
            {[
              ['Article *','article_id','select-art'],
              ['Emplacement','emplacement_id','select-empl'],
              ['N° Lot *','numero_lot','text'],
              ['Quantité initiale *','qte_initiale','number'],
              ['Prix unitaire','prix_unitaire','number'],
              ['Date fabrication','date_fabrication','date'],
              ['Date DLC','date_dlc','date'],
              ['Date DLUO','date_dluo','date'],
            ].map(([label, key, type]) => (
              <div key={key}>
                <label style={{ fontSize:11, fontWeight:600, display:'block', marginBottom:3 }}>{label}</label>
                {type === 'select-art' ? (
                  <select value={formLot[key]} onChange={e => setFormLot({...formLot,[key]:e.target.value})}
                    style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13 }}>
                    <option value="">-- Sélectionner --</option>
                    {articles.map(a => <option key={a.id} value={a.id}>{a.code} — {a.designation}</option>)}
                  </select>
                ) : type === 'select-empl' ? (
                  <select value={formLot[key]} onChange={e => setFormLot({...formLot,[key]:e.target.value})}
                    style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13 }}>
                    <option value="">-- Sélectionner --</option>
                    {emplacements.map(e => <option key={e.id} value={e.id}>{e.code} — {e.libelle}</option>)}
                  </select>
                ) : (
                  <input type={type} value={formLot[key]} onChange={e => setFormLot({...formLot,[key]:e.target.value})}
                    style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:8, padding:'9px', fontSize:13,
                      boxSizing:'border-box', textAlign:type==='number'?'center':'left',
                      fontFamily:key==='numero_lot'?'monospace':'inherit' }}/>
                )}
              </div>
            ))}
          </div>
          <div style={{ display:'flex', gap:10 }}>
            <button onClick={creerLot} style={{ background:'#0369a1', color:'#fff', border:'none', padding:'10px 28px', borderRadius:10, cursor:'pointer', fontWeight:700 }}>
              ✓ Créer le lot
            </button>
            <button onClick={() => setShowLot(false)} style={{ background:'#f3f4f6', border:'none', padding:'10px 20px', borderRadius:10, cursor:'pointer' }}>Annuler</button>
          </div>
        </div>
      )}

      {/* Navigation onglets */}
      <div style={{ display:'flex', gap:0, marginBottom:16, borderBottom:'2px solid #e5e7eb' }}>
        {[
          ['inventaire','📊 Inventaire','État du stock par article'],
          ['lots','🏷 Lots','Chaque livraison reçue = 1 lot traçable'],
          ['mouvements','📋 Mouvements','Journal de toutes les entrées/sorties'],
          ['emplacements','🏭 Emplacements','Magasin MP, PF, Quarantaine...'],
        ].map(([id, label, tooltip]) => (
          <button key={id} onClick={() => setOnglet(id)} title={tooltip} style={{
            padding:'10px 20px', border:'none', background:'none', cursor:'pointer', fontSize:13,
            fontWeight: onglet===id ? 700 : 400,
            color: onglet===id ? '#1d4ed8' : '#6b7280',
            borderBottom: onglet===id ? '3px solid #1d4ed8' : '3px solid transparent',
          }}>
            {label}
            {onglet!==id && <div style={{fontSize:9,color:'#9ca3af',marginTop:2}}>{tooltip}</div>}
          </button>
        ))}
      </div>

      {/* ── INVENTAIRE ── */}
      {onglet === 'inventaire' && (
        <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312', overflow:'auto' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13, minWidth:700 }}>
            <thead>
              <tr style={{ background:'#eff6ff' }}>
                {['Code','Article','Emplacement','Atelier','Unité','Stock dispo','Valeur','⚠','Actions'].map(h => (
                  <th key={h} style={{ padding:'10px 14px', textAlign:'left', fontWeight:700, color:'#1d4ed8', borderBottom:'2px solid #bfdbfe', whiteSpace:'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {inventaire.map((a, i) => (
                <tr key={a.id} style={{ borderBottom:'1px solid #eff6ff', background: a.alerte_stock_bas ? '#fff7ed' : i%2===0?'#fff':'#f8faff' }}>
                  <td style={{ padding:'9px 14px', fontFamily:'monospace', fontWeight:700, color:'#1d4ed8', fontSize:12 }}>{a.article_code||a.code}</td>
                  <td style={{ padding:'9px 14px', fontWeight:500, fontSize:12 }}>{a.designation}</td>
                  <td style={{ padding:'9px 14px' }}>
                    <span style={{ fontFamily:'monospace', background:'#e0e7ff', color:'#4338ca', padding:'2px 8px', borderRadius:6, fontSize:11, fontWeight:700 }}>
                      {a.emplacement_code||'—'}
                    </span>
                    <div style={{ fontSize:10, color:'#9ca3af', marginTop:2 }}>{a.emplacement_libelle||''}</div>
                  </td>
                  <td style={{ padding:'9px 14px', fontSize:11, color:'#6b7280' }}>{a.atelier_code||'—'}</td>
                  <td style={{ padding:'9px 14px' }}><span style={{ fontFamily:'monospace', background:'#dbeafe', color:'#1d4ed8', padding:'2px 6px', borderRadius:4, fontSize:12 }}>{a.unite||'—'}</span></td>
                  <td style={{ padding:'9px 14px', fontWeight:800, fontSize:15, color: parseFloat(a.qte_disponible||0) === 0 ? '#dc2626' : '#15803d' }}>
                    {parseFloat(a.qte_disponible||0).toFixed(3)}
                  </td>
                  <td style={{ padding:'9px 14px', fontWeight:600 }}>
                    {hasFinance() ? `${parseFloat(a.valeur_stock||0).toLocaleString('fr-FR')} FCFA` : <span style={{color:'#d1d5db'}}>••••</span>}
                  </td>
                  <td style={{ padding:'9px 14px', textAlign:'center' }}>
                    {a.alerte_stock_bas && <span style={{ color:'#d97706', fontWeight:700 }}>⚠</span>}
                  </td>
                  <td style={{ padding:'9px 14px' }}>
                    <div style={{ display:'flex', gap:4 }}>
                      <button onClick={()=>{ setTypeMvt('entree'); setFormMvt({...formMvt, article_id:a.id}); setShowMvt(true); }}
                        style={{ background:'#dcfce7', color:'#15803d', border:'none', padding:'3px 8px', borderRadius:6, cursor:'pointer', fontSize:10, fontWeight:700 }}>
                        + Entrée
                      </button>
                      <button onClick={()=>{ setTypeMvt('sortie'); setFormMvt({...formMvt, article_id:a.id}); setShowMvt(true); }}
                        style={{ background:'#fee2e2', color:'#dc2626', border:'none', padding:'3px 8px', borderRadius:6, cursor:'pointer', fontSize:10, fontWeight:700 }}>
                        − Sortie
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {inventaire.length === 0 && (
            <div style={{ textAlign:'center', padding:48, color:'#9ca3af' }}>
              <div style={{ fontSize:40, marginBottom:12 }}>📦</div>
              <p>Aucun article en stock — faites une entrée pour commencer</p>
            </div>
          )}
        </div>
      )}

      {/* ── LOTS ── */}
      {onglet === 'lots' && (
        <div>
          <div style={{ display:'flex', gap:8, marginBottom:12, flexWrap:'wrap' }}>
            {['disponible','quarantaine','bloque','perime','epuise'].map(s => (
              <button key={s} onClick={() => setFiltreStatut(s)} style={{
                padding:'6px 14px', borderRadius:20, border:'2px solid',
                borderColor: filtreStatut===s ? STATUT_LOT[s]?.tx||'#374151' : '#e5e7eb',
                background: filtreStatut===s ? STATUT_LOT[s]?.bg||'#f3f4f6' : '#fff',
                color: filtreStatut===s ? STATUT_LOT[s]?.tx||'#374151' : '#6b7280',
                cursor:'pointer', fontSize:12, fontWeight: filtreStatut===s ? 700 : 400,
              }}>{s}</button>
            ))}
          </div>
          <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312', overflow:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13, minWidth:800 }}>
              <thead>
                <tr style={{ background:'#eff6ff' }}>
                  {['N° Lot','Article','Emplacement','Qté dispo','Qté init.','DLC','DLUO','Statut','Actions'].map(h => (
                    <th key={h} style={{ padding:'10px 14px', textAlign:'left', fontWeight:700, color:'#1d4ed8', borderBottom:'2px solid #bfdbfe', whiteSpace:'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lots.map((l, i) => {
                  const sc = STATUT_LOT[l.statut] || STATUT_LOT.disponible;
                  const dlcDate = l.date_dlc ? new Date(l.date_dlc) : null;
                  const joursRestants = dlcDate ? Math.ceil((dlcDate - new Date()) / 86400000) : null;
                  const dlcColor = joursRestants !== null ? (joursRestants < 0 ? '#dc2626' : joursRestants < 30 ? '#d97706' : '#15803d') : '#9ca3af';
                  return (
                    <tr key={l.id} style={{ borderBottom:'1px solid #eff6ff', background:i%2===0?'#fff':'#f8faff' }}>
                      <td style={{ padding:'9px 14px', fontFamily:'monospace', fontWeight:700, color:'#0369a1', fontSize:12 }}>{l.numero_lot}</td>
                      <td style={{ padding:'9px 14px', fontSize:12 }}>{l.article_code} — {l.article_designation?.substring(0,25)}</td>
                      <td style={{ padding:'9px 14px', fontSize:12, color:'#6b7280' }}>{l.emplacement_code||'—'}</td>
                      <td style={{ padding:'9px 14px', fontWeight:700, color: parseFloat(l.qte_disponible||0)===0?'#dc2626':'#15803d' }}>
                        {parseFloat(l.qte_disponible||0).toFixed(3)}
                      </td>
                      <td style={{ padding:'9px 14px', color:'#6b7280' }}>{parseFloat(l.qte_initiale||0).toFixed(3)}</td>
                      <td style={{ padding:'9px 14px', color:dlcColor, fontWeight: joursRestants!==null&&joursRestants<30?700:400 }}>
                        {dlcDate ? dlcDate.toLocaleDateString('fr-FR') : '—'}
                        {joursRestants !== null && <span style={{ fontSize:10, marginLeft:4 }}>({joursRestants}j)</span>}
                      </td>
                      <td style={{ padding:'9px 14px', color:'#6b7280', fontSize:12 }}>
                        {l.date_dluo ? new Date(l.date_dluo).toLocaleDateString('fr-FR') : '—'}
                      </td>
                      <td style={{ padding:'9px 14px' }}>
                        <span style={{ background:sc.bg, color:sc.tx, padding:'2px 8px', borderRadius:20, fontSize:11, fontWeight:600 }}>{l.statut}</span>
                      </td>
                      <td style={{ padding:'9px 14px' }}>
                        <div style={{ display:'flex', gap:5 }}>
                          {l.statut === 'disponible' && (
                            <button onClick={async () => {
                              try { await axios.put(`${API}/stock/lots/${l.id}`, { statut:'quarantaine' }); toast.success('Mis en quarantaine'); charger(); }
                              catch { toast.error('Erreur'); }
                            }} style={{ background:'#fef3c7', color:'#92400e', border:'none', padding:'3px 8px', borderRadius:6, cursor:'pointer', fontSize:10 }}>
                              Quarantaine
                            </button>
                          )}
                          {l.statut === 'quarantaine' && (
                            <button onClick={async () => {
                              try { await axios.put(`${API}/stock/lots/${l.id}`, { statut:'disponible' }); toast.success('Libéré'); charger(); }
                              catch { toast.error('Erreur'); }
                            }} style={{ background:'#dcfce7', color:'#15803d', border:'none', padding:'3px 8px', borderRadius:6, cursor:'pointer', fontSize:10 }}>
                              Libérer
                            </button>
                          )}
                          <button onClick={async () => {
                            if (!(await confirmer('Bloquer ce lot ?'))) return;
                            try { await axios.put(`${API}/stock/lots/${l.id}`, { statut:'bloque' }); toast.success('Lot bloqué'); charger(); }
                            catch { toast.error('Erreur'); }
                          }} style={{ background:'#fee2e2', color:'#dc2626', border:'none', padding:'3px 8px', borderRadius:6, cursor:'pointer', fontSize:10 }}>
                            Bloquer
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {lots.length === 0 && (
              <div style={{ textAlign:'center', padding:40, color:'#9ca3af' }}>
                <p>Aucun lot avec le statut "{filtreStatut}"</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MOUVEMENTS ── */}
      {onglet === 'mouvements' && (
        <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312', overflow:'auto' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13, minWidth:700 }}>
            <thead>
              <tr style={{ background:'#eff6ff' }}>
                {['Date','Article','Type','Emplacement','Quantité','N° Lot','Notes','Par'].map(h => (
                  <th key={h} style={{ padding:'10px 14px', textAlign:'left', fontWeight:700, color:'#1d4ed8', borderBottom:'2px solid #bfdbfe', whiteSpace:'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {mouvements.map((m, i) => (
                <tr key={m.id} style={{ borderBottom:'1px solid #eff6ff', background:i%2===0?'#fff':'#f8faff' }}>
                  <td style={{ padding:'9px 14px', fontSize:12, whiteSpace:'nowrap' }}>{new Date(m.created_at).toLocaleString('fr-FR')}</td>
                  <td style={{ padding:'9px 14px', fontSize:12 }}>{m.article_code} — {m.article_designation?.substring(0,20)}</td>
                  <td style={{ padding:'9px 14px' }}>
                    <span style={{ background: m.type==='entree'?'#dcfce7':'#fee2e2', color: m.type==='entree'?'#15803d':'#dc2626', padding:'2px 8px', borderRadius:20, fontSize:11, fontWeight:700 }}>
                      {m.type==='entree'?'+ Entrée':'− Sortie'}
                    </span>
                  </td>
                  <td style={{ padding:'9px 14px', fontSize:12, color:'#6b7280' }}>{m.emplacement_code||'—'}</td>
                  <td style={{ padding:'9px 14px', fontWeight:700, color: m.type==='entree'?'#15803d':'#dc2626' }}>
                    {m.type==='entree'?'+':'-'}{parseFloat(m.qte||0).toFixed(3)}
                  </td>
                  <td style={{ padding:'9px 14px', fontFamily:'monospace', fontSize:11, color:'#0369a1' }}>{m.numero_lot||'—'}</td>
                  <td style={{ padding:'9px 14px', fontSize:12, color:'#6b7280' }}>{m.notes||'—'}</td>
                  <td style={{ padding:'9px 14px', fontSize:11, color:'#9ca3af' }}>{m.cree_par_nom||'—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {mouvements.length === 0 && (
            <div style={{ textAlign:'center', padding:40, color:'#9ca3af' }}>
              <p>Aucun mouvement enregistré</p>
            </div>
          )}
        </div>
      )}

      {/* ── EMPLACEMENTS ── */}
      {onglet === 'emplacements' && (
        <div>
          <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312', overflow:'hidden' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
              <thead>
                <tr style={{ background:'#eff6ff' }}>
                  {['Code','Libellé','Atelier','Type','Capacité max','Articles stockés'].map(h => (
                    <th key={h} style={{ padding:'10px 14px', textAlign:'left', fontWeight:700, color:'#1d4ed8', borderBottom:'2px solid #bfdbfe' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {emplacements.map((e, i) => (
                  <tr key={e.id} style={{ borderBottom:'1px solid #eff6ff', background:i%2===0?'#fff':'#f8faff' }}>
                    <td style={{ padding:'9px 14px', fontFamily:'monospace', fontWeight:700, color:'#1d4ed8' }}>{e.code}</td>
                    <td style={{ padding:'9px 14px', fontWeight:500 }}>{e.libelle}</td>
                    <td style={{ padding:'9px 14px', fontSize:12, color:'#6b7280' }}>{e.atelier_libelle||e.atelier_code||'—'}</td>
                    <td style={{ padding:'9px 14px' }}>
                      <span style={{ background:'#dbeafe', color:'#1d4ed8', padding:'2px 8px', borderRadius:20, fontSize:11 }}>{e.type}</span>
                    </td>
                    <td style={{ padding:'9px 14px', color:'#6b7280' }}>{e.capacite_max_kg ? `${e.capacite_max_kg} kg` : '—'}</td>
                    <td style={{ padding:'9px 14px', color:'#374151' }}>
                      {inventaire.filter(a => a.emplacement_id === e.id).length} articles
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {emplacements.length === 0 && (
              <div style={{ textAlign:'center', padding:40, color:'#9ca3af' }}>
                <p>Aucun emplacement — créez-en dans Référentiels</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


function Alertes({ onOuvrir }) {
  const [notifs, setNotifs] = useState([]);
  useEffect(() => { axios.get(`${API}/notifications`).then(r => setNotifs((r.data && r.data.items) || [])).catch(() => {}); }, []);
  const [alertes, setAlertes] = useState([]);
  const [count, setCount] = useState(0);
  const { user: userSug } = useAuth();
  const [suggs, setSuggs] = useState([]);
  const estAdminSug = ['super_admin','directeur','chef_atelier'].includes(userSug?.role);
  const chargerSuggs = () => { if (estAdminSug) axios.get(`${API}/suggestions`).then(r => setSuggs(Array.isArray(r.data) ? r.data : [])).catch(() => {}); };
  useEffect(() => { chargerSuggs(); }, [estAdminSug]);
  const traiterSugg = async (id, statut) => {
    try {
      await axios.patch(`${API}/suggestions/${id}`, { statut });
      toast.success(statut === 'acceptee' ? 'Suggestion acceptée' : 'Suggestion refusée');
      chargerSuggs();
      window.dispatchEvent(new Event('naido:alertes'));
    } catch (e) { toast.error(e.response?.data?.error || 'Action impossible'); }
  };
  const nbSuggAttente = suggs.filter(s => (s.statut || 'nouvelle') === 'nouvelle').length;

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/alertes`),
      axios.get(`${API}/alertes/count`),
    ]).then(([a,c]) => { setAlertes(a.data); setCount(c.data.count); }).catch(() => {});
    const iv = setInterval(() => {
      axios.get(`${API}/alertes`).then(({data}) => setAlertes(data)).catch(() => {});
    }, 30000);
    return () => clearInterval(iv);
  }, []);

  // Recharge « À traiter » ici et le compteur du menu (les deux viennent du serveur)
  const rafraichir = () => {
    axios.get(`${API}/notifications`).then(r => setNotifs((r.data && r.data.items) || [])).catch(() => {});
    axios.get(`${API}/alertes`).then(({data}) => setAlertes(data)).catch(() => {});
    window.dispatchEvent(new Event('naido:alertes'));
  };

  const lire = async (id) => {
    await axios.put(`${API}/alertes/${id}/lire`);
    setAlertes(prev => prev.map(a => a.id===id ? {...a,lue:true} : a));
    rafraichir();
  };

  const lireTout = async () => {
    await axios.put(`${API}/alertes/lire-tout`);
    setAlertes(prev => prev.map(a => ({...a,lue:true})));
    toast.success('Toutes les alertes marquées comme lues');
    rafraichir();
  };

  const TYPE_CONFIG = {
    trs_bas:         { label:'TRS Bas',         icon:'📉', color:'#dc2626', bg:'#fee2e2' },
    rebus_eleve:     { label:'Rebus Élevé',      icon:'⚠️',  color:'#d97706', bg:'#fef3c7' },
    arret_long:      { label:'Arrêt Long',       icon:'⏹',  color:'#7c3aed', bg:'#ede9fe' },
    stock_bas:       { label:'Stock Bas',        icon:'📦',  color:'#0369a1', bg:'#e0f2fe' },
    objectif_atteint:{ label:'Objectif Atteint', icon:'🎯',  color:'#15803d', bg:'#dcfce7' },
  };

  const nonLues = alertes.filter(a => !a.lue).length;

  return (
    <div>
      {estAdminSug && (
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 14, marginBottom: 16 }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>
            💡 Suggestions {nbSuggAttente > 0 && <span style={{ background:'#dc2626', color:'#fff', padding:'2px 8px', borderRadius:20, fontSize:12, marginLeft:6 }}>{nbSuggAttente}</span>}
          </div>
          {suggs.length === 0 && <p style={{ color:'#6b7280', margin:'6px 0 0', fontSize:13 }}>Aucune suggestion pour le moment.</p>}
          {suggs.map(s => {
            const attente = (s.statut || 'nouvelle') === 'nouvelle';
            return (
              <div key={s.id} style={{ borderTop:'1px solid #f3f4f6', padding:'10px 0' }}>
                <div style={{ display:'flex', justifyContent:'space-between', flexWrap:'wrap', gap:6, fontSize:12, color:'#6b7280' }}>
                  <span>De <strong style={{ color:'#111827' }}>{`${s.prenom || ''} ${s.nom || ''}`.trim() || 'Utilisateur inconnu'}</strong> ({s.role}){s.page ? ` · page ${s.page}` : ''}</span>
                  <span>{new Date(s.created_at).toLocaleString('fr-FR')}</span>
                </div>
                <div style={{ fontSize:14, color:'#111827', whiteSpace:'pre-wrap', marginTop:6 }}>{s.texte}</div>
                <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:8 }}>
                  {attente ? (
                    <>
                      <button onClick={() => traiterSugg(s.id, 'acceptee')} style={{ padding:'6px 12px', borderRadius:8, border:'none', background:'#15803d', color:'#fff', fontWeight:600, cursor:'pointer', fontSize:12 }}>✔ Accepter</button>
                      <button onClick={() => traiterSugg(s.id, 'refusee')} style={{ padding:'6px 12px', borderRadius:8, border:'1px solid #d1d5db', background:'#fff', color:'#b91c1c', fontWeight:600, cursor:'pointer', fontSize:12 }}>✖ Refuser</button>
                    </>
                  ) : (
                    <span style={{ fontSize:12, fontWeight:600, color: s.statut === 'acceptee' ? '#15803d' : '#b91c1c' }}>
                      {s.statut === 'acceptee' ? '✔ Acceptée' : '✖ Refusée'}{s.traite_par_nom ? ` par ${s.traite_par_nom}` : ''}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {notifs.length > 0 && (<div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 14, marginBottom: 16 }}>
        <div style={{ fontWeight: 700, marginBottom: 10 }}>🔔 À traiter maintenant</div>
        {notifs.map((n, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: i ? '1px solid #f3f4f6' : 'none' }}>
            <span style={{ background: '#dc2626', color: '#fff', borderRadius: 999, minWidth: 24, height: 24, padding: '0 7px', fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{n.nombre}</span>
            <span style={{ flex: 1, fontSize: 13 }}>{n.titre}</span>
            {onOuvrir && <button onClick={() => onOuvrir(n.ecran)} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Ouvrir</button>}
          </div>
        ))}
      </div>)}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
        <h3 style={{ margin:0, fontSize:15, fontWeight:700 }}>
          Alertes {nonLues > 0 && <span style={{ background:'#dc2626', color:'#fff', padding:'2px 8px', borderRadius:20, fontSize:12, marginLeft:8 }}>{nonLues}</span>}
        </h3>
        <div style={{ display:'flex', gap:8 }}>
          <button onClick={() => axios.post(`${API}/alertes/verifier`).then(() => toast.success('Vérification effectuée')).catch(() => {})}
            style={{ background:'#eff6ff', border:'1px solid #93c5fd', color:'#1d4ed8', padding:'7px 14px', borderRadius:8, cursor:'pointer', fontSize:13 }}>
            🔄 Vérifier
          </button>
          {nonLues > 0 && (
            <button onClick={lireTout} style={{ background:'#f3f4f6', border:'1px solid #d1d5db', color:'#374151', padding:'7px 14px', borderRadius:8, cursor:'pointer', fontSize:13 }}>
              Tout marquer lu
            </button>
          )}
        </div>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
        {alertes.map(a => {
          const cfg = TYPE_CONFIG[a.type] || { label:a.type, icon:'⚡', color:'#374151', bg:'#f3f4f6' };
          return (
            <div key={a.id} style={{ background:a.lue?'#fafafa':cfg.bg, borderRadius:12, padding:'12px 16px', border:`1px solid ${a.lue?'#e5e7eb':cfg.color}`, opacity:a.lue?0.7:1, display:'flex', alignItems:'flex-start', gap:12 }}>
              <span style={{ fontSize:20, flexShrink:0 }}>{cfg.icon}</span>
              <div style={{ flex:1 }}>
                <div style={{ display:'flex', justifyContent:'space-between', flexWrap:'wrap', gap:6 }}>
                  <span style={{ fontWeight:700, color:cfg.color, fontSize:13 }}>{cfg.label}</span>
                  <span style={{ fontSize:11, color:'#9ca3af' }}>{new Date(a.created_at).toLocaleString('fr-FR')}</span>
                </div>
                <div style={{ fontSize:13, color:'#374151', marginTop:4 }}>{a.message}</div>
              </div>
              {!a.lue && (
                <button onClick={() => lire(a.id)} style={{ background:'none', border:'none', color:'#9ca3af', cursor:'pointer', fontSize:18, padding:4 }}>✓</button>
              )}
            </div>
          );
        })}
        {alertes.length === 0 && (
          <div style={{ background:'#fff', borderRadius:14, padding:48, textAlign:'center', border:'1px solid #e5e7eb' }}>
            <div style={{ fontSize:36, marginBottom:8 }}>✅</div>
            <p style={{ color:'#6b7280' }}>Aucune alerte de production</p>
          </div>
        )}
      </div>
      <SectionStockBas />
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// COMPOSANT PRINCIPAL — CHEF ATELIER
// ══════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════
// PAGE PARAMÈTRES SYSTÈME (Super Admin)
// ══════════════════════════════════════════════════════════════
function ParametresSysteme() {
  const perms = usePerms();
  const { user } = useAuth();
  const [params, setParams] = useState([]);
  const [permRoles, setPermRoles] = useState([]);
  const [onglet, setOnglet] = useState('systeme');
  const [editing, setEditing] = useState({});
  const [logs, setLogs] = useState([]);

  const MODULES = ['dashboard','production','planning','stock','articles','bons_cession',
    'vente','achat','qhse','gmao','rh','kpi','ia','utilisateurs','parametres'];
  const ROLES = ['directeur','chef_atelier','responsable_qhse','responsable_rh',
    'technicien_regleur','operateur','controleur_qualite','comptable',
    'responsable_stock','commercial','technicien_gmao','emballeur','transitaire'];
  const ROLE_LABELS = {
    directeur:'Directeur', chef_atelier:'Chef Atelier', responsable_qhse:'Resp. QHSE', transitaire:'Transitaire',
    responsable_rh:'Resp. RH', technicien_regleur:'Tech. Régleur', operateur:'Opérateur',
    controleur_qualite:'Ctrl. Qualité', comptable:'Comptable',
    responsable_stock:'Resp. Stock', commercial:'Commercial',
    technicien_gmao:'Tech. GMAO', emballeur:'Emballeur',
  };

  const charger = async () => {
    try {
      const [p, pr] = await Promise.all([
        axios.get(`${API}/parametres`),
        axios.get(`${API}/permissions/roles`),
      ]);
      setParams(p.data);
      setPermRoles(pr.data);
    } catch(e) { toast.error('Erreur chargement'); }
  };

  const chargerLogs = async () => {
    try { const {data}=await axios.get(`${API}/logs?limit=50`); setLogs(data); } catch {}
  };

  useEffect(() => { charger(); }, []);
  useEffect(() => { if (onglet==='logs') chargerLogs(); }, [onglet]);

  const sauverParam = async (cle, valeur) => {
    try {
      await axios.put(`${API}/parametres/${cle}`, {valeur});
      toast.success('Paramètre sauvegardé ✓');
      setEditing(prev => ({...prev, [cle]:false}));
      charger();
    } catch(e) { toast.error(e.response?.data?.detail || 'Erreur'); }
  };

  const togglePerm = async (role, module, field, currentVal) => {
    const perm = permRoles.find(p=>p.role===role&&p.module===module) || {
      role, module, peut_voir:false, peut_creer:false, peut_modifier:false, peut_supprimer:false, voir_finance:false
    };
    const updated = {...perm, [field]: !currentVal};
    try {
      await axios.put(`${API}/permissions/roles/${role}/${module}`, updated);
      charger();
    } catch { toast.error('Erreur'); }
  };

  const getPerm = (role, module, field) => {
    const p = permRoles.find(r=>r.role===role&&r.module===module);
    return p?.[field] || false;
  };

  if (!perms.is_super_admin && user && user.role !== 'super_admin') {
    return (
      <div style={{textAlign:'center',padding:80}}>
        <div style={{fontSize:60,marginBottom:16}}>🔒</div>
        <h2 style={{color:'#dc2626'}}>Accès Restreint</h2>
        <p style={{color:'#6b7280'}}>Cette page est réservée au Super Administrateur Sophopsy</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{background:'linear-gradient(135deg,#1e1b4b,#312e81)',borderRadius:14,padding:'20px 24px',marginBottom:20,display:'flex',gap:16,alignItems:'center'}}>
        <span style={{fontSize:32}}>⚙</span>
        <div>
          <div style={{fontWeight:800,color:'#fff',fontSize:18}}>Paramètres Système NAIdo</div>
          <div style={{color:'#a5b4fc',fontSize:13}}>Configuration réservée à Sophopsy — Super Administrateur</div>
        </div>
      </div>

      {/* Onglets */}
      <div style={{display:'flex',gap:0,marginBottom:20,borderBottom:'2px solid #e5e7eb',overflowX:'auto'}}>
        {[
          {id:'systeme',label:'⚙ Paramètres système'},
          {id:'permissions',label:'🔐 Permissions par rôle'},
          {id:'logs',label:'📋 Logs activité'},
        ].map(o=>(
          <button key={o.id} onClick={()=>setOnglet(o.id)} style={{
            padding:'10px 18px',border:'none',background:'none',cursor:'pointer',
            fontSize:12,whiteSpace:'nowrap',fontWeight:onglet===o.id?700:400,
            color:onglet===o.id?'#4338ca':'#6b7280',
            borderBottom:onglet===o.id?'3px solid #4338ca':'3px solid transparent',
          }}>{o.label}</button>
        ))}
      </div>

      {/* ══ PARAMÈTRES SYSTÈME ══ */}
      {onglet==='systeme' && (
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(350px,1fr))',gap:12}}>
          {params.map(p=>(
            <div key={p.cle} style={{background:'#fff',borderRadius:10,border:'1px solid #e5e7eb',padding:16}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:8}}>
                <div>
                  <div style={{fontWeight:700,fontSize:13,color:'#1e1b4b'}}>{p.cle.replace(/_/g,' ')}</div>
                  <div style={{fontSize:11,color:'#9ca3af',marginTop:2}}>{p.description}</div>
                </div>
                <span style={{background:'#f0f0ff',color:'#4338ca',padding:'2px 6px',borderRadius:20,fontSize:10,fontWeight:700}}>{p.type_valeur}</span>
              </div>
              {editing[p.cle] ? (
                <div style={{display:'flex',gap:8}}>
                  <input defaultValue={p.valeur}
                    id={`param-${p.cle}`}
                    style={{flex:1,border:'2px solid #818cf8',borderRadius:6,padding:'7px',fontSize:13}}/>
                  <button onClick={()=>sauverParam(p.cle, document.getElementById(`param-${p.cle}`).value)}
                    style={{background:'#4338ca',color:'#fff',border:'none',padding:'7px 14px',borderRadius:6,cursor:'pointer',fontWeight:700}}>✓</button>
                  <button onClick={()=>setEditing(prev=>({...prev,[p.cle]:false}))}
                    style={{background:'#f3f4f6',border:'none',padding:'7px 10px',borderRadius:6,cursor:'pointer'}}>✕</button>
                </div>
              ) : (
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <span style={{fontFamily:'monospace',fontSize:14,fontWeight:700,color:'#1e1b4b'}}>
                    {p.valeur==='***'?'•••••':p.valeur}
                  </span>
                  <button onClick={()=>setEditing(prev=>({...prev,[p.cle]:true}))}
                    style={{background:'#f0f0ff',color:'#4338ca',border:'none',padding:'4px 10px',borderRadius:6,cursor:'pointer',fontSize:11,fontWeight:600}}>✏ Modifier</button>
                </div>
              )}
              <div style={{fontSize:10,color:'#d1d5db',marginTop:6}}>Modifiable par : {p.modifiable_par}</div>
            </div>
          ))}
        </div>
      )}

      {/* ══ PERMISSIONS PAR RÔLE ══ */}
      {onglet==='permissions' && (
        <div style={{overflow:'auto'}}>
          <table style={{width:'100%',borderCollapse:'collapse',fontSize:11,minWidth:900}}>
            <thead>
              <tr style={{background:'#1e1b4b'}}>
                <th style={{padding:'10px 12px',textAlign:'left',color:'#fff',fontWeight:700,position:'sticky',left:0,background:'#1e1b4b',zIndex:10}}>Module</th>
                {ROLES.map(r=>(
                  <th key={r} style={{padding:'8px 6px',color:'#a5b4fc',fontWeight:600,textAlign:'center',whiteSpace:'nowrap',fontSize:10}}>
                    {ROLE_LABELS[r]||r}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MODULES.map((mod,mi)=>(
                <tr key={mod} style={{background:mi%2===0?'#fff':'#f8f9ff'}}>
                  <td style={{padding:'8px 12px',fontWeight:700,color:'#1e1b4b',position:'sticky',left:0,background:mi%2===0?'#fff':'#f8f9ff',borderRight:'2px solid #e5e7eb'}}>
                    {mod}
                  </td>
                  {ROLES.map(role=>{
                    const voir = getPerm(role, mod, 'peut_voir');
                    const creer = getPerm(role, mod, 'peut_creer');
                    const fin = getPerm(role, mod, 'voir_finance');
                    return (
                      <td key={role} style={{padding:'6px',textAlign:'center',borderRight:'1px solid #f0f0ff'}}>
                        <div style={{display:'flex',gap:2,justifyContent:'center',flexDirection:'column',alignItems:'center'}}>
                          <button onClick={()=>togglePerm(role,mod,'peut_voir',voir)}
                            title="Voir" style={{
                              background:voir?'#dcfce7':'#fee2e2',color:voir?'#15803d':'#dc2626',
                              border:'none',borderRadius:4,padding:'2px 5px',cursor:'pointer',fontSize:9,fontWeight:700,width:36
                            }}>{voir?'👁 Oui':'✗ Non'}</button>
                          {voir && <button onClick={()=>togglePerm(role,mod,'peut_creer',creer)}
                            title="Créer" style={{
                              background:creer?'#dbeafe':'#f3f4f6',color:creer?'#1d4ed8':'#9ca3af',
                              border:'none',borderRadius:4,padding:'2px 5px',cursor:'pointer',fontSize:9,width:36
                            }}>{creer?'✏+':'✏-'}</button>}
                          {voir && <button onClick={()=>togglePerm(role,mod,'voir_finance',fin)}
                            title="Finance" style={{
                              background:fin?'#fef3c7':'#f3f4f6',color:fin?'#92400e':'#9ca3af',
                              border:'none',borderRadius:4,padding:'2px 5px',cursor:'pointer',fontSize:9,width:36
                            }}>{fin?'💰+':'💰-'}</button>}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{marginTop:12,fontSize:11,color:'#9ca3af'}}>
            👁 = Voir le module | ✏± = Créer/Modifier | 💰± = Voir les données financières
          </div>
        </div>
      )}

      {/* ══ LOGS ACTIVITÉ ══ */}
      {onglet==='logs' && (
        <div>
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:700}}>
              <thead>
                <tr style={{background:'#1e1b4b'}}>
                  {['Date/Heure','Utilisateur','Action','Module','Détails'].map(h=>(
                    <th key={h} style={{padding:'10px 12px',textAlign:'left',color:'#a5b4fc',fontWeight:700}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map((l,i)=>(
                  <tr key={l.id} style={{borderBottom:'1px solid #f0f0ff',background:i%2===0?'#fff':'#f8f9ff'}}>
                    <td style={{padding:'8px 12px',fontSize:11,color:'#6b7280',whiteSpace:'nowrap'}}>{new Date(l.created_at).toLocaleString('fr-FR')}</td>
                    <td style={{padding:'8px 12px',fontWeight:600}}>{l.login} <span style={{fontSize:10,color:'#9ca3af'}}>{l.nom}</span></td>
                    <td style={{padding:'8px 12px'}}><span style={{background:'#e0e7ff',color:'#4338ca',padding:'1px 6px',borderRadius:20,fontSize:10,fontWeight:700}}>{l.action}</span></td>
                    <td style={{padding:'8px 12px',fontSize:11}}>{l.module||'—'}</td>
                    <td style={{padding:'8px 12px',fontSize:10,color:'#6b7280',maxWidth:200}}>{l.details?JSON.stringify(l.details).slice(0,100):'—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {logs.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>📋</div><p>Aucun log d'activité</p></div>}
          </div>
        </div>
      )}
    </div>
  );
}


export function DashboardDirection() {
  const [d, setD] = useState(null);
  const [erreur, setErreur] = useState(false);
  useEffect(() => { axios.get(`${API}/direction/tableau-de-bord`).then(r => setD(r.data)).catch(() => setErreur(true)); }, []);
  const [exceptions, setExceptions] = useState([]);
  const chargerExceptions = () => axios.get(`${API}/dbm/exceptions-fifo?statut=en_attente`).then(r => setExceptions(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  useEffect(() => { chargerExceptions(); }, []);
  const decider = async (id, accord) => {
    try {
      if (accord) await axios.post(`${API}/dbm/exceptions-fifo/${id}/approuver`);
      else { const motif = (await saisir('Motif du refus :')); if (!motif) return; await axios.post(`${API}/dbm/exceptions-fifo/${id}/refuser`, { motif }); }
      chargerExceptions();
    } catch (e) { window.alert(e.response?.data?.error || 'Erreur'); }
  };
  if (erreur) return <div style={{ color:'#b91c1c', fontSize:13, marginBottom:16 }}>Tableau de bord de la direction indisponible.</div>;
  if (!d) return <div style={{ color:'#6b7280', fontSize:13, marginBottom:16 }}>Chargement du tableau de bord…</div>;
  const ICONES_KPI = { 'Bons à valider':'📝', "Demandes d'achat en attente":'🛒', 'Non-conformités ouvertes':'⚠️', 'Pannes non réglées':'🔧', 'OF en cours':'🏭', 'OF en retard':'⏱️', 'Taux de rebut du mois':'♻️', 'Articles sous le stock mini':'📦' };
  const carte = (titre, valeur, couleur, sous) => (
    <AnimatedCard className="naido-kpi" style={{ background:'#fff', '--kpi-bg':'#fff', borderRadius:20, border:'1px solid #e1e7ee', boxShadow:'0 2px 8px #223a5310', padding:'16px 18px 16px 22px', minWidth:0, position:'relative', overflow:'hidden' }}>
      <div style={{ position:'absolute', left:0, top:0, bottom:0, width:4, background:couleur }} />
      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
        <span style={{ width:34, height:34, borderRadius:12, background:couleur+'1a', display:'grid', placeItems:'center', fontSize:17, flexShrink:0 }}>{ICONES_KPI[titre] || '•'}</span>
        <div style={{ fontSize:11, color:'#586a7e', fontWeight:700, textTransform:'uppercase', letterSpacing:'.04em' }}>{titre}</div>
      </div>
      <div style={{ fontSize:28, fontWeight:800, color:couleur, marginTop:10, letterSpacing:'-.03em', fontVariantNumeric:'tabular-nums' }}>{valeur}</div>
      {sous && <div style={{ fontSize:11, color:'#586a7e', marginTop:4 }}>{sous}</div>}
    </AnimatedCard>
  );
  const fcfa = n => `${Number(n || 0).toLocaleString('fr-FR')} FCFA`;
  return (
    <div style={{ marginBottom: 22 }}>
      <div className="naido-hero" style={{ borderRadius:20, padding:'22px 26px', marginBottom:18, color:'#fff', background:'linear-gradient(135deg,#245b96 0%,#397eb8 100%)', boxShadow:'0 12px 30px #245b9640', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:16 }}>
        <div>
          <div style={{ fontSize:11, opacity:.8, letterSpacing:'.08em', textTransform:'uppercase', fontWeight:700 }}>Ateliers en cours</div>
          <div style={{ fontSize:34, fontWeight:800, letterSpacing:'-.03em', marginTop:4 }}>{d.ce_qui_marche.of_en_cours} OF en cours</div>
          <div style={{ fontSize:13, opacity:.88, marginTop:4 }}>{d.ce_qui_marche.of_en_retard} en retard · {d.a_traiter.bons_a_valider} bon(s) à valider</div>
        </div>
        <div style={{ fontSize:13, opacity:.9, textAlign:'right' }}>Taux de rebut du mois<div style={{ fontSize:24, fontWeight:800 }}>{d.ce_qui_marche.taux_rebut_mois_pct} %</div></div>
      </div>
      <div style={{ fontSize:12, fontWeight:800, color:'#1d4ed8', letterSpacing:1, textTransform:'uppercase', marginBottom:8 }}>🔔 À traiter aujourd'hui</div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))', gap:12, marginBottom:12 }}>
        {carte('Bons à valider', d.a_traiter.bons_a_valider, d.a_traiter.bons_a_valider ? '#dc2626' : '#15803d', fcfa(d.a_traiter.montant_bons_a_valider))}
        {carte("Demandes d'achat en attente", d.a_traiter.demandes_en_attente, '#d97706')}
        {carte('Non-conformités ouvertes', d.a_traiter.non_conformites_ouvertes, '#d97706')}
        {carte('Pannes non réglées', d.a_traiter.pannes_non_reglees, d.a_traiter.pannes_non_reglees ? '#dc2626' : '#15803d')}
      </div>
      {exceptions.length > 0 && (
        <div style={{ background:'#fff', borderRadius:12, border:'1px solid #fde68a', padding:12, marginBottom:14 }}>
          <div style={{ fontSize:12, fontWeight:700, marginBottom:6 }}>Exceptions FIFO à approuver</div>
          {exceptions.map(x => (
            <div key={x.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', fontSize:12, padding:'6px 0', borderBottom:'1px solid #f3f4f6', gap:8 }}>
              <span>{x.article_code || ''} · sortir {x.lot_demande} ({Number(x.qte).toLocaleString('fr-FR')} kg) au lieu de {x.lot_plus_ancien} · « {x.motif} »</span>
              <span style={{ display:'flex', gap:6 }}>
                <button onClick={() => decider(x.id, true)} style={{ background:'#dcfce7', color:'#15803d', border:'none', borderRadius:6, padding:'4px 10px', cursor:'pointer' }}>Approuver</button>
                <button onClick={() => decider(x.id, false)} style={{ background:'#fee2e2', color:'#dc2626', border:'none', borderRadius:6, padding:'4px 10px', cursor:'pointer' }}>Refuser</button>
              </span>
            </div>
          ))}
        </div>
      )}
      {d.a_traiter.bons_liste.length > 0 && (
        <div style={{ background:'#fff', borderRadius:12, border:'1px solid #e5e7eb', padding:12, marginBottom:14 }}>
          <div style={{ fontSize:12, fontWeight:700, marginBottom:6 }}>Bons en attente de votre validation</div>
          {d.a_traiter.bons_liste.map(b => (
            <div key={b.id} style={{ display:'flex', justifyContent:'space-between', fontSize:12, padding:'5px 0', borderBottom:'1px solid #f3f4f6' }}>
              <span>{b.fournisseur || '—'} · {b.numero_of ? `OF ${b.numero_of}` : (b.libelle_frais || '—')}</span>
              <b>{fcfa(b.montant_ttc)}</b>
            </div>
          ))}
        </div>
      )}
      <div style={{ fontSize:12, fontWeight:800, color:'#15803d', letterSpacing:1, textTransform:'uppercase', marginBottom:8 }}>✅ Ce qui marche</div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))', gap:12, marginBottom:16 }}>
        {carte('OF en cours', d.ce_qui_marche.of_en_cours, '#1d4ed8')}
        {carte('OF en retard', d.ce_qui_marche.of_en_retard, d.ce_qui_marche.of_en_retard ? '#dc2626' : '#15803d')}
        {carte('Taux de rebut du mois', `${d.ce_qui_marche.taux_rebut_mois_pct} %`, '#374151')}
        {carte('Articles sous le stock mini', d.ce_qui_marche.articles_sous_stock_mini, d.ce_qui_marche.articles_sous_stock_mini ? '#dc2626' : '#15803d')}
      </div>
      <div style={{ fontSize:12, fontWeight:800, color:'#7c3aed', letterSpacing:1, textTransform:'uppercase', marginBottom:8 }}>💰 Argent (ce mois)</div>
      <div className="naido-kpi" style={{ background:'#fff', '--kpi-bg':'#fff', borderRadius:20, border:'1px solid #e1e7ee', boxShadow:'0 2px 8px #223a5310', padding:18, marginBottom:20 }}>
        <div style={{ fontSize:28, fontWeight:800, letterSpacing:'-.03em', fontVariantNumeric:'tabular-nums' }}>{fcfa(d.argent.total_depenses_mois)}</div>
        <div style={{ fontSize:11, color:'#586a7e', marginTop:2, marginBottom:14 }}>Dépenses validées par la direction, par libellé de frais ou par OF</div>
        {(() => {
          const postes = d.argent.depenses_mois_par_poste || [];
          const max = Math.max(1, ...postes.map(p => Number(p.montant) || 0));
          return postes.map(p => (
            <div key={p.poste} style={{ marginBottom:10 }}>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, marginBottom:4 }}>
                <span style={{ fontWeight:600 }}>{p.poste}</span><span style={{ color:'#586a7e' }}>{fcfa(p.montant)} · {p.n}</span>
              </div>
              <BarreAnimee pourcent={((Number(p.montant) || 0) / max) * 100} couleur="#7c3aed" />
            </div>
          ));
        })()}
      </div>
    </div>
  );
}

// Tableau de bord direction, nouveau gabarit : carte d'accueil avec anneau, KPI, attention, argent.
// Mêmes données et mêmes actions que DashboardDirection (exceptions FIFO, bons à valider).
export function DashboardDirectionV2() {
  const [d, setD] = useState(null);
  const [erreur, setErreur] = useState(false);
  const [pret, setPret] = useState(false);
  const [exceptions, setExceptions] = useState([]);
  // Chargement avec nouvelles tentatives : à la première connexion, la requête peut partir avant que la session soit prête.
  useEffect(() => {
    let annule = false;
    let tentatives = 0;
    const charger = () => {
      axios.get(`${API}/direction/tableau-de-bord`)
        .then(r => { if (!annule) { setD(r.data); setErreur(false); } })
        .catch(() => {
          if (annule) return;
          tentatives += 1;
          if (tentatives < 3) setTimeout(() => { if (!annule) charger(); }, 800 * tentatives);
          else setErreur(true);
        });
    };
    charger();
    return () => { annule = true; };
  }, []);
  useEffect(() => { if (!d) return undefined; const t = setTimeout(() => setPret(true), 80); return () => clearTimeout(t); }, [d]);
  const chargerExceptions = () => axios.get(`${API}/dbm/exceptions-fifo?statut=en_attente`).then(r => setExceptions(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  useEffect(() => { chargerExceptions(); }, []);
  const decider = async (id, accord) => {
    try {
      if (accord) await axios.post(`${API}/dbm/exceptions-fifo/${id}/approuver`);
      else { const motif = (await saisir('Motif du refus :')); if (!motif) return; await axios.post(`${API}/dbm/exceptions-fifo/${id}/refuser`, { motif }); }
      chargerExceptions();
    } catch (e) { window.alert(e.response?.data?.error || 'Erreur'); }
  };
  if (interfaceV2Active()) return <DashboardV2 d={d} erreur={erreur} exceptions={exceptions} decider={decider} />;
  if (erreur) return <div style={{ color:'#b91c1c', fontSize:13, marginBottom:16 }}>Tableau de bord de la direction indisponible.</div>;
  if (!d) return <div style={{ color:'#6b7280', fontSize:13, marginBottom:16 }}>Chargement du tableau de bord…</div>;

  const fcfa = n => `${Number(n || 0).toLocaleString('fr-FR')} FCFA`;
  const of = Number(d.ce_qui_marche.of_en_cours) || 0;
  const retard = Number(d.ce_qui_marche.of_en_retard) || 0;
  const aLHeure = of > 0 ? Math.round(((of - retard) / of) * 100) : null;
  const C = 2 * Math.PI * 44;
  const postes = d.argent.depenses_mois_par_poste || [];
  const maxPoste = Math.max(1, ...postes.map(p => Number(p.montant) || 0));

  const kpi = [
    { icone:'🏭', titre:'OF en cours', valeur: of, couleur:'#245b96', fond:'#e0ecf7' },
    { icone:'⏱️', titre:'OF en retard', valeur: retard, couleur: retard ? '#dc2626' : '#15803d', fond: retard ? '#fee2e2' : '#dcfce7' },
    { icone:'♻️', titre:'Taux de rebut du mois', valeur: `${d.ce_qui_marche.taux_rebut_mois_pct} %`, couleur:'#374151', fond:'#f1f5f9' },
    { icone:'📦', titre:'Articles sous le stock mini', valeur: Number(d.ce_qui_marche.articles_sous_stock_mini) || 0, couleur: d.ce_qui_marche.articles_sous_stock_mini ? '#dc2626' : '#15803d', fond: d.ce_qui_marche.articles_sous_stock_mini ? '#fee2e2' : '#dcfce7' },
  ];
  const attention = [
    { icone:'📝', titre:'Bons à valider', n: d.a_traiter.bons_a_valider, sous: fcfa(d.a_traiter.montant_bons_a_valider), couleur:'#dc2626', fond:'#fee2e2' },
    { icone:'🛒', titre:"Demandes d'achat en attente", n: d.a_traiter.demandes_en_attente, couleur:'#d97706', fond:'#fef3c7' },
    { icone:'⚠️', titre:'Non-conformités ouvertes', n: d.a_traiter.non_conformites_ouvertes, couleur:'#d97706', fond:'#fef3c7' },
    { icone:'🔧', titre:'Pannes non réglées', n: d.a_traiter.pannes_non_reglees, couleur: d.a_traiter.pannes_non_reglees ? '#dc2626' : '#15803d', fond: d.a_traiter.pannes_non_reglees ? '#fee2e2' : '#dcfce7' },
  ];

  return (
    <div style={{ marginBottom: 22 }}>
      <div className="naido-dir-grid">
        <div>
          {/* Carte d'accueil */}
          <div className="naido-hero" style={{ marginBottom: 16 }}>
            <div>
              <div style={{ fontSize:11, opacity:.8, letterSpacing:'.08em', textTransform:'uppercase', fontWeight:700 }}>Ateliers en cours</div>
              <div style={{ fontSize:38, fontWeight:800, letterSpacing:'-.03em', marginTop:4, fontVariantNumeric:'tabular-nums' }}><AnimatedCounter valeur={of} /> OF</div>
              <div style={{ fontSize:13, opacity:.9, marginTop:6 }}>
                {retard} en retard · {d.a_traiter.bons_a_valider} bon(s) à valider · rebut du mois {d.ce_qui_marche.taux_rebut_mois_pct} %
              </div>
            </div>
            <div style={{ position:'relative', width:108, height:108, flexShrink:0 }}>
              <svg width="108" height="108" viewBox="0 0 108 108" aria-hidden="true">
                <circle cx="54" cy="54" r="44" fill="none" stroke="#ffffff33" strokeWidth="10" />
                <circle cx="54" cy="54" r="44" fill="none" stroke="#ffffff" strokeWidth="10" strokeLinecap="round"
                  strokeDasharray={C}
                  strokeDashoffset={pret && aLHeure !== null ? C * (1 - aLHeure / 100) : C}
                  transform="rotate(-90 54 54)"
                  style={{ transition:'stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1)' }} />
              </svg>
              <div style={{ position:'absolute', inset:0, display:'grid', placeItems:'center', textAlign:'center' }}>
                <div>
                  <div style={{ fontSize:20, fontWeight:800 }}>{aLHeure === null ? '—' : `${aLHeure} %`}</div>
                  <div style={{ fontSize:10, opacity:.85 }}>à l'heure</div>
                </div>
              </div>
            </div>
          </div>

          {/* KPI */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))', gap:12, marginBottom:16 }}>
            {kpi.map(k => (
              <AnimatedCard key={k.titre} className="naido-kpi" style={{ background:'#fff', '--kpi-bg':'#fff', borderRadius:20, border:'1px solid #e1e7ee', boxShadow:'0 2px 10px #223a5312', padding:16, position:'relative', overflow:'hidden' }}>
                <span className="naido-pastille" style={{ background:k.fond }}>{k.icone}</span>
                <div style={{ fontSize:11, color:'#586a7e', fontWeight:700, textTransform:'uppercase', letterSpacing:'.04em', marginTop:10 }}>{k.titre}</div>
                <div style={{ fontSize:28, fontWeight:800, color:k.couleur, marginTop:4, letterSpacing:'-.03em', fontVariantNumeric:'tabular-nums' }}>
                  {typeof k.valeur === 'number' ? <AnimatedCounter valeur={k.valeur} /> : k.valeur}
                </div>
              </AnimatedCard>
            ))}
          </div>

          {exceptions.length > 0 && (
            <div style={{ background:'#fff', borderRadius:20, border:'1px solid #fde68a', padding:14, marginBottom:14 }}>
              <div className="naido-carte-titre">Exceptions FIFO à approuver</div>
              {exceptions.map(x => (
                <div key={x.id} className="naido-ligne" style={{ justifyContent:'space-between', fontSize:12 }}>
                  <span>{x.article_code || ''} · sortir {x.lot_demande} ({Number(x.qte).toLocaleString('fr-FR')} kg) au lieu de {x.lot_plus_ancien} · « {x.motif} »</span>
                  <span style={{ display:'flex', gap:6 }}>
                    <button onClick={() => decider(x.id, true)} style={{ background:'#dcfce7', color:'#15803d', border:'none', borderRadius:8, padding:'5px 12px', cursor:'pointer', fontWeight:600 }}>Approuver</button>
                    <button onClick={() => decider(x.id, false)} style={{ background:'#fee2e2', color:'#dc2626', border:'none', borderRadius:8, padding:'5px 12px', cursor:'pointer', fontWeight:600 }}>Refuser</button>
                  </span>
                </div>
              ))}
            </div>
          )}

          {d.a_traiter.bons_liste.length > 0 && (
            <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee', padding:14, marginBottom:14 }}>
              <div className="naido-carte-titre">Bons en attente de votre validation</div>
              {d.a_traiter.bons_liste.map(b => (
                <div key={b.id} className="naido-ligne" style={{ justifyContent:'space-between', fontSize:12 }}>
                  <span>{b.fournisseur || '—'} · {b.numero_of ? `OF ${b.numero_of}` : (b.libelle_frais || '—')}</span>
                  <b>{fcfa(b.montant_ttc)}</b>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          {/* Ce qui demande votre attention */}
          <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee', boxShadow:'0 2px 10px #223a5312', padding:14, marginBottom:16 }}>
            <div className="naido-carte-titre">🔔 Ce qui demande votre attention</div>
            {attention.map(a => (
              <div key={a.titre} className="naido-ligne">
                <span className="naido-pastille" style={{ background:a.fond }}>{a.icone}</span>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:13, fontWeight:600 }}>{a.titre}</div>
                  {a.sous && <div style={{ fontSize:11, color:'#586a7e' }}>{a.sous}</div>}
                </div>
                <span style={{ fontSize:18, fontWeight:800, color:a.couleur, fontVariantNumeric:'tabular-nums' }}>{a.n}</span>
                <span style={{ color:'#94a3b8', fontSize:18 }}>›</span>
              </div>
            ))}
          </div>

          {/* Argent du mois */}
          <div style={{ background:'#fff', borderRadius:20, border:'1px solid #e1e7ee', boxShadow:'0 2px 10px #223a5312', padding:18 }}>
            <div className="naido-carte-titre">💰 Argent (ce mois)</div>
            <div style={{ fontSize:28, fontWeight:800, letterSpacing:'-.03em', fontVariantNumeric:'tabular-nums' }}>{fcfa(d.argent.total_depenses_mois)}</div>
            <div style={{ fontSize:11, color:'#586a7e', marginTop:2, marginBottom:14 }}>Dépenses validées par la direction, par libellé de frais ou par OF</div>
            {postes.length === 0 && <div style={{ fontSize:12, color:'#94a3b8' }}>Aucune dépense validée ce mois.</div>}
            {postes.map(p => (
              <div key={p.poste} style={{ marginBottom:10 }}>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, marginBottom:4 }}>
                  <span style={{ fontWeight:600 }}>{p.poste}</span><span style={{ color:'#586a7e' }}>{fcfa(p.montant)} · {p.n}</span>
                </div>
                <BarreAnimee pourcent={((Number(p.montant) || 0) / maxPoste) * 100} couleur="#7c3aed" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TableauPoste() {
  const [t, setT] = useState(null);
  const [erreur, setErreur] = useState(false);
  useEffect(() => { axios.get(`${API}/poste/mon-tableau`).then(r => setT(r.data)).catch(() => setErreur(true)); }, []);
  if (erreur || !t || !t.blocs || t.blocs.length === 0) return null;
  return (
    <div style={{ marginBottom: 22 }}>
      {t.blocs.map(b => (
        <div key={b.titre} style={{ marginBottom: 14 }}>
          <div style={{ fontSize:12, fontWeight:800, color:'#1d4ed8', letterSpacing:1, textTransform:'uppercase', marginBottom:8 }}>{b.titre}</div>
          <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
            {b.indicateurs.map(i => (
              <div key={i.label} style={{ background:'#fff', borderRadius:12, border:'1px solid #e5e7eb', padding:12, minWidth:170, flex:'1 1 170px' }}>
                <div style={{ fontSize:11, color:'#6b7280', fontWeight:700 }}>{i.label}</div>
                <div style={{ fontSize:24, fontWeight:800, color:i.couleur, marginTop:4 }}>{i.valeur}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// Suggestions : chaque utilisateur envoie la sienne ; les administrateurs (super_admin, directeur, chef_atelier) les lisent
function ModalSuggestions({ mode, onClose }) {
  const [texte, setTexte] = useState('');
  const [liste, setListe] = useState([]);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (mode === 'liste') {
      axios.get(`${API}/suggestions`)
        .then(r => setListe(Array.isArray(r.data) ? r.data : []))
        .catch(e => toast.error(e.response?.data?.error || 'Chargement impossible'));
    }
  }, [mode]);

  const envoyer = async () => {
    if (!texte.trim()) return toast.error('Écrivez votre suggestion');
    setEnvoi(true);
    try {
      await axios.post(`${API}/suggestions`, { texte: texte.trim(), page: window.location.pathname });
      toast.success('Suggestion envoyée, merci !');
      onClose();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Envoi impossible');
    } finally {
      setEnvoi(false);
    }
  };

  const boutonGris = { padding:'8px 14px', borderRadius:8, border:'1px solid #d1d5db', background:'#fff', color:'#374151', cursor:'pointer' };
  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background:'#fff', borderRadius:14, padding:22, width:'min(560px,100%)', maxHeight:'85vh', overflow:'auto', color:'#111827' }}>
        <div style={{ fontWeight:800, fontSize:16, marginBottom:12, color:'#111827' }}>{mode === 'liste' ? '💡 Suggestions reçues' : '💡 Faire une suggestion'}</div>
        {mode === 'liste' ? (
          liste.length === 0
            ? <p style={{ color:'#6b7280' }}>Aucune suggestion pour le moment.</p>
            : liste.map(s => (
              <div key={s.id} style={{ borderBottom:'1px solid #e5e7eb', padding:'10px 0' }}>
                <div style={{ fontSize:12, color:'#6b7280' }}>{new Date(s.created_at).toLocaleString('fr-FR')} · {s.prenom || ''} {s.nom || ''} ({s.role})</div>
                <div style={{ fontSize:14, color:'#111827', whiteSpace:'pre-wrap', marginTop:4 }}>{s.texte}</div>
              </div>
            ))
        ) : (
          <>
            <textarea value={texte} onChange={e => setTexte(e.target.value)} rows={6}
              placeholder="Décrivez votre suggestion : ce qui vous gêne, ce qui serait utile..."
              style={{ width:'100%', boxSizing:'border-box', padding:10, borderRadius:8, border:'1px solid #d1d5db', fontSize:14, color:'#111827' }} />
            <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginTop:12 }}>
              <button onClick={onClose} style={boutonGris}>Annuler</button>
              <button onClick={envoyer} disabled={envoi} style={{ padding:'8px 14px', borderRadius:8, border:'none', background:'#1d4ed8', color:'#fff', fontWeight:700, cursor:'pointer' }}>{envoi ? 'Envoi…' : 'Envoyer'}</button>
            </div>
          </>
        )}
        {mode === 'liste' && (
          <div style={{ textAlign:'right', marginTop:12 }}><button onClick={onClose} style={boutonGris}>Fermer</button></div>
        )}
      </div>
    </div>
  );
}

function ModalMesSuggestions({ onClose }) {
  const [texte, setTexte] = useState('');
  const [mes, setMes] = useState([]);
  const [envoi, setEnvoi] = useState(false);

  const charger = () => {
    axios.get(`${API}/suggestions/mes`)
      .then(r => setMes(Array.isArray(r.data) ? r.data : []))
      .catch(e => toast.error(e.response?.data?.error || 'Chargement impossible'));
  };

  useEffect(() => {
    charger();
    // Ouvrir la fenetre = reponses vues : la pastille du menu disparait
    axios.put(`${API}/suggestions/mes/vues`)
      .then(() => window.dispatchEvent(new Event('naido:alertes')))
      .catch(() => {});
  }, []);

  const envoyer = async () => {
    if (!texte.trim()) return toast.error('Écrivez votre suggestion');
    setEnvoi(true);
    try {
      await axios.post(`${API}/suggestions`, { texte: texte.trim(), page: window.location.pathname });
      toast.success('Suggestion envoyée, merci !');
      setTexte('');
      charger();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Envoi impossible');
    } finally {
      setEnvoi(false);
    }
  };

  const boutonGris = { padding:'8px 14px', borderRadius:8, border:'1px solid #d1d5db', background:'#fff', color:'#374151', cursor:'pointer' };
  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background:'#fff', borderRadius:14, padding:22, width:'min(560px,100%)', maxHeight:'85vh', overflow:'auto', color:'#111827' }}>
        <div style={{ fontWeight:800, fontSize:16, marginBottom:12, color:'#111827' }}>💡 Suggestions</div>
        <div style={{ fontSize:13, fontWeight:700, marginBottom:6 }}>Nouvelle suggestion</div>
        <textarea value={texte} onChange={e => setTexte(e.target.value)} rows={4}
          placeholder="Décrivez votre suggestion : ce qui vous gêne, ce qui serait utile..."
          style={{ width:'100%', boxSizing:'border-box', padding:10, borderRadius:8, border:'1px solid #d1d5db', fontSize:14, color:'#111827' }} />
        <div style={{ display:'flex', justifyContent:'flex-end', marginTop:8 }}>
          <button onClick={envoyer} disabled={envoi} style={{ padding:'8px 14px', borderRadius:8, border:'none', background:'#1d4ed8', color:'#fff', fontWeight:700, cursor:'pointer' }}>{envoi ? 'Envoi…' : 'Envoyer'}</button>
        </div>

        <div style={{ fontSize:13, fontWeight:700, margin:'18px 0 6px' }}>Mes suggestions</div>
        {mes.length === 0 && <p style={{ color:'#6b7280', fontSize:13, margin:0 }}>Vous n'avez pas encore envoyé de suggestion.</p>}
        {mes.map(s => {
          const etat = s.statut === 'acceptee'
            ? { txt: 'Validée' + (s.traite_par_nom ? ' par ' + s.traite_par_nom : ''), couleur: '#15803d', icone: '✔' }
            : s.statut === 'refusee'
              ? { txt: 'Refusée' + (s.traite_par_nom ? ' par ' + s.traite_par_nom : ''), couleur: '#b91c1c', icone: '✖' }
              : { txt: 'En attente de réponse', couleur: '#6b7280', icone: '⏳' };
          return (
            <div key={s.id} style={{ borderTop:'1px solid #f3f4f6', padding:'10px 0' }}>
              <div style={{ fontSize:12, color:'#6b7280' }}>{new Date(s.created_at).toLocaleString('fr-FR')}</div>
              <div style={{ fontSize:14, color:'#111827', whiteSpace:'pre-wrap', marginTop:4 }}>{s.texte}</div>
              <div style={{ fontSize:12, fontWeight:700, color:etat.couleur, marginTop:6 }}>{etat.icone} {etat.txt}</div>
            </div>
          );
        })}

        <div style={{ textAlign:'right', marginTop:12 }}><button onClick={onClose} style={boutonGris}>Fermer</button></div>
      </div>
    </div>
  );
}

export default function ChefAtelier() {
  const { theme, changerTheme, effets } = useMotion();
  const { user, logout, changerPoste } = useAuth();
  const [ecransMoi, setEcransMoi] = useState(null);
  useEffect(() => { axios.get(`${API}/droits/mon-menu`).then(r => setEcransMoi(r.data)).catch(() => setEcransMoi(null)); }, [user?.role]);

  // ── Personnalisation du menu (par personne, enregistrée sur le serveur) ──
  const [dispo, setDispo] = useState({ ordre: [], groupes: [] });
  const [editionMenu, setEditionMenu] = useState(false);
  const [groupesFermes, setGroupesFermes] = useState({});
  const [glisse, setGlisse] = useState(null);   // écran en cours de glisser-déposer
  const [survol, setSurvol] = useState(null);   // zone survolée (écran, groupe ou haut du menu)
  useEffect(() => { axios.get(`${API}/preferences/menu`).then(r => setDispo(r.data || { ordre: [], groupes: [] })).catch(() => {}); }, []);
  const sauverDispo = async (nouveau) => {
    setDispo(nouveau);
    try { await axios.put(`${API}/preferences/menu`, nouveau); }
    catch { toast.error('Enregistrement du menu impossible'); }
  };
  // Menu de la personne : écrans visibles, dans l'ordre et les groupes qu'elle a choisis
  const etatMenu = () => {
    const base = menuPourMoi(ecransMoi ? MENU : getMenuFiltre(user?.role), ecransMoi);
    const visibles = base.filter(i => !i.separator);
    const ids = visibles.map(i => i.id);
    const ordre = [...dispo.ordre.filter(id => ids.includes(id)), ...ids.filter(id => !dispo.ordre.includes(id))];
    const dansGroupe = new Set(dispo.groupes.flatMap(g => g.ids));
    const parId = (id) => visibles.find(i => i.id === id);
    return {
      base, visibles, ordre,
      perso: dispo.ordre.length > 0 || dispo.groupes.length > 0,
      top: ordre.filter(id => !dansGroupe.has(id)).map(parId).filter(Boolean),
      groupes: dispo.groupes.map(g => ({ nom: g.nom, items: g.ids.filter(id => ids.includes(id)).map(parId).filter(Boolean) })),
    };
  };
  // Glisser-déposer : un écran est déposé sur un autre écran (juste avant lui, dans son groupe),
  // ou sur un groupe, ou sur « Haut du menu » (zone { type:'zone', nom: null })
  const deplacerMenu = (dragged, cible) => {
    if (!dragged) return;
    let ordre = etatMenu().ordre.filter(x => x !== dragged);
    const groupes = dispo.groupes.map(g => ({ ...g, ids: g.ids.filter(x => x !== dragged) }));
    let nomCible = null;
    if (cible.type === 'item') {
      if (cible.id === dragged) return;
      nomCible = dispo.groupes.find(g => g.ids.includes(cible.id))?.nom || null;
      const idx = ordre.indexOf(cible.id);
      ordre.splice(idx < 0 ? ordre.length : idx, 0, dragged);
    } else {
      nomCible = cible.nom;
      ordre.push(dragged);
    }
    if (nomCible) { const g = groupes.find(x => x.nom === nomCible); if (g) g.ids = [...g.ids, dragged]; }
    sauverDispo({ ...dispo, ordre, groupes });
  };
  const nouveauGroupeMenu = async () => {
    const nom = await saisir('Nom du nouveau groupe (40 caractères max) :', '');
    const n = (nom || '').trim().slice(0, 40);
    if (!n) return;
    if (dispo.groupes.some(g => g.nom === n)) return toast.error('Ce groupe existe déjà');
    sauverDispo({ ...dispo, groupes: [...dispo.groupes, { nom: n, ids: [] }], ordre: etatMenu().ordre });
  };
  const supprimerGroupeMenu = (nom) => sauverDispo({ ...dispo, groupes: dispo.groupes.filter(g => g.nom !== nom), ordre: etatMenu().ordre });
  const reinitialiserMenu = async () => {
    if (!(await confirmer('Revenir au menu par défaut ?'))) return;
    setEditionMenu(false);
    sauverDispo({ ordre: [], groupes: [] });
  };
  const navigate = useNavigate();
  const [ongletActif, setOngletActif] = useState('dashboard');
  // V2 : un nombre cliqué dans le tableau de bord ouvre le module correspondant
  useEffect(() => {
    const ouvrir = (e) => { if (e.detail) setOngletActif(e.detail); };
    window.addEventListener('naido:ouvrir', ouvrir);
    return () => window.removeEventListener('naido:ouvrir', ouvrir);
  }, []);
  // Interface : « classique » (par défaut) ou « v2 » (nouvelle barre latérale), mémorisée sur ce poste
  // L'interface V2 est la seule interface : plus de bascule vers l'ancienne présentation
  const interfaceV2 = true;
  useEffect(() => { localStorage.setItem('naido_interface', 'v2'); }, []);
  // Mobile (moins de 768 px) : barre latérale fermée par défaut, en panneau par-dessus le contenu
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);
  const [sidebarOuverte, setSidebarOuverte] = useState(() => !(typeof window !== 'undefined' && window.innerWidth < 768));
  useEffect(() => {
    const f = () => setMobile(window.innerWidth < 768);
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  const [nbAlertes, setNbAlertes] = useState(0);
  const [nbSuggestions, setNbSuggestions] = useState(0);
  const [nbReponsesSugg, setNbReponsesSugg] = useState(0);
  const [notifs, setNotifs] = useState({ total: 0, items: [] });
  const [profilSection, setProfilSection] = useState(null);
  const [menuProfil, setMenuProfil] = useState(false);
  const [sugModal, setSugModal] = useState(null);
  const [photoProfil, setPhotoProfil] = useState(null);
  useEffect(() => { axios.get(`${API}/profil/moi`).then(r => setPhotoProfil(r.data.photo || null)).catch(() => {}); }, []);
  // Pastille du menu : notifications calculees par le serveur ; les alertes gardent leur compteur
  const badgeMenu = (ecran) => {
    const parEcran = (notifs.items || []).filter(i => i.ecran === ecran).reduce((s, i) => s + i.nombre, 0);
    return ecran === 'alertes' ? nbAlertes + (notifs.total || 0) + nbSuggestions : parEcran;
  };
  const [perms, setPerms] = useState({ permissions:{}, is_super_admin:false, has_finance:false, role:'' });

  useEffect(() => {
    const chargerAlertes = () => {
      axios.get(`${API}/alertes/count`).then(({data}) => setNbAlertes(data.count)).catch(() => {});
      if (['super_admin','directeur','chef_atelier'].includes(user?.role)) axios.get(`${API}/suggestions/compteur`).then(({data}) => setNbSuggestions(data.count || 0)).catch(() => {});
      axios.get(`${API}/suggestions/mes/compteur`).then(({data}) => setNbReponsesSugg(data.count || 0)).catch(() => {});
      axios.get(`${API}/notifications`).then(({data}) => setNotifs(data || { total: 0, items: [] })).catch(() => {});
    };
    const chargerPerms = async () => {
      try {
        const {data} = await axios.get(`${API}/permissions/moi`);
        setPerms(data);
        // Rediriger si pas accès au module actuel
        if (data.permissions && !data.is_super_admin) {
          const allowed = Object.keys(data.permissions).filter(k=>data.permissions[k]?.voir);
          if (!allowed.includes(ongletActif) && !allowed.includes('*') && ongletActif !== 'journal') {
            setOngletActif(allowed[0] || 'dashboard');
          }
        }
      } catch {}
    };
    chargerAlertes();
    chargerPerms();
    // Une action (bon valide, alerte lue...) recharge tout de suite le menu, sans attendre 30 s
    window.addEventListener('naido:alertes', chargerAlertes);
    const iv = setInterval(chargerAlertes, 30000);
    return () => { clearInterval(iv); window.removeEventListener('naido:alertes', chargerAlertes); };
  }, []);

  const canAccess = (module) => {
    if (perms.is_super_admin) return true;
    if (perms.permissions?.['*']?.voir) return true;
    return perms.permissions?.[module]?.voir || false;
  };
  const hasFinance = () => perms.has_finance || perms.is_super_admin;

  const handleLogout = () => { logout(); navigate('/login'); };



  const MENU_ITEMS = [
    { id:'separator1',  label:'PRODUCTION',               separator:true },
    { id:'dashboard',   label:'Tableau de bord',           icon:'home',        color:'#1d4ed8' },
    { id:'devis',       label:'Devis',                   icon:'clipboard', color:'#0891b2' },
  { id:'bc',          label:'Bons de Commande',        icon:'clipboard', color:'#0369a1' },
  { id:'df',          label:'Demandes de Fabrication', icon:'clipboard', color:'#7c3aed' },
  { id:'of',          label:'Ordres de Fabrication', icon:'clipboard', color:'#0369a1' },
  { id:'production',  label:'Suivi Production',          icon:'activity',    color:'#059669' },
    { id:'planning',    label:'Planning Machines',          icon:'calendar',    color:'#7c3aed' },
    { id:'rapportjour', label:'Rapports Journaliers',       icon:'file-text',   color:'#0891b2' },
    { id:'separator2',  label:'STOCKS & ARTICLES',          separator:true },
    { id:'articles',    label:'Articles (Produits)',        icon:'package',     color:'#b45309' },
    { id:'matieres',    label:'Matières Premières',        icon:'layers',      color:'#92400e' },
    { id:'stock',       label:'Stock',                     icon:'archive',     color:'#15803d' },
    { id:'cession',     label:'Bons de Cession',           icon:'shuffle',     color:'#1d4ed8' },
    { id:'separator3',  label:'VENTE & ACHAT',             separator:true },
    { id:'clients',     label:'Clients',                   icon:'users',       color:'#dc2626' },
    { id:'vente',       label:'Ventes',                    icon:'trending-up', color:'#059669' },
    { id:'fournisseurs',label:'Fournisseurs',              icon:'truck',       color:'#7c3aed' },
    { id:'achats',      label:'Commandes Achat',           icon:'shopping-cart',color:'#0891b2' },
    { id:'separator3b', label:'GMAO & MAINTENANCE',        separator:true },
    { id:'gmao',        label:'GMAO / Maintenance',        icon:'tool',        color:'#059669' },
    { id:'separator4',  label:'QHSE & MAINTENANCE',        separator:true },
    { id:'qhse',        label:'QHSE / NC',                 icon:'qhse',        color:'#b45309' },
    { id:'separator4b', label:'RESSOURCES HUMAINES',       separator:true },
    { id:'rh',          label:'RH — Employés & Paie',      icon:'users',       color:'#0891b2' },
    { id:'separator5',  label:'ADMIN & IA',                separator:true },
    { id:'kpi',         label:'KPI & Rapports',            icon:'bar-chart',   color:'#1d4ed8' },
    { id:'ia',          label:'Assistant IA',              icon:'cpu',         color:'#7c3aed' },
    { id:'utilisateurs',label:'Utilisateurs',              icon:'users',       color:'#6d28d9' },
    { id:'parametres',  label:'Paramètres Système',     separator:false,    icon:'settings',    color:'#1e1b4b' },
    { id:'separator6',  label:'RÉFÉRENTIELS',              separator:true },
    { id:'alertes',     label:'Alertes',                   icon:'bell',        color:'#dc2626' },
  { id:'referentiels',label:'Référentiels',              icon:'database',    color:'#374151' },
  ].filter(item => {
    if (item.separator) return true;
    if (item.id === 'parametres') return !!perms.is_super_admin; // reserve au super administrateur
    if (perms.is_super_admin) return true;
    const moduleMap = {
      dashboard:'dashboard', production:'production', planning:'planning',
      rapportjour:'production', articles:'articles', matieres:'stock',
      stock:'stock', cession:'bons_cession', clients:'vente',
      vente:'vente', fournisseurs:'achat', achats:'achat',
      qhse:'qhse', gmao:'gmao', rh:'rh', kpi:'kpi', ia:'ia',
      utilisateurs:'utilisateurs', parametres:'parametres',
    };
    const mod = moduleMap[item.id];
    if (!mod) return true;
    return !perms.permissions || perms.permissions[mod]?.voir !== false;
  });

function OrdresLivraison() {
  const { user } = useAuth();
  const [ols, setOls] = useState([]);
  const [bcs, setBcs] = useState([]);
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [olDetail, setOlDetail] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [olEdit, setOlEdit] = useState(null);
  const [mode, setMode] = useState(null);
  const [step, setStep] = useState(1);
  const [searchBC, setSearchBC] = useState('');
  const [bcChoisi, setBcChoisi] = useState(null);
  const [loadingBC, setLoadingBC] = useState(false);
  const [lignesOL, setLignesOL] = useState([]);
  const [formInfo, setFormInfo] = useState({date_livraison_prevue:'',adresse_livraison:'',transporteur:'',notes:'',est_derogatoire:false});
  const charger = async () => {
    setLoading(true);
    try {
      const [r1,r2,r3] = await Promise.all([
        axios.get(API+'/ol').catch(()=>({data:[]})),
        axios.get(API+'/bc').catch(()=>({data:[]})),
        axios.get(API+'/stock/inventaire').catch(()=>({data:[]})),
      ]);
      setOls(r1.data||[]); setBcs(r2.data||[]); setStock(r3.data||[]);
    } finally { setLoading(false); }
  };
  React.useEffect(()=>{ charger(); },[]);
  const getStock = (article_id) => { const s=stock.find(s=>s.id===article_id); return parseFloat(s?.stock_total_dispo??0); };
  const ouvrirModal = (m) => { setMode(m);setStep(1);setBcChoisi(null);setLignesOL([]);setFormInfo({date_livraison_prevue:'',adresse_livraison:'',transporteur:'',notes:'',est_derogatoire:false});setSearchBC('');setShowModal(true); };
  const choisirBC = async (bc) => {
    setBcChoisi(bc); setLoadingBC(true);
    try {
      const {data:lignes} = await axios.get(`${API}/bc/${bc.id}/lignes`);
      const lignesInit = lignes.map(l => {
        const qteCmd=parseFloat(l.quantite_pieces||l.quantite_kg||0);
        const stockDispo=getStock(l.article_id);
        const qteLivrer=mode==='stock'?Math.min(qteCmd,stockDispo):qteCmd;
        return {...l,bc_ligne_id:l.id,quantite_commandee:qteCmd,quantite_livrer:qteLivrer,stock_dispo:stockDispo,inclure:qteLivrer>0};
      });
      setLignesOL(lignesInit);
      setFormInfo(f=>({...f,adresse_livraison:bc.adresse_livraison||'',date_livraison_prevue:bc.date_livraison_souhaitee?bc.date_livraison_souhaitee.slice(0,10):''}));
      setStep(2);
    } catch { toast.error('Impossible de charger les lignes du BC'); }
    finally { setLoadingBC(false); }
  };
  const creerOL = async () => {
    const lignesActives=lignesOL.filter(l=>l.inclure&&parseFloat(l.quantite_livrer)>0);
    if(!lignesActives.length){toast.error('Au moins une ligne avec quantité > 0');return;}
    const estDerogatoire=mode==='stock'?lignesActives.some(l=>parseFloat(l.quantite_livrer)>l.stock_dispo):formInfo.est_derogatoire;
    try {
      await axios.post(API+'/ol',{bc_id:bcChoisi.id,client_id:bcChoisi.client_id,date_livraison_prevue:formInfo.date_livraison_prevue||null,adresse_livraison:formInfo.adresse_livraison||null,notes:formInfo.notes||null,transporteur:formInfo.transporteur||null,est_derogatoire:estDerogatoire,lignes:lignesActives.map(l=>({bc_ligne_id:l.bc_ligne_id,article_id:l.article_id,designation:l.designation||l.article_nom||'',quantite_commandee:l.quantite_commandee,quantite_livrer:parseFloat(l.quantite_livrer)}))});
      toast.success('Ordre de Livraison créé !'); setShowModal(false); charger();
    } catch(e){toast.error(e.response?.data?.error||'Erreur création OL');}
  };
  const ouvrirModalEdit = async (ol) => {
    setMode('bc'); setStep(2); setShowModal(true); setSearchBC('');
    setBcChoisi({id:ol.bc_id,numero_bc:ol.numero_bc,client_nom:ol.client_nom,client_id:ol.client_id,reference_client:ol.reference_client});
    setFormInfo({date_livraison_prevue:ol.date_livraison_prevue?ol.date_livraison_prevue.slice(0,10):'',adresse_livraison:ol.adresse_livraison||'',transporteur:ol.transporteur||'',notes:ol.notes||'',est_derogatoire:ol.est_derogatoire||false});
    try {
      const {data:lignes} = await axios.get(API+'/ol/'+ol.id+'/lignes');
      setLignesOL(lignes.map(l=>({...l,bc_ligne_id:l.bc_ligne_id,quantite_commandee:parseFloat(l.quantite_commandee||0),quantite_livrer:parseFloat(l.quantite_livrer||0),stock_dispo:getStock(l.article_id),inclure:true})));
    } catch { toast.error('Erreur chargement lignes'); }
  };
  const modifierOL = async () => {
    const lignesActives=lignesOL.filter(l=>l.inclure&&parseFloat(l.quantite_livrer)>0);
    if(!lignesActives.length){toast.error('Au moins une ligne requise');return;}
    try {
      await axios.put(API+'/ol/'+olEdit.id,{client_id:bcChoisi.client_id,date_livraison_prevue:formInfo.date_livraison_prevue||null,adresse_livraison:formInfo.adresse_livraison||null,notes:formInfo.notes||null,transporteur:formInfo.transporteur||null,est_derogatoire:formInfo.est_derogatoire,lignes:lignesActives.map(l=>({bc_ligne_id:l.bc_ligne_id,article_id:l.article_id,designation:l.designation||l.article_nom||'',quantite_commandee:l.quantite_commandee,quantite_livrer:parseFloat(l.quantite_livrer)}))});
      toast.success('OL modifié !'); setShowModal(false); setOlEdit(null); charger();
    } catch(e){toast.error(e.response?.data?.error||'Erreur modification OL');}
  };
  const changerStatut = async (id,statut) => { try{await axios.put(API+'/ol/'+id+'/statut',{statut});charger();}catch{toast.error('Erreur');} };
  const clOL=s=>({brouillon:'#6b7280',confirme:'#0369a1',en_livraison:'#d97706',livre:'#15803d',annule:'#dc2626'}[s]||'#6b7280');
  const bgOL=s=>({brouillon:'#f3f4f6',confirme:'#e0f2fe',en_livraison:'#fef3c7',livre:'#dcfce7',annule:'#fee2e2'}[s]||'#f3f4f6');
  const lbOL=s=>({brouillon:'Brouillon',confirme:'Confirmé',en_livraison:'En livraison',livre:'Livré',annule:'Annulé'}[s]||s);
  const clBC=s=>({recu:'#6b7280',confirme:'#0369a1',en_traitement:'#d97706',transforme_df:'#7c3aed',annule:'#dc2626'}[s]||'#6b7280');
  const bgBC=s=>({recu:'#f3f4f6',confirme:'#e0f2fe',en_traitement:'#fef3c7',transforme_df:'#f5f3ff',annule:'#fee2e2'}[s]||'#f3f4f6');
  const lbBC=s=>({recu:'Reçu',confirme:'Confirmé',en_traitement:'En traitement',transforme_df:'→ DF créée',annule:'Annulé'}[s]||s);
  const inp={width:'100%',padding:'8px 10px',borderRadius:7,border:'1px solid #d1d5db',fontSize:13,boxSizing:'border-box'};
  const couleurMode=mode==='stock'?'#15803d':'#0369a1';
  const bgMode=mode==='stock'?'#f0fdf4':'#eff6ff';
  const brMode=mode==='stock'?'#86efac':'#bfdbfe';
  const bcsFiltres=bcs.filter(bc=>bc.statut!=='annule').filter(bc=>!searchBC||(bc.numero_bc||'').toLowerCase().includes(searchBC.toLowerCase())||(bc.client_nom||'').toLowerCase().includes(searchBC.toLowerCase())||(bc.reference_client||'').toLowerCase().includes(searchBC.toLowerCase()));
  const hasDerog=mode==='stock'&&lignesOL.some(l=>l.inclure&&parseFloat(l.quantite_livrer||0)>l.stock_dispo);
  return (
    <div style={{padding:'24px',maxWidth:1100,margin:'0 auto'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20}}>
        <div>
          <h2 style={{fontSize:22,fontWeight:700,color:'#1f2937',margin:0}}>Ordres de Livraison</h2>
          <div style={{fontSize:12,color:'#6b7280',marginTop:2}}>{new Date().toLocaleDateString('fr-FR',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</div>
        </div>
        <div style={{display:'flex',gap:10}}>
          <button onClick={()=>ouvrirModal('stock')} style={{background:'#15803d',color:'#fff',border:'none',borderRadius:8,padding:'10px 16px',cursor:'pointer',fontSize:13,fontWeight:600}}>🏪 OL depuis stock</button>
          <button onClick={()=>ouvrirModal('bc')} style={{background:'#0369a1',color:'#fff',border:'none',borderRadius:8,padding:'10px 16px',cursor:'pointer',fontSize:13,fontWeight:600}}>📦 Transformer BC → OL</button>
        </div>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:20}}>
        {[{l:'Total',v:ols.length,c:'#0369a1',b:'#e0f2fe',i:'📦'},{l:'En cours',v:ols.filter(o=>o.statut==='en_livraison').length,c:'#d97706',b:'#fef3c7',i:'🚚'},{l:'Livrés',v:ols.filter(o=>o.statut==='livre').length,c:'#15803d',b:'#dcfce7',i:'✅'},{l:'Dérogatoires',v:ols.filter(o=>o.est_derogatoire).length,c:'#7c3aed',b:'#f5f3ff',i:'⚠'}].map(s=>(
          <div key={s.l} style={{background:s.b,borderRadius:10,padding:'12px 16px'}}><div style={{fontSize:20}}>{s.i}</div><div style={{fontSize:22,fontWeight:800,color:s.c}}>{s.v}</div><div style={{fontSize:12,color:s.c,fontWeight:600}}>{s.l}</div></div>
        ))}
      </div>
      {loading?<div style={{textAlign:'center',padding:40,color:'#6b7280'}}>Chargement...</div>:(
        <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'hidden'}}>
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead><tr style={{background:'#f9fafb'}}>
              {['N° OL','BC origine','Client','Articles','Livraison','Statut','Dérogatoire','Actions'].map(h=>(
                <th key={h} style={{padding:'10px 12px',textAlign:'left',fontWeight:600,color:'#15803d',borderBottom:'2px solid #e5e7eb',fontSize:12}}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {ols.length===0?(<tr><td colSpan={8} style={{padding:40,textAlign:'center',color:'#6b7280'}}>Aucun ordre de livraison</td></tr>):ols.map((ol,i)=>(
                <tr key={ol.id} style={{borderBottom:'1px solid #f3f4f6',background:i%2===0?'#fff':'#fafafa'}}>
                  <td style={{padding:'9px 12px',fontWeight:700,color:'#15803d',cursor:'pointer',textDecoration:'underline'}} onClick={()=>setOlDetail(ol)}>{ol.numero_ol}</td>
                  <td style={{padding:'9px 12px',fontSize:12,color:'#6b7280'}}>{ol.numero_bc||'—'}</td>
                  <td style={{padding:'9px 12px',fontSize:12}}>{ol.client_nom||'—'}</td>
                  <td style={{padding:'9px 12px',fontSize:12,textAlign:'center'}}><span style={{background:'#f3f4f6',borderRadius:12,padding:'2px 8px',fontWeight:600}}>{ol.nb_articles||0}</span></td>
                  <td style={{padding:'9px 12px',fontSize:12}}>{ol.date_livraison_prevue?new Date(ol.date_livraison_prevue).toLocaleDateString('fr-FR'):'—'}</td>
                  <td style={{padding:'9px 12px'}}><span style={{background:bgOL(ol.statut),color:clOL(ol.statut),padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>{lbOL(ol.statut)}</span></td>
                  <td style={{padding:'9px 12px',textAlign:'center'}}>{ol.est_derogatoire?'⚠ Oui':'—'}</td>
                  <td style={{padding:'9px 12px'}}><div style={{display:'flex',gap:5,alignItems:'center'}}>
                    <button onClick={()=>ouvrirPdfSecurise(`/api/ol/${ol.id}/pdf`)} style={{background:'#e0f2fe',color:'#0891b2',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11}}>🖨</button>
                      <button onClick={()=>{setOlEdit(ol);ouvrirModalEdit(ol);}} style={{background:'#fef3c7',color:'#d97706',border:'none',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:11}}>✏</button>
                    <select value={ol.statut} onChange={e=>changerStatut(ol.id,e.target.value)} style={{padding:'4px 6px',borderRadius:6,border:'1px solid #e5e7eb',fontSize:11}}>
                      <option value="brouillon">Brouillon</option><option value="confirme">Confirmé</option><option value="en_livraison">En livraison</option><option value="livre">Livré</option><option value="annule">Annulé</option>
                    </select>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showModal&&(
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.55)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
          <div style={{background:'#fff',borderRadius:14,width:720,maxWidth:'98vw',maxHeight:'92vh',display:'flex',flexDirection:'column',overflow:'hidden'}}>
            <div style={{padding:'18px 24px',borderBottom:'1px solid #e5e7eb',display:'flex',justifyContent:'space-between',alignItems:'center',flexShrink:0}}>
              <div>
                <div style={{fontWeight:800,fontSize:16,color:couleurMode}}>{mode==='stock'?'🏪 OL depuis stock disponible':'📦 Transformation BC → OL'}</div>
                <div style={{fontSize:12,color:'#6b7280',marginTop:2}}>{mode==='stock'?'Stock vérifié en temps réel — dérogatoire automatique si dépassement':'Livraison partielle ou totale du bon de commande'}</div>
              </div>
              <button onClick={()=>{setShowModal(false);setOlEdit(null);}} style={{background:'none',border:'none',fontSize:20,cursor:'pointer',color:'#9ca3af'}}>✕</button>
            </div>
            <div style={{padding:'20px 24px',overflowY:'auto',flex:1}}>
              {step===1&&(
                <div>
                  <div style={{fontWeight:700,fontSize:14,color:'#374151',marginBottom:12}}>Sélectionner un bon de commande</div>
                  <input value={searchBC} onChange={e=>setSearchBC(e.target.value)} placeholder="🔍 Rechercher par N° BC, client, référence..." style={{...inp,marginBottom:10}} autoFocus/>
                  {loadingBC&&<div style={{textAlign:'center',padding:20,color:'#6b7280',fontSize:13}}>Chargement des lignes...</div>}
                  <div style={{border:'1px solid #e5e7eb',borderRadius:8,overflow:'hidden',maxHeight:360,overflowY:'auto'}}>
                    {bcsFiltres.length===0?(<div style={{padding:32,textAlign:'center',color:'#6b7280',fontSize:13}}>Aucun bon de commande trouvé</div>):bcsFiltres.map(bc=>(
                      <div key={bc.id} onClick={()=>!loadingBC&&choisirBC(bc)} style={{padding:'12px 16px',borderBottom:'1px solid #f3f4f6',cursor:loadingBC?'wait':'pointer',display:'flex',justifyContent:'space-between',alignItems:'center',background:'#fff'}} onMouseEnter={e=>e.currentTarget.style.background=bgMode} onMouseLeave={e=>e.currentTarget.style.background='#fff'}>
                        <div>
                          <div style={{fontWeight:700,color:couleurMode,fontSize:14}}>{bc.numero_bc}</div>
                          <div style={{fontSize:13,color:'#374151',marginTop:2}}>{bc.client_nom}</div>
                          {bc.reference_client&&<div style={{fontSize:11,color:'#6b7280'}}>Réf : {bc.reference_client}</div>}
                        </div>
                        <div style={{textAlign:'right',flexShrink:0,marginLeft:12}}>
                          <div style={{fontSize:11,color:'#6b7280',marginBottom:4}}>{bc.date_livraison_souhaitee?new Date(bc.date_livraison_souhaitee).toLocaleDateString('fr-FR'):'Pas de date'}</div>
                          <span style={{fontSize:10,fontWeight:700,padding:'2px 7px',borderRadius:10,background:bgBC(bc.statut),color:clBC(bc.statut)}}>{lbBC(bc.statut)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {step===2&&bcChoisi&&(
                <div>
                  <div style={{background:bgMode,border:`1px solid ${brMode}`,borderRadius:8,padding:'10px 14px',marginBottom:16,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                    <div>
                      <span style={{fontWeight:800,color:couleurMode,fontSize:14}}>{bcChoisi.numero_bc}</span>
                      <span style={{fontSize:13,color:'#374151',marginLeft:10}}>{bcChoisi.client_nom}</span>
                      {bcChoisi.reference_client&&<span style={{fontSize:12,color:'#6b7280',marginLeft:8}}>· Réf: {bcChoisi.reference_client}</span>}
                    </div>
                    <button onClick={()=>{setStep(1);setBcChoisi(null);setLignesOL([]);}} style={{fontSize:12,color:'#6b7280',background:'#fff',border:'1px solid #e5e7eb',borderRadius:6,padding:'4px 10px',cursor:'pointer'}}>← Changer</button>
                  </div>
                  <div style={{fontWeight:700,fontSize:13,color:'#374151',marginBottom:8,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                    <span>Articles à livrer <span style={{fontSize:11,color:'#6b7280',fontWeight:400,marginLeft:8}}>{mode==='stock'?'— quantités ajustées selon le stock':'— modifiez pour une livraison partielle'}</span></span>
                    <button onClick={()=>setLignesOL(p=>p.map(l=>({...l,inclure:true})))} style={{fontSize:11,color:couleurMode,background:'none',border:'none',cursor:'pointer',textDecoration:'underline'}}>Tout sélectionner</button>
                  </div>
                  <div style={{border:'1px solid #e5e7eb',borderRadius:8,overflow:'hidden',marginBottom:14}}>
                    <table style={{width:'100%',borderCollapse:'collapse'}}>
                      <thead><tr style={{background:'#f9fafb'}}>
                        <th style={{padding:'8px 10px',width:36,borderBottom:'1px solid #e5e7eb'}}></th>
                        <th style={{padding:'8px 10px',fontSize:11,fontWeight:600,color:'#6b7280',textAlign:'left',borderBottom:'1px solid #e5e7eb'}}>Article</th>
                        <th style={{padding:'8px 10px',fontSize:11,fontWeight:600,color:'#6b7280',textAlign:'right',borderBottom:'1px solid #e5e7eb'}}>Qté commandée</th>
                        {mode==='stock'&&<th style={{padding:'8px 10px',fontSize:11,fontWeight:600,color:'#6b7280',textAlign:'right',borderBottom:'1px solid #e5e7eb'}}>Stock dispo</th>}
                        <th style={{padding:'8px 10px',fontSize:11,fontWeight:700,color:couleurMode,textAlign:'right',borderBottom:'1px solid #e5e7eb'}}>Qté à livrer</th>
                      </tr></thead>
                      <tbody>
                        {lignesOL.length===0?(<tr><td colSpan={mode==='stock'?5:4} style={{padding:24,textAlign:'center',color:'#6b7280',fontSize:13}}>Aucune ligne dans ce BC</td></tr>):lignesOL.map((l,i)=>{
                          const stockInsuf=mode==='stock'&&parseFloat(l.quantite_livrer||0)>l.stock_dispo;
                          return(
                            <tr key={i} style={{borderTop:'1px solid #f3f4f6',background:l.inclure?'#fff':'#fafafa',opacity:l.inclure?1:0.5}}>
                              <td style={{padding:'8px 10px',textAlign:'center'}}><input type="checkbox" checked={l.inclure||false} onChange={e=>setLignesOL(p=>{const n=[...p];n[i]={...n[i],inclure:e.target.checked};return n;})} style={{cursor:'pointer',width:15,height:15}}/></td>
                              <td style={{padding:'8px 10px'}}><div style={{fontWeight:600,fontSize:13}}>{l.designation||l.article_nom||'—'}</div>{l.article_code&&<div style={{fontSize:11,color:'#9ca3af'}}>{l.article_code}</div>}</td>
                              <td style={{padding:'8px 10px',textAlign:'right',fontSize:13}}>{parseFloat(l.quantite_commandee||0).toLocaleString('fr-FR')}</td>
                              {mode==='stock'&&(<td style={{padding:'8px 10px',textAlign:'right'}}>
                                <span style={{fontWeight:700,fontSize:13,color:l.stock_dispo>=l.quantite_commandee?'#15803d':l.stock_dispo>0?'#d97706':'#dc2626'}}>{parseFloat(l.stock_dispo||0).toLocaleString('fr-FR')}</span>
                                {l.stock_dispo<l.quantite_commandee&&<div style={{fontSize:10,color:'#d97706'}}>{l.stock_dispo===0?'✗ rupture':'⚠ partiel'}</div>}
                              </td>)}
                              <td style={{padding:'8px 10px',textAlign:'right'}}><input type="number" min="0" step="0.01" value={l.quantite_livrer} disabled={!l.inclure} onChange={e=>setLignesOL(p=>{const n=[...p];n[i]={...n[i],quantite_livrer:e.target.value};return n;})} style={{width:90,padding:'5px 8px',borderRadius:6,textAlign:'right',border:`1px solid ${stockInsuf?'#fbbf24':'#d1d5db'}`,background:stockInsuf?'#fffbeb':'#fff',fontSize:13,fontWeight:700}}/></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {hasDerog&&(<div style={{background:'#fffbeb',border:'1px solid #fde68a',borderRadius:8,padding:'10px 14px',marginBottom:14,fontSize:12,color:'#92400e',display:'flex',gap:8}}><span>⚠</span><div><strong>Livraison dérogatoire</strong> — certaines quantités dépassent le stock. L'OL sera automatiquement marqué dérogatoire.</div></div>)}
                  <div style={{fontWeight:700,fontSize:13,color:'#374151',marginBottom:10}}>Informations de livraison</div>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10}}>
                    <div><label style={{fontSize:11,fontWeight:600,color:'#6b7280',display:'block',marginBottom:3}}>Date de livraison prévue</label><input type="date" value={formInfo.date_livraison_prevue} onChange={e=>setFormInfo(f=>({...f,date_livraison_prevue:e.target.value}))} style={inp}/></div>
                    <div><label style={{fontSize:11,fontWeight:600,color:'#6b7280',display:'block',marginBottom:3}}>Transporteur</label><input value={formInfo.transporteur} onChange={e=>setFormInfo(f=>({...f,transporteur:e.target.value}))} placeholder="ex: BOLLORÉ, client lui-même..." style={inp}/></div>
                  </div>
                  <div style={{marginBottom:10}}><label style={{fontSize:11,fontWeight:600,color:'#6b7280',display:'block',marginBottom:3}}>Adresse de livraison</label><input value={formInfo.adresse_livraison} onChange={e=>setFormInfo(f=>({...f,adresse_livraison:e.target.value}))} placeholder="Zone Industrielle, Abidjan..." style={inp}/></div>
                  <div style={{marginBottom:10}}><label style={{fontSize:11,fontWeight:600,color:'#6b7280',display:'block',marginBottom:3}}>Notes / Instructions</label><textarea value={formInfo.notes} onChange={e=>setFormInfo(f=>({...f,notes:e.target.value}))} placeholder="Instructions particulières..." style={{...inp,minHeight:60,resize:'vertical'}}/></div>
                  {mode==='bc'&&(<label style={{display:'flex',alignItems:'center',gap:8,cursor:'pointer',fontSize:13,color:'#374151',marginTop:4}}><input type="checkbox" checked={formInfo.est_derogatoire} onChange={e=>setFormInfo(f=>({...f,est_derogatoire:e.target.checked}))} style={{width:15,height:15,cursor:'pointer'}}/>Marquer comme dérogatoire</label>)}
                </div>
              )}
            </div>
            <div style={{padding:'14px 24px',borderTop:'1px solid #e5e7eb',display:'flex',gap:10,justifyContent:'flex-end',flexShrink:0}}>
              <button onClick={()=>{setShowModal(false);setOlEdit(null);}} style={{padding:'9px 20px',borderRadius:8,border:'1px solid #e5e7eb',background:'#f9fafb',cursor:'pointer',fontSize:13}}>Annuler</button>
              {step===2&&<button onClick={olEdit?modifierOL:creerOL} style={{padding:'9px 24px',borderRadius:8,border:'none',background:couleurMode,color:'#fff',cursor:'pointer',fontSize:13,fontWeight:700}}>{olEdit?'✏ Modifier l\'OL':'✓ Créer l\'OL'}</button>}
            </div>
          </div>
        </div>
      )}
      {olDetail&&(
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center'}} onClick={()=>setOlDetail(null)}>
          <div style={{background:'#fff',borderRadius:14,padding:28,width:500,maxWidth:'95vw'}} onClick={e=>e.stopPropagation()}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
              <div style={{fontWeight:800,fontSize:16,color:'#15803d'}}>{olDetail.numero_ol}</div>
              <div style={{display:'flex',gap:8}}>
                <button onClick={()=>ouvrirPdfSecurise(`/api/ol/${olDetail.id}/pdf`)} style={{background:'#e0f2fe',color:'#0891b2',border:'none',borderRadius:6,padding:'5px 12px',cursor:'pointer',fontSize:12,fontWeight:600}}>🖨 PDF</button>
                <button onClick={()=>setOlDetail(null)} style={{background:'none',border:'none',fontSize:20,cursor:'pointer',color:'#9ca3af'}}>✕</button>
              </div>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,fontSize:13}}>
              {[['BC origine',olDetail.numero_bc||'—'],['Client',olDetail.client_nom||'—'],['Statut',lbOL(olDetail.statut)],['Livraison',olDetail.date_livraison_prevue?new Date(olDetail.date_livraison_prevue).toLocaleDateString('fr-FR'):'—'],['Transporteur',olDetail.transporteur||'—'],['N° suivi',olDetail.numero_suivi||'—'],['DF origine',olDetail.numero_df||'—'],['OF origine',olDetail.numero_of||'—'],['Type',olDetail.est_derogatoire?'⚠ Dérogatoire':'Flux normal'],['Articles',(olDetail.nb_articles||0)+' ligne(s)']].map(([l,v])=>(
                <div key={l} style={{background:'#f9fafb',borderRadius:8,padding:'8px 12px'}}><div style={{fontSize:10,color:'#6b7280',fontWeight:600,textTransform:'uppercase'}}>{l}</div><div style={{fontWeight:600,marginTop:2}}>{v}</div></div>
              ))}
            </div>
            <button onClick={()=>setOlDetail(null)} style={{marginTop:16,width:'100%',padding:9,borderRadius:8,border:'1px solid #e5e7eb',background:'#f9fafb',cursor:'pointer',fontSize:13}}>Fermer</button>
          </div>
        </div>
      )}
    </div>
  );
}
  const getSection = (id) => {
    switch(id) {
      case 'devis': return <DevisModule />;
      case 'bc': return <BCModule />;
      case 'df': return <DFModule />;
      case 'ol': return <OrdresLivraisonModule />;
      case 'of': return <OFModule setOngletActif={setOngletActif} />;
      case 'quarantaine': return <ModuleV2 Vue={QuarantaineV2} Classique={QuarantaineAT3} />;
      case 'dashboard': return (() => { if (user?.role === 'achat') return <DashboardAchat />; if (user?.role === 'chef_atelier') return <DashboardAT3 />; if (user?.role === 'magasinier_mp') return <DashboardMagasinMP />; if (['magasinier','magasinier_at3','magasinier_central'].includes(user?.role)) return <DashboardMagasin />; if (['qualite','qhse','responsable_qhse'].includes(user?.role)) return <DashboardQualite />; if (['rh','responsable_rh'].includes(user?.role)) return <DashboardRH />; if (user?.role === 'comptable') return <DashboardComptable />; if (user?.role === 'commercial_at3') return <DashboardCommercial />; return <Dashboard />; })();
      case 'production': return <ModuleV2 Vue={SuiviProductionV2} Classique={SuiviProduction} />;
      case 'planning': return <ModuleV2 Vue={PlanningMachinesV2} Classique={PlanningMachines} />;
      case 'rapportjour': return <ModuleV2 Vue={RapportsJournauxV2} Classique={RapportsJournaliers} />;
      case 'articles': return <ArticlesModule />;
      case 'matieres': return <ModuleV2 Vue={MatieresPremieresV2} Classique={MatieresPremières} />;
      case 'stock': return <StockModule />;
      case 'clients': return <ClientsModule />;
      case 'vente': return <VenteModule />;
      case 'fournisseurs': return <FournisseursModule />;
      case 'achat': return <ModuleV2 Vue={CommandesAchatV2} Classique={AchatsV2} />;
      case 'articles_divers': return <Articles typeFixe="article_divers" />;
      case 'demandes_achat': return <DemandesAchatAtelier />;
      case 'cession': return <BonsCessionModule />;
      case 'qhse': return <QHSEModule />;
      case 'rh': return <RHModule />;
      case 'gmao': return <GMAOModule />;
      case 'kpi': return <KPIModule />;
      case 'parametres': return <ModuleV2 Vue={ParametresV2} Classique={ParametresSysteme} />;
      case 'ia': return interfaceV2Active() ? <AssistantV2 /> : <AssistantNAI />;
      case 'users': return <UtilisateursModule />;
      case 'import': return <ImportSage />;
      case 'alertes': return <AlertesModule onOuvrir={setOngletActif} />;
      case 'journal': return <JournalModule admin={['super_admin','directeur','chef_atelier'].includes(user?.role)} />;
      case 'at3flux': return <Atelier3Flux />;
      case 'dbm': return <ModuleV2 Vue={DbmV2} Classique={DBM_StockAT3} />;
      case 'stock_at3': return <ModuleV2 Vue={StockAT3V2} Classique={ModuleStockAT3} />;
      case 'stock_mp': return <ModuleV2 Vue={StockMPV2} Classique={ModuleStockMP} />;
      case 'ronde': return <ModuleV2 Vue={RondesV2} Classique={RondeChef} />;
      case 'nc': return <ModuleV2 Vue={NonConformitesV2} Classique={NonConformite} />;
      case 'cession_ctrl': return <ModuleV2 Vue={ControleCessionV2} Classique={ControleAvantCession} />;
      case 'referentiels': return <ReferentielsModule />;
      default: return <Dashboard />;
    }
  };

  const menuItem = MENU.find(m => m.id === ongletActif);

  return (
    <PermissionsContext.Provider value={perms}>
    <div className="v2-racine" style={{ display:'flex', fontFamily:'system-ui,sans-serif', background:'#f8fafc' }}>

      {/* ── SIDEBAR ── */}
      {mobile && sidebarOuverte && <div onClick={() => setSidebarOuverte(false)} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.4)', zIndex:999 }} />}
      {interfaceV2 && (() => {
        const e = etatMenu();
        return (
          <SidebarV2
            menuBase={e.base} perso={e.perso} top={e.top} groupes={e.groupes}
            ongletActif={ongletActif}
            onSelect={(id) => { changerVueAnime(() => setOngletActif(id), effets.transitions); if (mobile) setSidebarOuverte(false); }}
            badgeMenu={badgeMenu}
            renderIcon={(item) => <Icon d={iconeItem(item)} size={16}/>}
            user={user} photoUrl={photoProfil}
            onProfil={() => setProfilSection('compte')}
            onSuggestions={() => setSugModal('mes')}
            onLogout={handleLogout}
            nbReponsesSugg={nbReponsesSugg}
            ouverte={sidebarOuverte} onToggle={() => setSidebarOuverte(o => !o)} mobile={mobile}
          />
        );
      })()}
      {!interfaceV2 && <aside style={{
        width: mobile ? (sidebarOuverte ? 260 : 0) : (sidebarOuverte ? 240 : 60), flexShrink:0,
        ...(mobile ? { position:'fixed', top:0, left:0, bottom:0, zIndex:1000 } : {}),
        background:'#111827', color:'#fff',
        display:'flex', flexDirection:'column',
        transition:'width .2s ease', overflow:'hidden'
      }}>
        {/* Logo */}
        <div style={{ padding:'16px 14px', borderBottom:'1px solid #1f2937', display:'flex', alignItems:'center', gap:10, flexShrink:0 }}>
          <div style={{ width:32, height:32, background:'#4ade80', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, color:'#14532d', fontSize:16, flexShrink:0 }}>N</div>
          {sidebarOuverte && (
            <div>
              <div style={{ fontWeight:700, fontSize:14, whiteSpace:'nowrap' }}>NAIdo ERP/MES</div>
              <div style={{ fontSize:10, color:'#6b7280', whiteSpace:'nowrap' }}>NAI</div>
            </div>
          )}
          <button onClick={() => setSidebarOuverte(!sidebarOuverte)} aria-label={sidebarOuverte ? 'Réduire le menu' : 'Ouvrir le menu'} title={sidebarOuverte ? 'Réduire le menu' : 'Ouvrir le menu'}
            style={{ marginLeft:'auto', background:'none', border:'none', color:'#9ca3af', cursor:'pointer', padding:4, flexShrink:0, lineHeight:0 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>

        {/* Menu */}
        <nav style={{ flex:1, overflowY:'auto', padding:'8px 0' }}>
          {(editionMenu || etatMenu().perso) && (() => {
            const e = etatMenu();
            const ligne = (item) => {
              if (!editionMenu) {
                const actif = ongletActif === item.id;
                const badge = badgeMenu(item.id);
                return (
                  <button key={item.id} className="naido-menu-item" onClick={() => { changerVueAnime(() => setOngletActif(item.id), effets.transitions); if (mobile) setSidebarOuverte(false); }}
                    title={!sidebarOuverte ? item.label : ''}
                    style={{ width:'100%', display:'flex', alignItems:'center', gap:10, padding:'9px 14px', border:'none', background: actif ? '#1f2937' : 'none',
                      borderLeft: actif ? `3px solid ${item.color}` : '3px solid transparent', color: actif ? '#fff' : '#9ca3af', cursor:'pointer',
                      fontSize:13, fontWeight: actif ? 600 : 400, textAlign:'left' }}>
                    <span style={{ color: actif ? item.color : '#6b7280', flexShrink:0 }}><Icon d={iconeItem(item)} size={16}/></span>
                    {sidebarOuverte && <span style={{ whiteSpace:'nowrap', flex:1 }}>{item.label}</span>}
                    {badge > 0 && (
                      <span style={{ background:'#dc2626', color:'#fff', borderRadius:'50%', width:18, height:18, fontSize:10, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, flexShrink:0 }}>
                        {badge > 9 ? '9+' : badge}
                      </span>
                    )}
                  </button>
                );
              }
              const groupe = dispo.groupes.find(g => g.ids.includes(item.id));
              return (
                <div key={item.id} draggable
                  onDragStart={() => setGlisse(item.id)}
                  onDragEnd={() => { setGlisse(null); setSurvol(null); }}
                  onDragOver={ev => { ev.preventDefault(); setSurvol(item.id); }}
                  onDrop={ev => { ev.preventDefault(); deplacerMenu(glisse, { type:'item', id:item.id }); setGlisse(null); setSurvol(null); }}
                  style={{ display:'flex', alignItems:'center', gap:4, padding:'4px 10px', color:'#e5e7eb', fontSize:12, cursor:'grab',
                    borderTop: survol === item.id && glisse && glisse !== item.id ? '2px solid #60a5fa' : '2px solid transparent',
                    background: glisse === item.id ? '#1f2937' : 'none', borderRadius:4 }}>
                  <span style={{ color:'#6b7280', fontSize:14, flexShrink:0 }} aria-hidden="true">⠿</span>
                  <span style={{ flex:1, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{item.label}</span>
                </div>
              );
            };
            return (
              <>
                {editionMenu && (
                  <div onDragOver={ev => { ev.preventDefault(); setSurvol('top'); }}
                    onDrop={ev => { ev.preventDefault(); deplacerMenu(glisse, { type:'zone', nom:null }); setGlisse(null); setSurvol(null); }}
                    style={{ padding:'6px 14px 2px', fontSize:10, fontWeight:700, color:'#9ca3af', letterSpacing:1, textTransform:'uppercase', borderRadius:6,
                      background: survol === 'top' && glisse ? '#1f2937' : 'none' }}>
                    Haut du menu
                  </div>
                )}
                {e.top.map(ligne)}
                {e.groupes.map(g => (
                  <div key={'g-' + g.nom}>
                    <div onDragOver={ev => { if (editionMenu) { ev.preventDefault(); setSurvol('g:' + g.nom); } }}
                      onDrop={ev => { ev.preventDefault(); if (editionMenu) deplacerMenu(glisse, { type:'zone', nom:g.nom }); setGlisse(null); setSurvol(null); }}
                      style={{ display:'flex', alignItems:'center', gap:6, padding:'8px 14px 2px', borderRadius:6,
                        background: editionMenu && survol === 'g:' + g.nom && glisse ? '#1f2937' : 'none' }}>
                      <button onClick={() => setGroupesFermes(s => ({ ...s, [g.nom]: !s[g.nom] }))}
                        style={{ background:'none', border:'none', color:'#9ca3af', cursor:'pointer', padding:0, flex:1, textAlign:'left', fontSize:10, fontWeight:700, letterSpacing:1, textTransform:'uppercase' }}>
                        {groupesFermes[g.nom] ? '▸' : '▾'} {g.nom}
                      </button>
                      {editionMenu && <button onClick={() => supprimerGroupeMenu(g.nom)} title="Supprimer le groupe" style={flechePerso}>✕</button>}
                    </div>
                    {!groupesFermes[g.nom] && g.items.map(ligne)}
                  </div>
                ))}
              </>
            );
          })()}
          {!(editionMenu || etatMenu().perso) && menuPourMoi(ecransMoi ? MENU : getMenuFiltre(user?.role), ecransMoi).map(item => {
            if (item.separator) {
              return sidebarOuverte ? (
                <div key={item.id} style={{ padding:'12px 14px 4px', fontSize:10, fontWeight:700, color:'#4b5563', letterSpacing:1, textTransform:'uppercase', whiteSpace:'nowrap' }}>
                  {item.label}
                </div>
              ) : <div key={item.id} style={{ height:8 }}/>;
            }
            const actif = ongletActif === item.id;
            return (
              <button key={item.id} onClick={() => { setOngletActif(item.id); if (mobile) setSidebarOuverte(false); }}
                title={!sidebarOuverte ? item.label : ''}
                style={{
                  width:'100%', display:'flex', alignItems:'center', gap:10,
                  padding:'9px 14px', border:'none', background: actif ? '#1f2937' : 'none',
                  borderLeft: actif ? `3px solid ${item.color}` : '3px solid transparent',
                  color: actif ? '#fff' : '#9ca3af', cursor:'pointer',
                  fontSize:13, fontWeight: actif ? 600 : 400,
                  textAlign:'left', transition:'all .15s', position:'relative'
                }}>
                <span style={{ color: actif ? item.color : '#6b7280', flexShrink:0 }}>
                  <Icon d={iconeItem(item)} size={16}/>
                </span>
                {sidebarOuverte && <span style={{ whiteSpace:'nowrap', flex:1 }}>{item.label}</span>}
                {badgeMenu(item.id) > 0 && (
                  <span style={{ background:'#dc2626', color:'#fff', borderRadius:'50%', width:18, height:18, fontSize:10, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, flexShrink:0 }}>
                    {badgeMenu(item.id) > 9 ? '9+' : badgeMenu(item.id)}
                  </span>
                )}
              </button>
            );
          })}
          {sidebarOuverte && (
            <div style={{ padding:'10px 12px 8px', display:'flex', flexDirection:'column', gap:6, borderTop:'1px solid #1f2937', marginTop:8 }}>
              {!editionMenu ? (
                <button onClick={() => setEditionMenu(true)} style={btnMenuPerso}>⚙ Personnaliser le menu</button>
              ) : (
                <>
                  <button onClick={() => setEditionMenu(false)} style={{ ...btnMenuPerso, background:'#15803d', borderColor:'#15803d', color:'#fff', fontWeight:600 }}>✔ Terminer</button>
                  <div style={{ display:'flex', gap:6 }}>
                    <button onClick={nouveauGroupeMenu} style={{ ...btnMenuPerso, flex:1 }}>+ Nouveau groupe</button>
                    <button onClick={reinitialiserMenu} style={{ ...btnMenuPerso, flex:1 }}>Réinitialiser</button>
                  </div>
                  <div style={{ fontSize:10, color:'#6b7280' }}>Glissez un écran sur un autre, sur un groupe ou sur « Haut du menu ».</div>
                </>
              )}
            </div>
          )}
        </nav>

        {/* User info */}
        <div onClick={() => setMenuProfil(m => !m)} title="Profil et paramètres" style={{ padding:'12px 14px', borderTop:'1px solid #1f2937', display:'flex', alignItems:'center', gap:10, flexShrink:0, position:'relative', cursor:'pointer' }}>
          {menuProfil && (
            <div onClick={e => e.stopPropagation()} style={{ position:'absolute', bottom:'100%', left:8, right:8, background:'#111827', border:'1px solid #374151', borderRadius:10, padding:6, marginBottom:6, boxShadow:'0 8px 24px rgba(0,0,0,0.4)', zIndex:50 }}>
              <button onClick={() => { setMenuProfil(false); setProfilSection('compte'); }} style={{ display:'block', width:'100%', textAlign:'left', background:'none', border:'none', color:'#e5e7eb', padding:'8px 10px', borderRadius:6, cursor:'pointer', fontSize:13 }}>⚙ Paramètres</button>
              <button onClick={() => { setMenuProfil(false); setProfilSection('mail'); }} style={{ display:'block', width:'100%', textAlign:'left', background:'none', border:'none', color:'#e5e7eb', padding:'8px 10px', borderRadius:6, cursor:'pointer', fontSize:13 }}>✉ Configuration e-mail</button>
              {['super_admin','directeur','chef_atelier'].includes(user?.role) && <button onClick={() => { setMenuProfil(false); setSugModal('liste'); }} style={{ display:'block', width:'100%', textAlign:'left', background:'none', border:'none', color:'#e5e7eb', padding:'8px 10px', borderRadius:6, cursor:'pointer', fontSize:13 }}>💡 Suggestions reçues</button>}
              <button onClick={() => { setMenuProfil(false); setSugModal('mes'); }} style={{ display:'flex', alignItems:'center', gap:8, width:'100%', textAlign:'left', background:'none', border:'none', color:'#e5e7eb', padding:'8px 10px', borderRadius:6, cursor:'pointer', fontSize:13 }}>💡 Suggestions{nbReponsesSugg > 0 && <span style={{ background:'#dc2626', color:'#fff', borderRadius:999, minWidth:18, height:18, padding:'0 5px', fontSize:11, fontWeight:700, display:'inline-flex', alignItems:'center', justifyContent:'center' }}>{nbReponsesSugg}</span>}</button>
            </div>
          )}
          <div style={{ width:30, height:30, background:'#374151', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:700, flexShrink:0 }}>
            {photoProfil ? <ImageFichier chemin={photoProfil} alt="" style={{ width: 30, height: 30, borderRadius: '50%', objectFit: 'cover' }} /> : <>{user?.prenom?.[0]}{user?.nom?.[0]}</>}
          </div>
          {sidebarOuverte && (
            <>
              <div style={{ flex:1, overflow:'hidden' }}>
                <div style={{ fontSize:12, fontWeight:600, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{user?.prenom} {user?.nom}</div>
                <div style={{ fontSize:10, color:'#6b7280' }}>{user?.role}</div>
                {(user?.postes||[]).length > 1 && (
                  <select value={user.role} title="Poste actif"
                    onChange={e => changerPoste(e.target.value).then(() => window.location.assign('/')).catch(err => toast.error(err.response?.data?.error || 'Changement de poste impossible'))}
                    style={{ marginTop:4, background:'#111827', color:'#e5e7eb', border:'1px solid #374151', borderRadius:6, fontSize:11, padding:'2px 4px', maxWidth:'100%' }}>
                    {user.postes.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                )}
              </div>
              {profilSection && <MonEmail section={profilSection} onClose={() => setProfilSection(null)} photo={photoProfil} onPhotoChange={setPhotoProfil} />}
              {sugModal === 'mes' && <ModalMesSuggestions onClose={() => setSugModal(null)} />}
              {sugModal && sugModal !== 'mes' && <ModalSuggestions mode={sugModal} onClose={() => setSugModal(null)} />}
      
      <button onClick={handleLogout} title="Déconnexion" style={{ background:'none', border:'none', color:'#6b7280', cursor:'pointer', padding:4 }}>
                <Icon d={ICONS.logout} size={16}/>
              </button>
            </>
          )}
        </div>
      </aside>}
      {interfaceV2 && (
        <>
          {profilSection && <MonEmail section={profilSection} onClose={() => setProfilSection(null)} photo={photoProfil} onPhotoChange={setPhotoProfil} />}
          {sugModal === 'mes' && <ModalMesSuggestions onClose={() => setSugModal(null)} />}
          {sugModal && sugModal !== 'mes' && <ModalSuggestions mode={sugModal} onClose={() => setSugModal(null)} />}
        </>
      )}

      {/* ── CONTENU PRINCIPAL ── */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>
        {interfaceV2 && <HeaderV2 titre={menuItem && !menuItem.separator ? menuItem.label : ''} nbAlertes={nbAlertes} onAlertes={() => setOngletActif('alertes')}
          sombre={themeResolu(theme) === 'sombre'} onTheme={(e) => changerTheme(themeResolu(theme) === 'sombre' ? 'clair' : 'sombre', { x: e.clientX, y: e.clientY })}
          mobile={mobile} onOpenMenu={() => setSidebarOuverte(true)} />}
        {/* Header */}
        {!interfaceV2 && <header style={{ background:'#fff', borderBottom:'1px solid #e5e7eb', padding: mobile ? '0 12px' : '0 24px', height:56, display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0, gap:8 }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, minWidth:0 }}>
            {mobile && <button onClick={() => setSidebarOuverte(true)} aria-label="Ouvrir le menu" style={{ background:'none', border:'none', fontSize:22, cursor:'pointer', padding:'0 4px', color:'#111827', lineHeight:1 }}>☰</button>}
            <span style={{ fontWeight:700, fontSize:16, color:'#111827', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
              {menuItem && !menuItem.separator ? menuItem.label : ''}
            </span>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <button onClick={(e) => changerTheme(themeResolu(theme) === 'sombre' ? 'clair' : 'sombre', { x: e.clientX, y: e.clientY })}
              aria-label="Changer de thème clair ou sombre" title="Thème clair / sombre"
              style={{ background:'none', border:'1px solid #e5e7eb', borderRadius:20, padding:'4px 10px', cursor:'pointer', fontSize:14, lineHeight:1 }}>
              {themeResolu(theme) === 'sombre' ? '☀' : '🌙'}
            </button>
            <span style={{ fontSize:12, color:'#9ca3af', display: mobile ? 'none' : 'inline' }}>
              {new Date().toLocaleDateString('fr-FR', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}
            </span>
            {nbAlertes > 0 && (
              <button onClick={() => setOngletActif('alertes')}
                style={{ background:'#fee2e2', border:'1px solid #fca5a5', color:'#dc2626', padding:'4px 12px', borderRadius:20, cursor:'pointer', fontSize:12, fontWeight:600 }}>
                ⚠ {nbAlertes} alerte{nbAlertes > 1 ? 's' : ''}
              </button>
            )}
          </div>
        </header>}

        {/* Zone de contenu */}
        <main className={interfaceV2 ? 'v2-zone' : undefined} style={{ flex:1, overflow:'auto', padding: mobile ? 12 : 24, minWidth:0 }}>
          {/* Changement de module : fondu d'entrée, clé = module actif */}
          <AnimatedPage key={ongletActif}>
            {getSection(ongletActif) || <Dashboard />}
          </AnimatedPage>
        </main>

        {/* Footer */}
        <footer style={{ background:'#fff', borderTop:'1px solid #e5e7eb', padding:'8px 24px', fontSize:11, color:'#9ca3af', textAlign:'center', flexShrink:0 }}>
          © 2026 NAIdo V1 — NAI
        </footer>
      </div>
    </div>
  </PermissionsContext.Provider>
  );
}

// ══════════════════════════════════════════════════════════════
// MODULE CLIENTS
// ══════════════════════════════════════════════════════════════
// Module Clients : vue V2 par défaut, gestion avancée (classique) à la demande
function ClientsModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <ClientsV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <Clients />
    </div>
  );
}

function Clients() {
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ code:'',type:'B2B',raison_sociale:'',contact_nom:'',telephone:'',email:'',adresse:'',ville:'',pays:'Algérie',nif:'',rc:'',condition_paiement:'30_jours',delai_paiement_jours:'30',credit_limite:'0',notes:'' });

  const charger = async () => {
    try { const {data} = await axios.get(`${API}/vente/clients${search?`?search=${search}`:''}`); setClients(data); }
    catch {}
  };
  useEffect(() => { charger(); }, [search]);

  const ouvrir = (c=null) => {
    setEditing(c);
    setForm(c ? { code:c.code,type:c.type,raison_sociale:c.raison_sociale,contact_nom:c.contact_nom||'',telephone:c.telephone||'',email:c.email||'',adresse:c.adresse||'',ville:c.ville||'',pays:c.pays||'Algérie',nif:c.nif||'',rc:c.rc||'',condition_paiement:c.condition_paiement||'30_jours',delai_paiement_jours:c.delai_paiement_jours||30,credit_limite:c.credit_limite||0,notes:c.notes||'' }
      : { code:'',type:'B2B',raison_sociale:'',contact_nom:'',telephone:'',email:'',adresse:'',ville:'',pays:'Algérie',nif:'',rc:'',condition_paiement:'30_jours',delai_paiement_jours:'30',credit_limite:'0',notes:'' });
    setShowForm(true);
  };

  const sauvegarder = async () => {
    if (!form.code||!form.raison_sociale) return toast.error('Code et raison sociale requis');
    try {
      if (editing) await axios.put(`${API}/vente/clients/${editing.id}`, form);
      else await axios.post(`${API}/vente/clients`, form);
      toast.success(editing ? 'Client mis à jour' : 'Client créé');
      setShowForm(false); charger();
    } catch(e) { toast.error(e.response?.data?.error||'Erreur'); }
  };

  const TYPE_COLORS = { B2B:{bg:'#dbeafe',tx:'#1d4ed8'}, B2C:{bg:'#dcfce7',tx:'#15803d'}, B2G:{bg:'#fef3c7',tx:'#92400e'} };

  return (
    <div>
      <div style={{display:'flex',gap:10,marginBottom:16,alignItems:'center'}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Rechercher un client..."
          style={{flex:1,border:'1px solid #d1d5db',borderRadius:8,padding:'9px 14px',fontSize:13}}/>
        <button onClick={()=>ouvrir()} style={{background:'#0369a1',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
          + Nouveau client
        </button>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:12,marginBottom:16}}>
        {[
          {label:'Clients',value:clients.length,icone:'👥',fond:'#e0f2fe',couleur:'#0369a1'},
          {label:'B2B — Entreprises',value:clients.filter(c=>c.type==='B2B').length,icone:'🏢',fond:'#dbeafe',couleur:'#1d4ed8'},
          {label:'B2C — Particuliers',value:clients.filter(c=>c.type==='B2C').length,icone:'🧑',fond:'#dcfce7',couleur:'#15803d'},
          {label:'B2G — Publics',value:clients.filter(c=>c.type==='B2G').length,icone:'🏛',fond:'#fef3c7',couleur:'#92400e'},
        ].map(k=>(
          <AnimatedCard key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
            <span className="naido-pastille" style={{background:k.fond}}>{k.icone}</span>
            <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginTop:10}}>{k.label}</div>
            <div style={{fontSize:28,fontWeight:800,color:k.couleur,marginTop:4,letterSpacing:'-.03em',fontVariantNumeric:'tabular-nums'}}><AnimatedCounter valeur={k.value}/></div>
          </AnimatedCard>
        ))}
      </div>

      {showForm && (
        <div style={{background:'#fff',borderRadius:12,border:'2px solid #93c5fd',marginBottom:16}}>
          <div style={{background:'linear-gradient(135deg,#0369a1,#1d4ed8)',padding:'14px 24px',borderRadius:'12px 12px 0 0',display:'flex',justifyContent:'space-between'}}>
            <span style={{color:'#fff',fontWeight:800,fontSize:15}}>{editing?'✏ Modifier client':'👤 Nouveau client'}</span>
            <button onClick={()=>setShowForm(false)} style={{background:'rgba(255,255,255,0.2)',border:'none',color:'#fff',borderRadius:6,padding:'4px 12px',cursor:'pointer'}}>✕</button>
          </div>
          <div style={{padding:20,display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12}}>
            {[['Code *','code','text'],['Raison sociale *','raison_sociale','text'],['Type','type','select-type'],['Contact','contact_nom','text'],['Téléphone','telephone','text'],['Email','email','email'],['Adresse','adresse','text'],['Ville','ville','text'],['Pays','pays','text'],['NIF','nif','text'],['RC','rc','text'],['Crédit limite','credit_limite','number'],['Notes','notes','text']].map(([label,key,type])=>(
              <div key={key}>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>{label}</label>
                {type==='select-type'?(
                  <select value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13}}>
                    <option value="B2B">B2B — Entreprise</option>
                    <option value="B2C">B2C — Particulier</option>
                    <option value="B2G">B2G — Gouvernement</option>
                  </select>
                ):(
                  <input type={type} value={form[key]||''} onChange={e=>setForm({...form,[key]:e.target.value})}
                    style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box'}}/>
                )}
              </div>
            ))}
          </div>
          <div style={{padding:'0 20px 20px',display:'flex',gap:10}}>
            <button onClick={sauvegarder} style={{background:'#0369a1',color:'#fff',border:'none',padding:'11px 32px',borderRadius:10,cursor:'pointer',fontWeight:700,fontSize:14}}>
              {editing?'✓ Enregistrer':'✓ Créer'}
            </button>
            <button onClick={()=>setShowForm(false)} style={{background:'#f3f4f6',border:'none',padding:'11px 20px',borderRadius:10,cursor:'pointer'}}>Annuler</button>
          </div>
        </div>
      )}

      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:600}}>
          <thead>
            <tr style={{background:'#eff6ff'}}>
              {['Code','Raison sociale','Type','Téléphone','Ville','Solde','Actions'].map(h=>(
                <th key={h} style={{padding:'10px 14px',textAlign:'left',fontWeight:700,color:'#0369a1',borderBottom:'2px solid #bfdbfe',whiteSpace:'nowrap'}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {clients.map((c,i)=>(
              <tr key={c.id} style={{borderBottom:'1px solid #eff6ff',background:i%2===0?'#fff':'#f8faff'}}>
                <td style={{padding:'9px 14px',fontFamily:'monospace',fontWeight:700,color:'#0369a1',fontSize:12}}>{c.code}</td>
                <td style={{padding:'9px 14px',fontWeight:500}}>{c.raison_sociale}</td>
                <td style={{padding:'9px 14px'}}>
                  <span style={{background:TYPE_COLORS[c.type]?.bg||'#f3f4f6',color:TYPE_COLORS[c.type]?.tx||'#374151',padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>{c.type}</span>
                </td>
                <td style={{padding:'9px 14px',color:'#6b7280'}}>{c.telephone||'—'}</td>
                <td style={{padding:'9px 14px',color:'#6b7280'}}>{c.ville||'—'}</td>
                <td style={{padding:'9px 14px',fontWeight:700,color:parseFloat(c.solde_actuel||0)<0?'#dc2626':'#374151'}}>
                  {parseFloat(c.solde_actuel||0).toFixed(2)} FCFA
                </td>
                <td style={{padding:'9px 14px'}}>
                  <button onClick={()=>ouvrir(c)} style={{background:'#fef3c7',color:'#92400e',border:'none',padding:'4px 10px',borderRadius:6,cursor:'pointer',fontSize:11,fontWeight:600}}>✏ Modifier</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {clients.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>👤</div><p>Aucun client — créez le premier</p></div>}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// MODULE FOURNISSEURS
// ══════════════════════════════════════════════════════════════
// Module Fournisseurs : vue V2 par défaut, gestion avancée (classique) à la demande
function FournisseursModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <FournisseursV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <Fournisseurs />
    </div>
  );
}

function Fournisseurs() {
  const [fournisseurs, setFournisseurs] = useState([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ code:'',raison_sociale:'',contact_nom:'',telephone:'',email:'',adresse:'',ville:'',pays:'Algérie',nif:'',condition_paiement:'30_jours',delai_paiement_jours:'30',notes:'' });

  const charger = async () => {
    try { const {data} = await axios.get(`${API}/achat/fournisseurs${search?`?search=${search}`:''}`); setFournisseurs(data); }
    catch {}
  };
  useEffect(() => { charger(); }, [search]);

  const ouvrir = (f=null) => {
    setEditing(f);
    setForm(f ? { code:f.code,raison_sociale:f.raison_sociale,contact_nom:f.contact_nom||'',telephone:f.telephone||'',email:f.email||'',adresse:f.adresse||'',ville:f.ville||'',pays:f.pays||'Algérie',nif:f.nif||'',condition_paiement:f.condition_paiement||'30_jours',delai_paiement_jours:f.delai_paiement_jours||30,notes:f.notes||'' }
      : { code:'',raison_sociale:'',contact_nom:'',telephone:'',email:'',adresse:'',ville:'',pays:'Algérie',nif:'',condition_paiement:'30_jours',delai_paiement_jours:'30',notes:'' });
    setShowForm(true);
  };

  const sauvegarder = async () => {
    if (!form.code||!form.raison_sociale) return toast.error('Code et raison sociale requis');
    try {
      if (editing) await axios.put(`${API}/achat/fournisseurs/${editing.id}`, form);
      else await axios.post(`${API}/achat/fournisseurs`, form);
      toast.success(editing ? 'Fournisseur mis à jour' : 'Fournisseur créé');
      setShowForm(false); charger();
    } catch(e) { toast.error(e.response?.data?.error||'Erreur'); }
  };

  return (
    <div>
      <div style={{display:'flex',gap:10,marginBottom:16,alignItems:'center'}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Rechercher un fournisseur..."
          style={{flex:1,border:'1px solid #d1d5db',borderRadius:8,padding:'9px 14px',fontSize:13}}/>
        <button onClick={()=>ouvrir()} style={{background:'#6d28d9',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
          + Nouveau fournisseur
        </button>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:12,marginBottom:16}}>
        {[
          {label:'Fournisseurs',value:fournisseurs.length,icone:'🏭',fond:'#f5f3ff',couleur:'#6d28d9'},
          {label:'Avec contact',value:fournisseurs.filter(f=>f.contact_nom).length,icone:'👤',fond:'#e0f2fe',couleur:'#0369a1'},
          {label:'Avec téléphone',value:fournisseurs.filter(f=>f.telephone).length,icone:'📞',fond:'#dcfce7',couleur:'#15803d'},
        ].map(k=>(
          <AnimatedCard key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
            <span className="naido-pastille" style={{background:k.fond}}>{k.icone}</span>
            <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginTop:10}}>{k.label}</div>
            <div style={{fontSize:28,fontWeight:800,color:k.couleur,marginTop:4,letterSpacing:'-.03em',fontVariantNumeric:'tabular-nums'}}><AnimatedCounter valeur={k.value}/></div>
          </AnimatedCard>
        ))}
      </div>

      {showForm && (
        <div style={{background:'#fff',borderRadius:12,border:'2px solid #c4b5fd',marginBottom:16}}>
          <div style={{background:'linear-gradient(135deg,#6d28d9,#7c3aed)',padding:'14px 24px',borderRadius:'12px 12px 0 0',display:'flex',justifyContent:'space-between'}}>
            <span style={{color:'#fff',fontWeight:800,fontSize:15}}>{editing?'✏ Modifier fournisseur':'🏭 Nouveau fournisseur'}</span>
            <button onClick={()=>setShowForm(false)} style={{background:'rgba(255,255,255,0.2)',border:'none',color:'#fff',borderRadius:6,padding:'4px 12px',cursor:'pointer'}}>✕</button>
          </div>
          <div style={{padding:20,display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12}}>
            {[['Code *','code'],['Raison sociale *','raison_sociale'],['Contact','contact_nom'],['Téléphone','telephone'],['Email','email'],['Adresse','adresse'],['Ville','ville'],['NCC','nif'],['Notes','notes']].map(([label,key])=>(
              <div key={key}>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>{label}</label>
                <input value={form[key]||''} onChange={e=>setForm({...form,[key]:e.target.value})}
                  style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box'}}/>
              </div>
            ))}
          </div>
          <div style={{padding:'0 20px 20px',display:'flex',gap:10}}>
            <button onClick={sauvegarder} style={{background:'#6d28d9',color:'#fff',border:'none',padding:'11px 32px',borderRadius:10,cursor:'pointer',fontWeight:700}}>{editing?'✓ Enregistrer':'✓ Créer'}</button>
            <button onClick={()=>setShowForm(false)} style={{background:'#f3f4f6',border:'none',padding:'11px 20px',borderRadius:10,cursor:'pointer'}}>Annuler</button>
          </div>
        </div>
      )}

      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
          <thead>
            <tr style={{background:'#f5f3ff'}}>
              {['Code','Raison sociale','Contact','Téléphone','Ville','Actions'].map(h=>(
                <th key={h} style={{padding:'10px 14px',textAlign:'left',fontWeight:700,color:'#6d28d9',borderBottom:'2px solid #c4b5fd'}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {fournisseurs.map((f,i)=>(
              <tr key={f.id} style={{borderBottom:'1px solid #f5f3ff',background:i%2===0?'#fff':'#faf5ff'}}>
                <td style={{padding:'9px 14px',fontFamily:'monospace',fontWeight:700,color:'#6d28d9',fontSize:12}}>{f.code}</td>
                <td style={{padding:'9px 14px',fontWeight:500}}>{f.raison_sociale}</td>
                <td style={{padding:'9px 14px',color:'#6b7280'}}>{f.contact_nom||'—'}</td>
                <td style={{padding:'9px 14px',color:'#6b7280'}}>{f.telephone||'—'}</td>
                <td style={{padding:'9px 14px',color:'#6b7280'}}>{f.ville||'—'}</td>
                <td style={{padding:'9px 14px'}}>
                  <button onClick={()=>ouvrir(f)} style={{background:'#fef3c7',color:'#92400e',border:'none',padding:'4px 10px',borderRadius:6,cursor:'pointer',fontSize:11,fontWeight:600}}>✏ Modifier</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {fournisseurs.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>🏭</div><p>Aucun fournisseur — créez le premier</p></div>}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// MODULE VENTE — inspiré de Leinad Sale
// ══════════════════════════════════════════════════════════════
// Module Ventes : vue V2 par défaut, gestion avancée (classique) à la demande
function VenteModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <VentesV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <Vente />
    </div>
  );
}

function Vente() {
  const { user } = useAuth();
  const [onglet, setOnglet] = useState('liste');
  const [ventes, setVentes] = useState([]);
  const [clients, setClients] = useState([]);
  const [articles, setArticles] = useState([]);
  const [stats, setStats] = useState({});
  const [filtreStatut, setFiltreStatut] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [lignes, setLignes] = useState([]);
  const [form, setForm] = useState({ type_vente:'B2B',client_id:'',date_livraison_prevue:'',mode_paiement:'virement',taux_tva:'19',montant_remise:'0',reference_client:'',notes:'' });

  const charger = async () => {
    try {
      const [v,c,a,s] = await Promise.all([
        axios.get(`${API}/vente/ventes${filtreStatut?`?statut=${filtreStatut}`:''}`),
        axios.get(`${API}/vente/clients`),
        axios.get(`${API}/articles`),
        axios.get(`${API}/vente/ventes/stats/resume`).catch(()=>({data:{}})),
      ]);
      setVentes(v.data); setClients(c.data); setArticles(a.data); setStats(s.data);
    } catch {}
  };
  useEffect(()=>{ charger(); },[filtreStatut]);

  const ajouterLigne = () => setLignes([...lignes,{article_id:'',designation:'',quantite:'1',prix_unitaire_ht:'0',taux_remise:'0',taux_tva:'19'}]);

  const creerVente = async () => {
    if (!lignes.length) return toast.error('Ajoutez au moins un article');
    try {
      await axios.post(`${API}/vente/ventes`,{...form,lignes});
      toast.success('Vente créée');
      setShowForm(false); setLignes([]); charger();
    } catch(e) { toast.error(e.response?.data?.error||'Erreur'); }
  };

  const changerStatut = async (id, statut) => {
    try { await axios.put(`${API}/vente/ventes/${id}/statut`,{statut}); toast.success(`Statut → ${statut}`); charger(); }
    catch(e) { toast.error(e.response?.data?.error||'Erreur'); }
  };

  const STATUT = { brouillon:{bg:'#f3f4f6',tx:'#6b7280'}, confirme:{bg:'#dbeafe',tx:'#1d4ed8'}, livre:{bg:'#fef3c7',tx:'#92400e'}, facture:{bg:'#f5f3ff',tx:'#7e22ce'}, paye:{bg:'#dcfce7',tx:'#15803d'}, annule:{bg:'#fee2e2',tx:'#dc2626'} };

  const totalLignes = lignes.reduce((s,l)=>{
    const ht = (parseFloat(l.quantite)||0)*(parseFloat(l.prix_unitaire_ht)||0)*(1-(parseFloat(l.taux_remise)||0)/100);
    return s + ht*(1+(parseFloat(l.taux_tva)||19)/100);
  },0);

  return (
    <div>
      {/* KPIs */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:12,marginBottom:20}}>
        {[
          {label:'CA TTC (année)',value:`${parseFloat(stats.ca_ttc||0).toLocaleString('fr-FR')} FCFA`,color:'#15803d',fond:'#dcfce7',icon:'💰',texte:true},
          {label:'Nb ventes',value:stats.nb_ventes||0,color:'#1d4ed8',fond:'#dbeafe',icon:'📋'},
          {label:'Encaissé',value:`${parseFloat(stats.total_encaisse||0).toLocaleString('fr-FR')} FCFA`,color:'#0369a1',fond:'#e0f2fe',icon:'✅',texte:true},
          {label:'Restant dû',value:`${parseFloat(stats.total_restant||0).toLocaleString('fr-FR')} FCFA`,color:parseFloat(stats.total_restant||0)>0?'#dc2626':'#15803d',fond:'#fee2e2',icon:'⏳',texte:true},
          {label:'Brouillons',value:stats.nb_brouillon||0,color:'#6b7280',fond:'#f3f4f6',icon:'📝'},
        ].map(k=>(
          <AnimatedCard key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
            <span className="naido-pastille" style={{background:k.fond}}>{k.icon}</span>
            <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginTop:10}}>{k.label}</div>
            <div style={{fontSize:k.texte?18:28,fontWeight:800,color:k.color,marginTop:4,letterSpacing:'-.03em',fontVariantNumeric:'tabular-nums'}}>
              {k.texte ? k.value : <AnimatedCounter valeur={Number(k.value)||0}/>}
            </div>
          </AnimatedCard>
        ))}
      </div>

      {/* Actions */}
      <div style={{display:'flex',gap:10,marginBottom:16,flexWrap:'wrap',alignItems:'center'}}>
        <div style={{display:'flex',gap:0,flex:1}}>
          {['','brouillon','confirme','livre','facture','paye','annule'].map(s=>(
            <button key={s} onClick={()=>setFiltreStatut(s)} style={{padding:'7px 14px',border:'1px solid #e5e7eb',background:filtreStatut===s?'#1d4ed8':'#fff',color:filtreStatut===s?'#fff':'#6b7280',cursor:'pointer',fontSize:12,fontWeight:filtreStatut===s?700:400,borderRadius:s===''?'8px 0 0 8px':s==='annule'?'0 8px 8px 0':'0'}}>
              {s||'Tous'}
            </button>
          ))}
        </div>
        <button onClick={()=>{ setShowForm(true); setLignes([]); }} style={{background:'#15803d',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700,whiteSpace:'nowrap'}}>
          {user?.role!=='commercial' ? '+ Nouvelle vente' : null}
        </button>
      </div>

      {/* Formulaire création vente */}
      {showForm && (
        <div style={{background:'#fff',borderRadius:12,border:'2px solid #86efac',marginBottom:16}}>
          <div style={{background:'linear-gradient(135deg,#15803d,#16a34a)',padding:'14px 24px',borderRadius:'12px 12px 0 0',display:'flex',justifyContent:'space-between'}}>
            <span style={{color:'#fff',fontWeight:800,fontSize:15}}>🧾 Nouvelle Vente</span>
            <button onClick={()=>setShowForm(false)} style={{background:'rgba(255,255,255,0.2)',border:'none',color:'#fff',borderRadius:6,padding:'4px 12px',cursor:'pointer'}}>✕</button>
          </div>
          <div style={{padding:20}}>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12,marginBottom:16}}>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Client</label>
                <select value={form.client_id} onChange={e=>setForm({...form,client_id:e.target.value})} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13}}>
                  <option value="">-- Client --</option>
                  {clients.map(c=><option key={c.id} value={c.id}>{c.code} — {c.raison_sociale}</option>)}
                </select>
              </div>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Type</label>
                <select value={form.type_vente} onChange={e=>setForm({...form,type_vente:e.target.value})} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13}}>
                  {['B2B','B2C','B2G'].map(t=><option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Mode paiement</label>
                <select value={form.mode_paiement} onChange={e=>setForm({...form,mode_paiement:e.target.value})} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13}}>
                  {[['especes','Espèces'],['cheque','Chèque'],['virement','Virement'],['traite','Traite'],['mixte','Mixte']].map(([v,l])=><option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Date livraison prévue</label>
                <input type="date" value={form.date_livraison_prevue} onChange={e=>setForm({...form,date_livraison_prevue:e.target.value})} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box'}}/>
              </div>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Référence client</label>
                <input value={form.reference_client} onChange={e=>setForm({...form,reference_client:e.target.value})} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box'}}/>
              </div>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Notes</label>
                <input value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box'}}/>
              </div>
            </div>

            {/* Lignes de vente */}
            <div style={{background:'#f8faff',borderRadius:10,padding:14,marginBottom:12}}>
              <div style={{display:'flex',justifyContent:'space-between',marginBottom:10}}>
                <span style={{fontWeight:700,color:'#1d4ed8',fontSize:13}}>Lignes de vente</span>
                <button onClick={ajouterLigne} style={{background:'#1d4ed8',color:'#fff',border:'none',padding:'5px 14px',borderRadius:6,cursor:'pointer',fontSize:12,fontWeight:700}}>+ Ajouter ligne</button>
              </div>
              {lignes.map((l,i)=>(
                <div key={i} style={{display:'grid',gridTemplateColumns:'2fr 1fr 1fr 1fr auto',gap:8,marginBottom:8,alignItems:'end'}}>
                  <div>
                    <label style={{fontSize:10,color:'#6b7280',display:'block',marginBottom:2}}>Article</label>
                    <select value={l.article_id} onChange={e=>{
                      const art = articles.find(a=>a.id===e.target.value);
                      const nl=[...lignes]; nl[i]={...nl[i],article_id:e.target.value,designation:art?.designation||'',prix_unitaire_ht:art?.prix_vente||'0'};
                      setLignes(nl);
                    }} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:6,padding:'8px',fontSize:12}}>
                      <option value="">-- Article --</option>
                      {articles.map(a=><option key={a.id} value={a.id}>{a.code} — {a.designation}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{fontSize:10,color:'#6b7280',display:'block',marginBottom:2}}>Qté</label>
                    <input type="number" value={l.quantite} onChange={e=>{const nl=[...lignes];nl[i]={...nl[i],quantite:e.target.value};setLignes(nl);}} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:6,padding:'8px',fontSize:12,textAlign:'center',boxSizing:'border-box'}}/>
                  </div>
                  <div>
                    <label style={{fontSize:10,color:'#6b7280',display:'block',marginBottom:2}}>Prix HT</label>
                    <input type="number" value={l.prix_unitaire_ht} onChange={e=>{const nl=[...lignes];nl[i]={...nl[i],prix_unitaire_ht:e.target.value};setLignes(nl);}} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:6,padding:'8px',fontSize:12,textAlign:'center',boxSizing:'border-box'}}/>
                  </div>
                  <div>
                    <label style={{fontSize:10,color:'#6b7280',display:'block',marginBottom:2}}>TVA %</label>
                    <input type="number" value={l.taux_tva} onChange={e=>{const nl=[...lignes];nl[i]={...nl[i],taux_tva:e.target.value};setLignes(nl);}} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:6,padding:'8px',fontSize:12,textAlign:'center',boxSizing:'border-box'}}/>
                  </div>
                  <button onClick={()=>setLignes(lignes.filter((_,j)=>j!==i))} style={{background:'#fee2e2',color:'#dc2626',border:'none',padding:'8px 10px',borderRadius:6,cursor:'pointer',fontWeight:700}}>✕</button>
                </div>
              ))}
              {lignes.length>0&&(
                <div style={{textAlign:'right',fontWeight:800,fontSize:15,color:'#15803d',marginTop:8,paddingTop:8,borderTop:'2px solid #dcfce7'}}>
                  Total TTC : {totalLignes.toLocaleString('fr-FR',{minimumFractionDigits:2})} FCFA
                </div>
              )}
            </div>

            <div style={{display:'flex',gap:10}}>
              <button onClick={creerVente} style={{background:'#15803d',color:'#fff',border:'none',padding:'12px 32px',borderRadius:10,cursor:'pointer',fontWeight:800,fontSize:14}}>✓ Créer la vente</button>
              <button onClick={()=>setShowForm(false)} style={{background:'#f3f4f6',border:'none',padding:'12px 20px',borderRadius:10,cursor:'pointer'}}>Annuler</button>
            </div>
          </div>
        </div>
      )}

      {/* Liste ventes */}
      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:700}}>
          <thead>
            <tr style={{background:'#f0fdf4'}}>
              {['N° Vente','Client','Type','Date','Montant TTC','Payé','Statut','Actions'].map(h=>(
                <th key={h} style={{padding:'10px 14px',textAlign:'left',fontWeight:700,color:'#15803d',borderBottom:'2px solid #86efac',whiteSpace:'nowrap'}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ventes.map((v,i)=>{
              const sc=STATUT[v.statut]||STATUT.brouillon;
              return (
                <tr key={v.id} style={{borderBottom:'1px solid #f0fdf4',background:i%2===0?'#fff':'#f8fff8'}}>
                  <td style={{padding:'9px 14px',fontFamily:'monospace',fontWeight:700,color:'#15803d',fontSize:12}}>{v.numero_vente}</td>
                  <td style={{padding:'9px 14px',fontSize:12}}>{v.client_nom||<span style={{color:'#9ca3af'}}>—</span>}</td>
                  <td style={{padding:'9px 14px'}}><span style={{background:'#dbeafe',color:'#1d4ed8',padding:'2px 6px',borderRadius:20,fontSize:11,fontWeight:700}}>{v.type_vente}</span></td>
                  <td style={{padding:'9px 14px',fontSize:12,color:'#6b7280'}}>{new Date(v.date_vente).toLocaleDateString('fr-FR')}</td>
                  <td style={{padding:'9px 14px',fontWeight:700}}>{parseFloat(v.montant_ttc||0).toLocaleString('fr-FR')} FCFA</td>
                  <td style={{padding:'9px 14px',fontWeight:700,color:parseFloat(v.solde_restant||0)>0?'#dc2626':'#15803d'}}>
                    {parseFloat(v.montant_paye||0).toLocaleString('fr-FR')} FCFA
                  </td>
                  <td style={{padding:'9px 14px'}}><span style={{background:sc.bg,color:sc.tx,padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:700}}>{v.statut}</span></td>
                  <td style={{padding:'9px 14px'}}>
                    <div style={{display:'flex',gap:4}}>
                      {v.statut==='brouillon'&&<button onClick={()=>changerStatut(v.id,'confirme')} style={{background:'#dbeafe',color:'#1d4ed8',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>Confirmer</button>}
                      {v.statut==='confirme'&&<button onClick={()=>changerStatut(v.id,'livre')} style={{background:'#fef3c7',color:'#92400e',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>Livrer</button>}
                      {v.statut==='livre'&&<button onClick={()=>changerStatut(v.id,'paye')} style={{background:'#dcfce7',color:'#15803d',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>Payer</button>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {ventes.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>🧾</div><p>Aucune vente — créez la première</p></div>}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// MODULE ACHAT — inspiré de Leinad PurchaseOrder
// ══════════════════════════════════════════════════════════════
function Achat() {
  const [commandes, setCommandes] = useState([]);
  const [fournisseurs, setFournisseurs] = useState([]);
  const [articles, setArticles] = useState([]);
  const [filtreStatut, setFiltreStatut] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [lignes, setLignes] = useState([]);
  const [form, setForm] = useState({ fournisseur_id:'',date_commande:new Date().toISOString().split('T')[0],date_livraison_prevue:'',taux_tva:'19',reference_fournisseur:'',notes:'' });

  const charger = async () => {
    try {
      const [c,f,a] = await Promise.all([
        axios.get(`${API}/achat/commandes${filtreStatut?`?statut=${filtreStatut}`:''}`),
        axios.get(`${API}/achat/fournisseurs`),
        axios.get(`${API}/articles`),
      ]);
      setCommandes(c.data); setFournisseurs(f.data); setArticles(a.data);
    } catch {}
  };
  useEffect(()=>{ charger(); },[filtreStatut]);

  const ajouterLigne = () => setLignes([...lignes,{article_id:'',designation:'',quantite_commandee:'1',prix_unitaire_ht:'0',taux_tva:'19'}]);

  const creerCommande = async () => {
    if (!lignes.length) return toast.error('Ajoutez au moins un article');
    try {
      await axios.post(`${API}/achat/commandes`,{...form,lignes});
      toast.success('Commande créée');
      setShowForm(false); setLignes([]); charger();
    } catch(e) { toast.error(e.response?.data?.error||'Erreur'); }
  };

  const ouvrirModalEdit = async (ol) => {
    setMode('bc'); setStep(2); setShowModal(true); setSearchBC('');
    setBcChoisi({id:ol.bc_id,numero_bc:ol.numero_bc,client_nom:ol.client_nom,client_id:ol.client_id,reference_client:ol.reference_client});
    setFormInfo({date_livraison_prevue:ol.date_livraison_prevue?ol.date_livraison_prevue.slice(0,10):'',adresse_livraison:ol.adresse_livraison||'',transporteur:ol.transporteur||'',notes:ol.notes||'',est_derogatoire:ol.est_derogatoire||false});
    try {
      const {data:lignes} = await axios.get(API+'/ol/'+ol.id+'/lignes');
      setLignesOL(lignes.map(l=>({...l,bc_ligne_id:l.bc_ligne_id,quantite_commandee:parseFloat(l.quantite_commandee||0),quantite_livrer:parseFloat(l.quantite_livrer||0),stock_dispo:getStock(l.article_id),inclure:true})));
    } catch { toast.error('Erreur chargement lignes'); }
  };
  const modifierOL = async () => {
    const lignesActives=lignesOL.filter(l=>l.inclure&&parseFloat(l.quantite_livrer)>0);
    if(!lignesActives.length){toast.error('Au moins une ligne requise');return;}
    try {
      await axios.put(API+'/ol/'+olEdit.id,{client_id:bcChoisi.client_id,date_livraison_prevue:formInfo.date_livraison_prevue||null,adresse_livraison:formInfo.adresse_livraison||null,notes:formInfo.notes||null,transporteur:formInfo.transporteur||null,est_derogatoire:formInfo.est_derogatoire,lignes:lignesActives.map(l=>({bc_ligne_id:l.bc_ligne_id,article_id:l.article_id,designation:l.designation||l.article_nom||'',quantite_commandee:l.quantite_commandee,quantite_livrer:parseFloat(l.quantite_livrer)}))});
      toast.success('OL modifié !'); setShowModal(false); setOlEdit(null); charger();
    } catch(e){toast.error(e.response?.data?.error||'Erreur modification OL');}
  };
  const changerStatut = async (id,statut) => {
    try { await axios.put(`${API}/achat/commandes/${id}/statut`,{statut}); toast.success(`Statut → ${statut}`); charger(); }
    catch(e) { toast.error(e.response?.data?.error||'Erreur'); }
  };

  const STATUT = { brouillon:{bg:'#f3f4f6',tx:'#6b7280'}, envoye:{bg:'#dbeafe',tx:'#1d4ed8'}, confirme:{bg:'#fef3c7',tx:'#92400e'}, receptionne_partiel:{bg:'#f5f3ff',tx:'#7e22ce'}, receptionne:{bg:'#dcfce7',tx:'#15803d'}, annule:{bg:'#fee2e2',tx:'#dc2626'} };

  const totalLignes = lignes.reduce((s,l)=>{
    const ht=(parseFloat(l.quantite_commandee)||0)*(parseFloat(l.prix_unitaire_ht)||0);
    return s+ht*(1+(parseFloat(l.taux_tva)||19)/100);
  },0);

  return (
    <div>
      <div style={{display:'flex',gap:10,marginBottom:16,flexWrap:'wrap',alignItems:'center'}}>
        <div style={{display:'flex',gap:0,flex:1}}>
          {['','brouillon','envoye','confirme','receptionne','annule'].map(s=>(
            <button key={s} onClick={()=>setFiltreStatut(s)} style={{padding:'7px 14px',border:'1px solid #e5e7eb',background:filtreStatut===s?'#6d28d9':'#fff',color:filtreStatut===s?'#fff':'#6b7280',cursor:'pointer',fontSize:12,fontWeight:filtreStatut===s?700:400,borderRadius:s===''?'8px 0 0 8px':s==='annule'?'0 8px 8px 0':'0'}}>
              {s||'Tous'}
            </button>
          ))}
        </div>
        <button onClick={()=>{ setShowForm(true); setLignes([]); }} style={{background:'#6d28d9',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700,whiteSpace:'nowrap'}}>
          + Nouvelle commande
        </button>
      </div>

      {showForm && (
        <div style={{background:'#fff',borderRadius:12,border:'2px solid #c4b5fd',marginBottom:16}}>
          <div style={{background:'linear-gradient(135deg,#6d28d9,#7c3aed)',padding:'14px 24px',borderRadius:'12px 12px 0 0',display:'flex',justifyContent:'space-between'}}>
            <span style={{color:'#fff',fontWeight:800,fontSize:15}}>🛒 Nouvelle Commande Achat</span>
            <button onClick={()=>setShowForm(false)} style={{background:'rgba(255,255,255,0.2)',border:'none',color:'#fff',borderRadius:6,padding:'4px 12px',cursor:'pointer'}}>✕</button>
          </div>
          <div style={{padding:20}}>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12,marginBottom:16}}>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Fournisseur</label>
                <select value={form.fournisseur_id} onChange={e=>setForm({...form,fournisseur_id:e.target.value})} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13}}>
                  <option value="">-- Fournisseur --</option>
                  {fournisseurs.map(f=><option key={f.id} value={f.id}>{f.code} — {f.raison_sociale}</option>)}
                </select>
              </div>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Date commande</label>
                <input type="date" value={form.date_commande} onChange={e=>setForm({...form,date_commande:e.target.value})} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box'}}/>
              </div>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Livraison prévue</label>
                <input type="date" value={form.date_livraison_prevue} onChange={e=>setForm({...form,date_livraison_prevue:e.target.value})} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box'}}/>
              </div>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Réf. fournisseur</label>
                <input value={form.reference_fournisseur} onChange={e=>setForm({...form,reference_fournisseur:e.target.value})} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box'}}/>
              </div>
              <div>
                <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Notes</label>
                <input value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box'}}/>
              </div>
            </div>

            <div style={{background:'#f5f3ff',borderRadius:10,padding:14,marginBottom:12}}>
              <div style={{display:'flex',justifyContent:'space-between',marginBottom:10}}>
                <span style={{fontWeight:700,color:'#6d28d9',fontSize:13}}>Lignes de commande</span>
                <button onClick={ajouterLigne} style={{background:'#6d28d9',color:'#fff',border:'none',padding:'5px 14px',borderRadius:6,cursor:'pointer',fontSize:12,fontWeight:700}}>+ Ajouter ligne</button>
              </div>
              {lignes.map((l,i)=>(
                <div key={i} style={{display:'grid',gridTemplateColumns:'2fr 1fr 1fr auto',gap:8,marginBottom:8,alignItems:'end'}}>
                  <div>
                    <label style={{fontSize:10,color:'#6b7280',display:'block',marginBottom:2}}>Article</label>
                    <select value={l.article_id} onChange={e=>{
                      const art=articles.find(a=>a.id===e.target.value);
                      const nl=[...lignes]; nl[i]={...nl[i],article_id:e.target.value,designation:art?.designation||'',prix_unitaire_ht:art?.prix_achat||'0'};
                      setLignes(nl);
                    }} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:6,padding:'8px',fontSize:12}}>
                      <option value="">-- Article / MP --</option>
                      {articles.map(a=><option key={a.id} value={a.id}>{a.code} — {a.designation}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{fontSize:10,color:'#6b7280',display:'block',marginBottom:2}}>Qté commandée</label>
                    <input type="number" value={l.quantite_commandee} onChange={e=>{const nl=[...lignes];nl[i]={...nl[i],quantite_commandee:e.target.value};setLignes(nl);}} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:6,padding:'8px',fontSize:12,textAlign:'center',boxSizing:'border-box'}}/>
                  </div>
                  <div>
                    <label style={{fontSize:10,color:'#6b7280',display:'block',marginBottom:2}}>Prix HT</label>
                    <input type="number" value={l.prix_unitaire_ht} onChange={e=>{const nl=[...lignes];nl[i]={...nl[i],prix_unitaire_ht:e.target.value};setLignes(nl);}} style={{width:'100%',border:'1px solid #d1d5db',borderRadius:6,padding:'8px',fontSize:12,textAlign:'center',boxSizing:'border-box'}}/>
                  </div>
                  <button onClick={()=>setLignes(lignes.filter((_,j)=>j!==i))} style={{background:'#fee2e2',color:'#dc2626',border:'none',padding:'8px 10px',borderRadius:6,cursor:'pointer',fontWeight:700}}>✕</button>
                </div>
              ))}
              {lignes.length>0&&(
                <div style={{textAlign:'right',fontWeight:800,fontSize:15,color:'#6d28d9',marginTop:8,paddingTop:8,borderTop:'2px solid #c4b5fd'}}>
                  Total TTC : {totalLignes.toLocaleString('fr-FR',{minimumFractionDigits:2})} FCFA
                </div>
              )}
            </div>
            <div style={{display:'flex',gap:10}}>
              <button onClick={creerCommande} style={{background:'#6d28d9',color:'#fff',border:'none',padding:'12px 32px',borderRadius:10,cursor:'pointer',fontWeight:800,fontSize:14}}>✓ Créer la commande</button>
              <button onClick={()=>setShowForm(false)} style={{background:'#f3f4f6',border:'none',padding:'12px 20px',borderRadius:10,cursor:'pointer'}}>Annuler</button>
            </div>
          </div>
        </div>
      )}

      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:12,marginBottom:16}}>
        {[
          {label:'Commandes',value:commandes.length,icone:'🛒',fond:'#f5f3ff',couleur:'#6d28d9'},
          {label:'Envoyées',value:commandes.filter(c=>c.statut==='envoye').length,icone:'📤',fond:'#dbeafe',couleur:'#1d4ed8'},
          {label:'Confirmées',value:commandes.filter(c=>c.statut==='confirme').length,icone:'✅',fond:'#fef3c7',couleur:'#92400e'},
          {label:'Réceptionnées',value:commandes.filter(c=>c.statut==='receptionne').length,icone:'📦',fond:'#dcfce7',couleur:'#15803d'},
        ].map(k=>(
          <AnimatedCard key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
            <span className="naido-pastille" style={{background:k.fond}}>{k.icone}</span>
            <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginTop:10}}>{k.label}</div>
            <div style={{fontSize:28,fontWeight:800,color:k.couleur,marginTop:4,letterSpacing:'-.03em',fontVariantNumeric:'tabular-nums'}}><AnimatedCounter valeur={k.value}/></div>
          </AnimatedCard>
        ))}
      </div>

      <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:700}}>
          <thead>
            <tr style={{background:'#f5f3ff'}}>
              {['N° Commande','Fournisseur','Date','Livraison','Montant TTC','Statut','Actions'].map(h=>(
                <th key={h} style={{padding:'10px 14px',textAlign:'left',fontWeight:700,color:'#6d28d9',borderBottom:'2px solid #c4b5fd',whiteSpace:'nowrap'}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {commandes.map((c,i)=>{
              const sc=STATUT[c.statut]||STATUT.brouillon;
              return (
                <tr key={c.id} style={{borderBottom:'1px solid #f5f3ff',background:i%2===0?'#fff':'#faf5ff'}}>
                  <td style={{padding:'9px 14px',fontFamily:'monospace',fontWeight:700,color:'#6d28d9',fontSize:12}}>{c.numero_commande}</td>
                  <td style={{padding:'9px 14px',fontSize:12}}>{c.fournisseur_nom||'—'}</td>
                  <td style={{padding:'9px 14px',fontSize:12,color:'#6b7280'}}>{c.date_commande?new Date(c.date_commande).toLocaleDateString('fr-FR'):'—'}</td>
                  <td style={{padding:'9px 14px',fontSize:12,color:'#6b7280'}}>{c.date_livraison_prevue?new Date(c.date_livraison_prevue).toLocaleDateString('fr-FR'):'—'}</td>
                  <td style={{padding:'9px 14px',fontWeight:700}}>{parseFloat(c.montant_ttc||0).toLocaleString('fr-FR')} FCFA</td>
                  <td style={{padding:'9px 14px'}}><span style={{background:sc.bg,color:sc.tx,padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:700}}>{c.statut}</span></td>
                  <td style={{padding:'9px 14px'}}>
                    <div style={{display:'flex',gap:4}}>
                      {c.statut==='brouillon'&&<button onClick={()=>changerStatut(c.id,'envoye')} style={{background:'#dbeafe',color:'#1d4ed8',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>Envoyer</button>}
                      {c.statut==='envoye'&&<button onClick={()=>changerStatut(c.id,'confirme')} style={{background:'#fef3c7',color:'#92400e',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>Confirmer</button>}
                      {c.statut==='confirme'&&<button onClick={()=>changerStatut(c.id,'receptionne')} style={{background:'#dcfce7',color:'#15803d',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>Réceptionner</button>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {commandes.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>🛒</div><p>Aucune commande — créez la première</p></div>}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// MODULE RH
// ══════════════════════════════════════════════════════════════
// Module RH : vue V2 par défaut (effectifs), gestion avancée (classique) pour employés, contrats, congés et paie
function RHModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <RhV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <RH />
    </div>
  );
}

function RH() {
  const [onglet, setOnglet] = useState('dashboard');
  const [dashboard, setDashboard] = useState({});
  const [employes, setEmployes] = useState([]);
  const [postes, setPostes] = useState([]);
  const [ateliers, setAteliers] = useState([]);
  const [contrats, setContrats] = useState([]);
  const [conges, setConges] = useState([]);
  const [bulletins, setBulletins] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState('');
  const [form, setForm] = useState({});
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState(null);

  const charger = async () => {
    try { const {data} = await axios.get(`${API}/rh/dashboard`); setDashboard(data); } catch {}
    try { const {data} = await axios.get(`${API}/rh/postes`); setPostes(data); } catch {}
    try { const {data} = await axios.get(`${API}/ateliers`); setAteliers(data); } catch {}
  };

  const chargerOnglet = async (tab) => {
    setOnglet(tab); setDetail(null);
    try {
      if (tab==='employes') { const {data}=await axios.get(`${API}/rh/employes${search?`?search=${search}`:''}`); setEmployes(data); }
      else if (tab==='contrats') { const {data}=await axios.get(`${API}/rh/contrats`); setContrats(data); }
      else if (tab==='conges') { const {data}=await axios.get(`${API}/rh/conges`); setConges(data); }
      else if (tab==='paie') { const {data}=await axios.get(`${API}/rh/bulletins`); setBulletins(data); }
    } catch(e) { toast.error('Erreur: '+e.message); }
  };

  useEffect(() => { charger(); chargerOnglet('dashboard'); }, []);

  const ouvrir = (type, data={}) => { setFormType(type); setForm(data); setShowForm(true); };

  const sauvegarder = async () => {
    try {
      const urls = { employe:'/rh/employes', contrat:'/rh/contrats', conge:'/rh/conges', bulletin:'/rh/bulletins', poste:'/rh/postes' };
      const url = urls[formType];
      if (!url) return;
      if (form.id) await axios.put(`${API}${url}/${form.id}`, form);
      else await axios.post(`${API}${url}`, form);
      toast.success('Enregistré ✓');
      setShowForm(false);
      chargerOnglet(formType==='employe'?'employes':formType==='contrat'?'contrats':formType==='conge'?'conges':formType==='bulletin'?'paie':'employes');
      charger();
    } catch(e) { toast.error(e.response?.data?.error||'Erreur'); }
  };

  const F = ({label,k,type='text',ph='',required=false}) => (
    <div>
      <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>{label}{required&&<span style={{color:'#dc2626'}}> *</span>}</label>
      <input type={type} value={form[k]||''} onChange={e=>setForm({...form,[k]:e.target.value})} placeholder={ph}
        style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box'}}/>
    </div>
  );
  const S = ({label,k,opts,required=false}) => (
    <div>
      <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>{label}{required&&<span style={{color:'#dc2626'}}> *</span>}</label>
      <select value={form[k]||''} onChange={e=>setForm({...form,[k]:e.target.value})}
        style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13}}>
        <option value="">-- Sélectionner --</option>
        {opts.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
    </div>
  );

  const STATUT_EMP = {
    actif:{bg:'#dcfce7',tx:'#15803d'}, conge:{bg:'#dbeafe',tx:'#1d4ed8'},
    suspendu:{bg:'#fef3c7',tx:'#92400e'}, demissionne:{bg:'#fee2e2',tx:'#dc2626'},
    licencie:{bg:'#fee2e2',tx:'#dc2626'}, retraite:{bg:'#f3f4f6',tx:'#6b7280'}
  };
  const STATUT_CONGE = {
    en_attente:{bg:'#fef3c7',tx:'#92400e'}, approuve:{bg:'#dcfce7',tx:'#15803d'},
    refuse:{bg:'#fee2e2',tx:'#dc2626'}, annule:{bg:'#f3f4f6',tx:'#6b7280'}
  };

  return (
    <div>
      {/* Navigation */}
      <div style={{display:'flex',gap:0,marginBottom:20,borderBottom:'2px solid #e5e7eb',overflowX:'auto'}}>
        {[
          {id:'dashboard',label:'📊 Tableau de bord'},
          {id:'employes',label:'👥 Employés'},
          {id:'contrats',label:'📋 Contrats'},
          {id:'conges',label:'🏖 Congés'},
          {id:'paie',label:'💰 Paie'},
        ].map(o=>(
          <button key={o.id} onClick={()=>chargerOnglet(o.id)} style={{
            padding:'10px 18px',border:'none',background:'none',cursor:'pointer',
            fontSize:12,whiteSpace:'nowrap',
            fontWeight:onglet===o.id?700:400,
            color:onglet===o.id?'#0891b2':'#6b7280',
            borderBottom:onglet===o.id?'3px solid #0891b2':'3px solid transparent',
          }}>{o.label}</button>
        ))}
      </div>

      {/* ══ DASHBOARD ══ */}
      {onglet==='dashboard' && (
        <div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12,marginBottom:24}}>
            {[
              {icon:'👥',label:'Employés actifs',value:dashboard.nb_employes||0,color:'#0891b2',bg:'#e0f2fe'},
              {icon:'♂',label:'Hommes',value:dashboard.nb_hommes||0,color:'#1d4ed8',bg:'#dbeafe'},
              {icon:'♀',label:'Femmes',value:dashboard.nb_femmes||0,color:'#9d174d',bg:'#fce7f3'},
              {icon:'📋',label:'CDI',value:dashboard.nb_cdi||0,color:'#15803d',bg:'#dcfce7'},
              {icon:'⏳',label:'CDD',value:dashboard.nb_cdd||0,color:'#92400e',bg:'#fef3c7'},
              {icon:'🏖',label:'Congés en attente',value:dashboard.conges_en_attente||0,color:dashboard.conges_en_attente>0?'#d97706':'#15803d',bg:dashboard.conges_en_attente>0?'#fef3c7':'#dcfce7'},
              {icon:'⚠',label:'Contrats expirant',value:dashboard.contrats_expiration||0,color:dashboard.contrats_expiration>0?'#dc2626':'#15803d',bg:dashboard.contrats_expiration>0?'#fee2e2':'#dcfce7'},
              {icon:'💰',label:'Masse salariale mois',value:`${parseFloat(dashboard.masse_salariale_mois||0).toLocaleString('fr-FR')} FCFA`,color:'#0891b2',bg:'#e0f2fe'},
            ].map(k=>(
              <AnimatedCard key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
                <span className="naido-pastille" style={{background:k.bg}}>{k.icon}</span>
                <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginTop:10}}>{k.label}</div>
                <div style={{fontSize:k.label.includes('salariale')?15:26,fontWeight:800,color:k.color,marginTop:4,fontVariantNumeric:'tabular-nums'}}>{typeof k.value==='string'?k.value:<AnimatedCounter valeur={Number(k.value)||0}/>}</div>
              </AnimatedCard>
            ))}
          </div>
          <div style={{display:'flex',gap:12,justifyContent:'center',flexWrap:'wrap'}}>
            {[
              {label:'+ Nouvel employé',color:'#0891b2',action:()=>ouvrir('employe',{statut:'actif'})},
              {label:'+ Nouveau poste',color:'#6d28d9',action:()=>ouvrir('poste',{})},
              {label:'+ Demande congé',color:'#15803d',action:()=>ouvrir('conge',{type_conge:'annuel'})},
              {label:'+ Générer bulletin',color:'#92400e',action:()=>ouvrir('bulletin',{})},
            ].map(b=>(
              <button key={b.label} onClick={b.action}
                style={{background:b.color,color:'#fff',border:'none',padding:'10px 20px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
                {b.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ══ EMPLOYÉS ══ */}
      {onglet==='employes' && (
        <div>
          <div style={{display:'flex',gap:10,marginBottom:16,alignItems:'center'}}>
            <input value={search} onChange={e=>{setSearch(e.target.value);}} onKeyDown={e=>e.key==='Enter'&&chargerOnglet('employes')}
              placeholder="🔍 Nom, prénom, matricule..."
              style={{flex:1,border:'1px solid #d1d5db',borderRadius:8,padding:'9px 14px',fontSize:13}}/>
            <button onClick={()=>chargerOnglet('employes')} style={{background:'#f3f4f6',border:'1px solid #d1d5db',padding:'9px 14px',borderRadius:8,cursor:'pointer'}}>🔍</button>
            <button onClick={()=>ouvrir('employe',{statut:'actif',nationalite:'Ivoirienne'})}
              style={{background:'#0891b2',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
              + Nouvel employé
            </button>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:12,marginBottom:14}}>
            {[
              {label:'Employés',value:employes.length,icone:'👥',fond:'#e0f2fe',couleur:'#0891b2'},
              {label:'Actifs',value:employes.filter(e=>e.statut==='actif').length,icone:'✅',fond:'#dcfce7',couleur:'#15803d'},
              {label:'En congé',value:employes.filter(e=>e.statut==='conge').length,icone:'🏖',fond:'#dbeafe',couleur:'#1d4ed8'},
              {label:'Suspendus / sortis',value:employes.filter(e=>['suspendu','demissionne','licencie','retraite'].includes(e.statut)).length,icone:'⏸',fond:'#fef3c7',couleur:'#92400e'},
            ].map(k=>(
              <AnimatedCard key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
                <span className="naido-pastille" style={{background:k.fond}}>{k.icone}</span>
                <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginTop:10}}>{k.label}</div>
                <div style={{fontSize:28,fontWeight:800,color:k.couleur,marginTop:4,letterSpacing:'-.03em',fontVariantNumeric:'tabular-nums'}}><AnimatedCounter valeur={k.value}/></div>
              </AnimatedCard>
            ))}
          </div>
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:700}}>
              <thead>
                <tr style={{background:'#e0f2fe'}}>
                  {['Matricule','Nom Prénom','Poste','Département','Atelier','Contrat','Ancienneté','Statut','Actions'].map(h=>(
                    <th key={h} style={{padding:'10px 14px',textAlign:'left',fontWeight:700,color:'#0891b2',borderBottom:'2px solid #bae6fd',whiteSpace:'nowrap'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {employes.map((e,i)=>{
                  const sc=STATUT_EMP[e.statut]||{bg:'#f3f4f6',tx:'#374151'};
                  return (
                    <tr key={e.id} style={{borderBottom:'1px solid #e0f2fe',background:i%2===0?'#fff':'#f0f9ff'}}>
                      <td style={{padding:'9px 14px',fontFamily:'monospace',fontWeight:700,color:'#0891b2',fontSize:12}}>{e.matricule}</td>
                      <td style={{padding:'9px 14px',fontWeight:600}}>{e.nom} {e.prenom}</td>
                      <td style={{padding:'9px 14px',fontSize:12}}>{e.poste_libelle||'—'}</td>
                      <td style={{padding:'9px 14px',fontSize:11,color:'#6b7280'}}>{e.departement||'—'}</td>
                      <td style={{padding:'9px 14px',fontSize:11,color:'#6b7280'}}>{e.atelier_code||'—'}</td>
                      <td style={{padding:'9px 14px'}}>{e.type_contrat?<span style={{background:'#dbeafe',color:'#1d4ed8',padding:'2px 6px',borderRadius:20,fontSize:11,fontWeight:700}}>{e.type_contrat}</span>:'—'}</td>
                      <td style={{padding:'9px 14px',fontSize:12,color:'#6b7280'}}>{e.anciennete_ans!=null?`${e.anciennete_ans} an(s)`:'—'}</td>
                      <td style={{padding:'9px 14px'}}><span style={{background:sc.bg,color:sc.tx,padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>{e.statut}</span></td>
                      <td style={{padding:'9px 14px'}}>
                        <div style={{display:'flex',gap:5}}>
                          <button onClick={()=>ouvrir('employe',{...e})}
                            style={{background:'#fef3c7',color:'#92400e',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>✏</button>
                          <button onClick={()=>ouvrir('contrat',{employe_id:e.id,type_contrat:'CDI',salaire_base:e.salaire_base||''})}
                            style={{background:'#dbeafe',color:'#1d4ed8',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>📋</button>
                          <button onClick={()=>ouvrir('bulletin',{employe_id:e.id,salaire_base:e.salaire_base||'',prime_transport:e.prime_transport||'',prime_logement:e.prime_logement||''})}
                            style={{background:'#dcfce7',color:'#15803d',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>💰</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {employes.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>👥</div><p>Aucun employé — créez le premier</p></div>}
          </div>
        </div>
      )}

      {/* ══ CONTRATS ══ */}
      {onglet==='contrats' && (
        <div>
          <div style={{display:'flex',justifyContent:'flex-end',marginBottom:16}}>
            <button onClick={()=>ouvrir('contrat',{type_contrat:'CDI'})}
              style={{background:'#0891b2',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
              + Nouveau contrat
            </button>
          </div>
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:600}}>
              <thead>
                <tr style={{background:'#e0f2fe'}}>
                  {['Employé','Type','Début','Fin','Salaire base','Avantages','Statut'].map(h=>(
                    <th key={h} style={{padding:'10px 14px',textAlign:'left',fontWeight:700,color:'#0891b2',borderBottom:'2px solid #bae6fd'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {contrats.map((c,i)=>{
                  const finDate = c.date_fin ? new Date(c.date_fin) : null;
                  const joursRestants = finDate ? Math.ceil((finDate-new Date())/86400000) : null;
                  return (
                    <tr key={c.id} style={{borderBottom:'1px solid #e0f2fe',background:i%2===0?'#fff':'#f0f9ff'}}>
                      <td style={{padding:'9px 14px',fontWeight:600}}>{c.employe_nom}</td>
                      <td style={{padding:'9px 14px'}}><span style={{background:'#dbeafe',color:'#1d4ed8',padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>{c.type_contrat}</span></td>
                      <td style={{padding:'9px 14px',fontSize:12}}>{c.date_debut?new Date(c.date_debut).toLocaleDateString('fr-FR'):'—'}</td>
                      <td style={{padding:'9px 14px',fontSize:12,color:joursRestants!==null&&joursRestants<30?'#dc2626':'#374151',fontWeight:joursRestants!==null&&joursRestants<30?700:400}}>
                        {finDate?finDate.toLocaleDateString('fr-FR'):'Indéterminée'}
                        {joursRestants!==null&&joursRestants<30&&<span style={{fontSize:10,marginLeft:4}}>({joursRestants}j)</span>}
                      </td>
                      <td style={{padding:'9px 14px',fontWeight:700}}>{parseFloat(c.salaire_base||0).toLocaleString('fr-FR')} FCFA</td>
                      <td style={{padding:'9px 14px',fontSize:11,color:'#6b7280'}}>
                        {c.prime_transport>0?`Transport: ${c.prime_transport} `:''}
                        {c.prime_logement>0?`Logement: ${c.prime_logement}`:''}
                        {!c.prime_transport&&!c.prime_logement?'—':''}
                      </td>
                      <td style={{padding:'9px 14px'}}><span style={{background:c.statut==='actif'?'#dcfce7':'#fee2e2',color:c.statut==='actif'?'#15803d':'#dc2626',padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>{c.statut}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {contrats.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>📋</div><p>Aucun contrat</p></div>}
          </div>
        </div>
      )}

      {/* ══ CONGÉS ══ */}
      {onglet==='conges' && (
        <div>
          <div style={{display:'flex',justifyContent:'flex-end',marginBottom:16}}>
            <button onClick={()=>ouvrir('conge',{type_conge:'annuel'})}
              style={{background:'#0891b2',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
              + Demande de congé
            </button>
          </div>
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:600}}>
              <thead>
                <tr style={{background:'#e0f2fe'}}>
                  {['Employé','Type','Début','Fin','Jours','Motif','Statut','Actions'].map(h=>(
                    <th key={h} style={{padding:'10px 14px',textAlign:'left',fontWeight:700,color:'#0891b2',borderBottom:'2px solid #bae6fd'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {conges.map((c,i)=>{
                  const sc=STATUT_CONGE[c.statut]||{bg:'#f3f4f6',tx:'#374151'};
                  return (
                    <tr key={c.id} style={{borderBottom:'1px solid #e0f2fe',background:i%2===0?'#fff':'#f0f9ff'}}>
                      <td style={{padding:'9px 14px',fontWeight:600}}>{c.employe_nom}</td>
                      <td style={{padding:'9px 14px',fontSize:11}}>{c.type_conge}</td>
                      <td style={{padding:'9px 14px',fontSize:12}}>{new Date(c.date_debut).toLocaleDateString('fr-FR')}</td>
                      <td style={{padding:'9px 14px',fontSize:12}}>{new Date(c.date_fin).toLocaleDateString('fr-FR')}</td>
                      <td style={{padding:'9px 14px',textAlign:'center',fontWeight:700}}>{c.nb_jours}</td>
                      <td style={{padding:'9px 14px',fontSize:11,color:'#6b7280',maxWidth:150}}>{c.motif||'—'}</td>
                      <td style={{padding:'9px 14px'}}><span style={{background:sc.bg,color:sc.tx,padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>{c.statut}</span></td>
                      <td style={{padding:'9px 14px'}}>
                        {c.statut==='en_attente'&&(
                          <div style={{display:'flex',gap:4}}>
                            <button onClick={async()=>{await axios.put(`${API}/rh/conges/${c.id}/valider`,{statut:'approuve'});chargerOnglet('conges');toast.success('Congé approuvé');}}
                              style={{background:'#dcfce7',color:'#15803d',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>✓</button>
                            <button onClick={async()=>{await axios.put(`${API}/rh/conges/${c.id}/valider`,{statut:'refuse'});chargerOnglet('conges');toast.success('Congé refusé');}}
                              style={{background:'#fee2e2',color:'#dc2626',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>✗</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {conges.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>🏖</div><p>Aucune demande de congé</p></div>}
          </div>
        </div>
      )}

      {/* ══ PAIE ══ */}
      {onglet==='paie' && (
        <div>
          <div style={{display:'flex',justifyContent:'flex-end',marginBottom:16}}>
            <button onClick={()=>ouvrir('bulletin',{periode:new Date().toISOString().slice(0,7)+'-01'})}
              style={{background:'#0891b2',color:'#fff',border:'none',padding:'9px 20px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
              + Générer bulletin
            </button>
          </div>
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:700}}>
              <thead>
                <tr style={{background:'#e0f2fe'}}>
                  {['Employé','Période','Salaire brut','CNPS','ITS','Net à payer','Statut','Actions'].map(h=>(
                    <th key={h} style={{padding:'10px 14px',textAlign:'left',fontWeight:700,color:'#0891b2',borderBottom:'2px solid #bae6fd',whiteSpace:'nowrap'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bulletins.map((b,i)=>(
                  <tr key={b.id} style={{borderBottom:'1px solid #e0f2fe',background:i%2===0?'#fff':'#f0f9ff'}}>
                    <td style={{padding:'9px 14px',fontWeight:600}}>{b.employe_nom}</td>
                    <td style={{padding:'9px 14px',fontFamily:'monospace',fontSize:12}}>{b.periode?new Date(b.periode).toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):'—'}</td>
                    <td style={{padding:'9px 14px'}}>{parseFloat(b.salaire_brut||0).toLocaleString('fr-FR')} FCFA</td>
                    <td style={{padding:'9px 14px',color:'#dc2626'}}>{parseFloat(b.cotisation_cnps||0).toLocaleString('fr-FR')}</td>
                    <td style={{padding:'9px 14px',color:'#dc2626'}}>{parseFloat(b.impot_sur_salaire||0).toLocaleString('fr-FR')}</td>
                    <td style={{padding:'9px 14px',fontWeight:800,color:'#15803d',fontSize:14}}>{parseFloat(b.salaire_net||0).toLocaleString('fr-FR')} FCFA</td>
                    <td style={{padding:'9px 14px'}}><span style={{background:b.statut==='paye'?'#dcfce7':b.statut==='valide'?'#dbeafe':'#f3f4f6',color:b.statut==='paye'?'#15803d':b.statut==='valide'?'#1d4ed8':'#6b7280',padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:700}}>{b.statut}</span></td>
                    <td style={{padding:'9px 14px'}}>
                      <div style={{display:'flex',gap:4}}>
                        {b.statut==='brouillon'&&<button onClick={async()=>{await axios.put(`${API}/rh/bulletins/${b.id}/statut`,{statut:'valide'});chargerOnglet('paie');toast.success('Validé');}}
                          style={{background:'#dbeafe',color:'#1d4ed8',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>Valider</button>}
                        {b.statut==='valide'&&<button onClick={async()=>{await axios.put(`${API}/rh/bulletins/${b.id}/statut`,{statut:'paye'});chargerOnglet('paie');toast.success('Payé');}}
                          style={{background:'#dcfce7',color:'#15803d',border:'none',padding:'3px 8px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>Marquer payé</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {bulletins.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>💰</div><p>Aucun bulletin — générez les bulletins de paie</p></div>}
          </div>
        </div>
      )}

      {/* ══ ÉNERGIE / kWh ══ */}
      {onglet==='energie' && (
        <div>
          {/* KPIs énergie mois en cours */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:12,marginBottom:20}}>
            {[
              {icon:'⚡',label:'Consommation mois',value:`${parseFloat(energieDash.total_kwh||0).toLocaleString('fr-FR')} kWh`,color:'#1d4ed8',bg:'#dbeafe'},
              {icon:'💰',label:'Coût électricité',value:`${parseFloat(energieDash.cout_fcfa||0).toLocaleString('fr-FR')} FCFA`,color:'#15803d',bg:'#dcfce7'},
              {icon:'🏭',label:'Machines suivies',value:energieDash.nb_equipements||0,color:'#059669',bg:'#f0fdf4'},
              {icon:'📋',label:'Relevés saisis',value:energieDash.nb_releves||0,color:'#6d28d9',bg:'#f5f3ff'},
              {icon:'⏱',label:'Heures de marche',value:`${parseFloat(energieDash.total_heures||0).toLocaleString('fr-FR')} h`,color:'#92400e',bg:'#fef3c7'},
              {icon:'📊',label:'Tarif kWh',value:`${parseFloat(energieDash.tarif_kwh||105).toFixed(0)} FCFA`,color:'#374151',bg:'#f3f4f6'},
            ].map(k=>(
              <div key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
                <div style={{fontSize:11,color:'#6b7280',marginBottom:4}}>{k.icon} {k.label}</div>
                <div style={{fontSize:k.label.includes('Consommation')||k.label.includes('Coût')||k.label.includes('Heures')?13:24,fontWeight:800,color:k.color}}>{typeof k.value==='number'?<AnimatedCounter valeur={k.value}/>:k.value}</div>
              </div>
            ))}
          </div>

          {/* Top consommateurs */}
          {energieDash.top5_consommateurs?.length > 0 && (
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:20}}>
              <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:16}}>
                <div style={{fontWeight:700,color:'#1d4ed8',marginBottom:12,fontSize:13}}>🏆 Top consommateurs (mois)</div>
                {energieDash.top5_consommateurs.map((m,i)=>(
                  <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                    <span style={{fontSize:12,fontWeight:600}}>{m.code} — {m.designation}</span>
                    <span style={{fontWeight:800,color:'#1d4ed8',fontSize:13}}>{parseFloat(m.kwh||0).toLocaleString('fr-FR')} kWh</span>
                  </div>
                ))}
              </div>
              <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:16}}>
                <div style={{fontWeight:700,color:'#059669',marginBottom:12,fontSize:13}}>🏭 Par atelier (mois)</div>
                {(energieDash.par_atelier||[]).map((a,i)=>(
                  <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                    <span style={{fontSize:12,fontWeight:600}}>{a.atelier_code} — {a.atelier}</span>
                    <div style={{textAlign:'right'}}>
                      <div style={{fontWeight:800,color:'#059669',fontSize:13}}>{parseFloat(a.kwh||0).toLocaleString('fr-FR')} kWh</div>
                      <div style={{fontSize:10,color:'#9ca3af'}}>{parseFloat(a.heures||0).toFixed(1)} h</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div style={{display:'flex',gap:10,marginBottom:16,alignItems:'center'}}>
            <button onClick={()=>ouvrir('releve',{shift:'journee',date_releve:new Date().toISOString().split('T')[0],index_debut:'0',index_fin:'0',heures_marche:'8'})}
              style={{background:'#059669',color:'#fff',border:'none',padding:'9px 18px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
              + Saisir relevé
            </button>
            <div style={{marginLeft:'auto',display:'flex',alignItems:'center',gap:8}}>
              <span style={{fontSize:12,color:'#9ca3af'}}>Tarif CIE :</span>
              {editTarif ? (
                <div style={{display:'flex',gap:6,alignItems:'center'}}>
                  <input type="number" value={newTarif} onChange={e=>setNewTarif(e.target.value)}
                    style={{width:80,border:'1px solid #bfdbfe',borderRadius:6,padding:'4px 8px',fontSize:13,fontWeight:700}}/>
                  <span style={{fontSize:11,color:'#6b7280'}}>FCFA/kWh</span>
                  <button onClick={async()=>{
                    await axios.put(`${API}/gmao/energie/parametres`,{tarif_kwh:parseFloat(newTarif)});
                    toast.success('Tarif mis à jour');setEditTarif(false);
                    const {data}=await axios.get(`${API}/gmao/energie/dashboard`);setEnergieDash(data);
                  }} style={{background:'#059669',color:'#fff',border:'none',padding:'4px 10px',borderRadius:6,cursor:'pointer',fontSize:11,fontWeight:700}}>✓</button>
                  <button onClick={()=>setEditTarif(false)} style={{background:'#f3f4f6',border:'none',padding:'4px 8px',borderRadius:6,cursor:'pointer',fontSize:11}}>✕</button>
                </div>
              ) : (
                <span onClick={()=>{setNewTarif(energieDash.tarif_kwh||105);setEditTarif(true);}}
                  style={{fontSize:13,fontWeight:700,color:'#1d4ed8',cursor:'pointer',textDecoration:'underline',textDecorationStyle:'dotted'}}>
                  {parseFloat(energieDash.tarif_kwh||105).toFixed(0)} FCFA/kWh ✏
                </span>
              )}
            </div>
          </div>

          {/* Tableau des relevés */}
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto',marginBottom:20}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:700}}>
              <thead>
                <tr style={{background:'#eff6ff'}}>
                  {['Date','Shift','Machine','Index début','Index fin','Consommation','Heures','Puissance moy.','Opérateur'].map(h=>(
                    <th key={h} style={{padding:'10px 12px',textAlign:'left',fontWeight:700,color:'#1d4ed8',borderBottom:'2px solid #bfdbfe',whiteSpace:'nowrap'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {releves.map((r,i)=>(
                  <tr key={r.id} style={{borderBottom:'1px solid #eff6ff',background:i%2===0?'#fff':'#f8fbff'}}>
                    <td style={{padding:'9px 12px',fontSize:12}}>{new Date(r.date_releve).toLocaleDateString('fr-FR')}</td>
                    <td style={{padding:'9px 12px'}}><span style={{background:'#dbeafe',color:'#1d4ed8',padding:'2px 6px',borderRadius:20,fontSize:10,fontWeight:700}}>{r.shift}</span></td>
                    <td style={{padding:'9px 12px',fontWeight:600,color:'#059669'}}>{r.eq_code} <span style={{color:'#9ca3af',fontWeight:400,fontSize:11}}>{r.eq_designation}</span></td>
                    <td style={{padding:'9px 12px',fontFamily:'monospace'}}>{parseFloat(r.index_debut||0).toLocaleString('fr-FR')}</td>
                    <td style={{padding:'9px 12px',fontFamily:'monospace'}}>{parseFloat(r.index_fin||0).toLocaleString('fr-FR')}</td>
                    <td style={{padding:'9px 12px',fontWeight:800,color:'#1d4ed8',fontSize:14}}>{parseFloat(r.consommation_kwh||0).toLocaleString('fr-FR')} kWh</td>
                    <td style={{padding:'9px 12px'}}>{parseFloat(r.heures_marche||0).toFixed(1)} h</td>
                    <td style={{padding:'9px 12px',color:'#6b7280'}}>{r.puissance_moyenne_kw?`${parseFloat(r.puissance_moyenne_kw).toFixed(2)} kW`:'—'}</td>
                    <td style={{padding:'9px 12px',fontSize:11,color:'#6b7280'}}>{r.operateur_nom||'—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {releves.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>💡</div><p>Aucun relevé — commencez la saisie quotidienne</p></div>}
          </div>

          {/* Historique mensuel */}
          {consoMensuelle.length > 0 && (
            <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
              <div style={{padding:'14px 16px',fontWeight:700,color:'#1d4ed8',borderBottom:'1px solid #e5e7eb'}}>📅 Historique mensuel par machine</div>
              <table style={{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:600}}>
                <thead>
                  <tr style={{background:'#eff6ff'}}>
                    {['Mois','Machine','Atelier','kWh total','Heures','P. moy. kW','Coût FCFA'].map(h=>(
                      <th key={h} style={{padding:'8px 12px',textAlign:'left',fontWeight:700,color:'#1d4ed8',borderBottom:'1px solid #bfdbfe'}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {consoMensuelle.slice(0,20).map((c,i)=>(
                    <tr key={i} style={{borderBottom:'1px solid #eff6ff',background:i%2===0?'#fff':'#f8fbff'}}>
                      <td style={{padding:'8px 12px',fontWeight:600}}>{new Date(c.mois).toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}</td>
                      <td style={{padding:'8px 12px',color:'#059669',fontWeight:600}}>{c.equipement_code}</td>
                      <td style={{padding:'8px 12px',color:'#6b7280'}}>{c.atelier||'—'}</td>
                      <td style={{padding:'8px 12px',fontWeight:800,color:'#1d4ed8'}}>{parseFloat(c.total_kwh||0).toLocaleString('fr-FR')}</td>
                      <td style={{padding:'8px 12px'}}>{parseFloat(c.total_heures||0).toFixed(1)}</td>
                      <td style={{padding:'8px 12px'}}>{parseFloat(c.puissance_moyenne_kw||0).toFixed(2)}</td>
                      <td style={{padding:'8px 12px',fontWeight:700,color:'#15803d'}}>{parseFloat(c.cout_fcfa||0).toLocaleString('fr-FR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ══ FORMULAIRES ══ */}
      {showForm && (
        <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'rgba(0,0,0,0.5)',zIndex:1000,display:'flex',alignItems:'flex-start',justifyContent:'center',paddingTop:60,overflowY:'auto'}}>
          <div style={{background:'#fff',borderRadius:14,width:'95%',maxWidth:700,padding:24,maxHeight:'85vh',overflowY:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:20}}>
              <h3 style={{margin:0,color:'#0891b2',fontSize:16,fontWeight:800}}>
                {formType==='employe'?'👤 Fiche Employé':formType==='contrat'?'📋 Contrat':formType==='conge'?'🏖 Congé':formType==='bulletin'?'💰 Bulletin de paie':'📌 Poste'}
              </h3>
              <button onClick={()=>setShowForm(false)} style={{background:'none',border:'none',fontSize:20,cursor:'pointer',color:'#9ca3af'}}>✕</button>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12,marginBottom:16}}>

              {formType==='employe' && <>
                <F label="Nom *" k="nom" ph="NOM" required/>
                <F label="Prénom *" k="prenom" ph="Prénom" required/>
                <F label="Date naissance" k="date_naissance" type="date"/>
                <F label="Lieu naissance" k="lieu_naissance" ph="Abidjan"/>
                <S label="Sexe" k="sexe" opts={[{v:'M',l:'Masculin'},{v:'F',l:'Féminin'}]}/>
                <S label="Situation familiale" k="situation_familiale" opts={[{v:'celibataire',l:'Célibataire'},{v:'marie',l:'Marié(e)'},{v:'divorce',l:'Divorcé(e)'},{v:'veuf',l:'Veuf/Veuve'}]}/>
                <F label="Nb enfants" k="nb_enfants" type="number" ph="0"/>
                <F label="Téléphone" k="telephone" ph="+225..."/>
                <F label="Email" k="email" type="email" ph="email@nai.ci"/>
                <S label="Poste" k="poste_id" opts={postes.map(p=>({v:String(p.id),l:`${p.intitule} — ${p.departement||''}`.trim()}))}/>
                <S label="Atelier" k="atelier_id" opts={ateliers.map(a=>({v:String(a.id),l:`${a.code} — ${a.libelle}`}))}/>
                <F label="Date embauche" k="date_embauche" type="date"/>
                <S label="Statut" k="statut" opts={[{v:'actif',l:'Actif'},{v:'conge',l:'En congé'},{v:'suspendu',l:'Suspendu'},{v:'demissionne',l:'Démissionné'},{v:'licencie',l:'Licencié'},{v:'retraite',l:'Retraite'}]}/>
                <F label="N° CNI" k="num_cni" ph="CI-..."/>
                <F label="N° CNPS" k="num_cnps" ph="CNPS-..."/>
                <div style={{gridColumn:'1/-1'}}><F label="Adresse" k="adresse" ph="Quartier, Commune..."/></div>
              </>}

              {formType==='contrat' && <>
                <S label="Employé *" k="employe_id" required opts={employes.map(e=>({v:e.id,l:`${e.matricule} — ${e.nom} ${e.prenom}`}))}/>
                <S label="Type contrat *" k="type_contrat" required opts={[{v:'CDI',l:'CDI'},{v:'CDD',l:'CDD'},{v:'Stage',l:'Stage'},{v:'Apprentissage',l:'Apprentissage'},{v:'Interim',l:'Intérim'},{v:'Prestation',l:'Prestation'}]}/>
                <F label="Date début *" k="date_debut" type="date" required/>
                <F label="Date fin" k="date_fin" type="date"/>
                <F label="Salaire base (FCFA)" k="salaire_base" type="number" ph="0"/>
                <S label="Temps de travail" k="temps_travail" opts={[{v:'plein',l:'Temps plein'},{v:'partiel',l:'Temps partiel'},{v:'mi_temps',l:'Mi-temps'}]}/>
                <F label="Prime transport (FCFA)" k="prime_transport" type="number" ph="0"/>
                <F label="Prime logement (FCFA)" k="prime_logement" type="number" ph="0"/>
                <F label="Période d'essai (mois)" k="periode_essai_mois" type="number" ph="0"/>
              </>}

              {formType==='conge' && <>
                <S label="Employé *" k="employe_id" required opts={employes.map(e=>({v:e.id,l:`${e.matricule} — ${e.nom} ${e.prenom}`}))}/>
                <S label="Type congé" k="type_conge" opts={[{v:'annuel',l:'Congé annuel'},{v:'maladie',l:'Maladie'},{v:'maternite',l:'Maternité'},{v:'paternite',l:'Paternité'},{v:'sans_solde',l:'Sans solde'},{v:'exceptionnel',l:'Exceptionnel'},{v:'recuperation',l:'Récupération'}]}/>
                <F label="Date début *" k="date_debut" type="date" required/>
                <F label="Date fin *" k="date_fin" type="date" required/>
                <div style={{gridColumn:'1/-1'}}><F label="Motif" k="motif" ph="Motif de la demande..."/></div>
              </>}

              {formType==='bulletin' && <>
                <S label="Employé *" k="employe_id" required opts={employes.map(e=>({v:e.id,l:`${e.matricule} — ${e.nom} ${e.prenom}`}))}/>
                <F label="Période *" k="periode" type="date" ph="2026-04-01" required/>
                <F label="Salaire base (FCFA)" k="salaire_base" type="number" ph="0"/>
                <F label="Prime transport" k="prime_transport" type="number" ph="0"/>
                <F label="Prime logement" k="prime_logement" type="number" ph="0"/>
                <F label="Prime performance" k="prime_performance" type="number" ph="0"/>
                <F label="Heures supp." k="heures_supp" type="number" ph="0"/>
                <F label="Taux heure supp." k="taux_heures_supp" type="number" ph="0"/>
                <F label="Autres retenues" k="autres_retenues" type="number" ph="0"/>
                <div style={{gridColumn:'1/-1',background:'#f0f9ff',borderRadius:8,padding:12,fontSize:12,color:'#0891b2'}}>
                  💡 Les cotisations CNPS (6.3%) et l'ITS seront calculés automatiquement selon la législation ivoirienne.
                </div>
              </>}

              {formType==='poste' && <>
                <F label="Code *" k="code" ph="RH-001" required/>
                <F label="Intitulé *" k="intitule" ph="Responsable Production" required/>
                <F label="Département" k="departement" ph="Production, RH, Finance..."/>
                <F label="Niveau" k="niveau" ph="Cadre, Agent de maîtrise..."/>
                <div style={{gridColumn:'1/-1'}}><F label="Description" k="description" ph="Description du poste..."/></div>
              </>}

            </div>
            <div style={{display:'flex',gap:10,paddingTop:16,borderTop:'1px solid #f3f4f6'}}>
              <button onClick={sauvegarder}
                style={{background:'#0891b2',color:'#fff',border:'none',padding:'12px 32px',borderRadius:10,cursor:'pointer',fontWeight:800,fontSize:14}}>
                ✓ Enregistrer
              </button>
              <button onClick={()=>setShowForm(false)}
                style={{background:'#f3f4f6',border:'none',padding:'12px 20px',borderRadius:10,cursor:'pointer'}}>
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// MODULE GMAO
// ══════════════════════════════════════════════════════════════
// Module GMAO : vue V2 par défaut, gestion avancée (classique) pour tous les onglets
function GMAOModule() {
  const [avance, setAvance] = useState(false);
  if (interfaceV2Active() && !avance) return <GmaoV2 onAvance={() => setAvance(true)} />;
  return (
    <div>
      {interfaceV2Active() && (
        <button type="button" onClick={() => setAvance(false)}
          style={{ marginBottom: 12, padding: '8px 14px', border: '1px solid #cfe0ea', borderRadius: 999, background: '#fff', color: '#17415d', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          ← Retour
        </button>
      )}
      <GMAO />
    </div>
  );
}

function GMAO() {
  const [onglet, setOnglet] = useState('dashboard');
  const [dashboard, setDashboard] = useState({});
  const [equipements, setEquipements] = useState([]);
  const [ots, setOts] = useState([]);
  const [plans, setPlans] = useState([]);
  const [pieces, setPieces] = useState([]);
  const [pannes, setPannes] = useState([]);
  const [energieDash, setEnergieDash] = useState({});
  const [releves, setReleves] = useState([]);
  const [consoMensuelle, setConsoMensuelle] = useState([]);
  const [editTarif, setEditTarif] = useState(false);
  const [newTarif, setNewTarif] = useState(105);
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [ateliers, setAteliers] = useState([]);
  const [fournisseurs, setFournisseurs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState('');
  const [form, setForm] = useState({});
  const [detail, setDetail] = useState(null);
  const [filtreStatut, setFiltreStatut] = useState('');
  const [search, setSearch] = useState('');

  const charger = async () => {
    try { const {data}=await axios.get(`${API}/gmao/dashboard`); setDashboard(data); } catch {}
    try { const {data}=await axios.get(`${API}/users`); setUtilisateurs(data); } catch {}
    try { const {data}=await axios.get(`${API}/ateliers`); setAteliers(data); } catch {}
    try { const {data}=await axios.get(`${API}/fournisseurs`); setFournisseurs(data); } catch {}
  };

  const chargerOnglet = async (tab) => {
    setOnglet(tab); setDetail(null);
    try {
      if (tab==='equipements') { const {data}=await axios.get(`${API}/gmao/equipements${filtreStatut?`?statut=${filtreStatut}`:''}`); setEquipements(data); }
      else if (tab==='ots') { const {data}=await axios.get(`${API}/gmao/ots${filtreStatut?`?statut=${filtreStatut}`:''}`); setOts(data); }
      else if (tab==='plans') { const {data}=await axios.get(`${API}/gmao/plans`); setPlans(data); }
      else if (tab==='pieces') { const {data}=await axios.get(`${API}/gmao/pieces`); setPieces(data); }
      else if (tab==='pannes') { const {data}=await axios.get(`${API}/gmao/pannes`); setPannes(data); }
      else if (tab==='energie') {
        const [d1,d2,d3] = await Promise.all([
          axios.get(`${API}/gmao/energie/dashboard`),
          axios.get(`${API}/gmao/energie/releves`),
          axios.get(`${API}/gmao/energie/mensuel`),
        ]);
        setEnergieDash(d1.data); setReleves(d2.data); setConsoMensuelle(d3.data);
      }
    } catch(e) { toast.error('Erreur: '+e.message); }
  };

  useEffect(() => { charger(); chargerOnglet('dashboard'); }, []);

  const ouvrir = (type, data={}) => { setFormType(type); setForm({...data}); setShowForm(true); };

  const sauvegarder = async () => {
    try {
      const urls = { equipement:'/gmao/equipements', ot:'/gmao/ots', plan:'/gmao/plans', piece:'/gmao/pieces', releve:'/gmao/energie/releves' };
      const url = urls[formType];
      if (!url) return;
      if (form.id) await axios.put(`${API}${url}/${form.id}`, form);
      else await axios.post(`${API}${url}`, form);
      toast.success('Enregistré ✓');
      setShowForm(false);
      const tabs = { equipement:'equipements', ot:'ots', plan:'plans', piece:'pieces', releve:'energie' };
      chargerOnglet(tabs[formType]);
      charger();
    } catch(e) { toast.error(e.response?.data?.detail||e.response?.data?.error||'Erreur'); }
  };

  // Maintenance rattachee a l'OF : rattacher une intervention, demander une piece
  const rattacherOT = async (ot) => {
    try {
      const { data: ofs } = await axios.get(`${API}/achat/ofs-ouverts`);
      const saisie = (await saisir("Numéro de l'OF auquel rattacher cette intervention (ex. OF-2026-1006) :"));
      if (!saisie || !saisie.trim()) return;
      const of = (Array.isArray(ofs) ? ofs : []).find(o => o.numero_of === saisie.trim());
      if (!of) return window.alert('OF introuvable parmi les OF ouverts');
      await axios.put(`${API}/couts-of/ordres-travail/${ot.id}/rattacher`, { of_id: of.id });
      window.alert(`Intervention rattachée à ${of.numero_of}`);
      window.location.reload();
    } catch (e) { window.alert(e.response?.data?.error || 'Erreur de rattachement'); }
  };
  const demanderPieceOT = async (ot) => {
    const designation = (await saisir('Pièce ou prestation à demander :'));
    if (!designation || !designation.trim()) return;
    const quantite = (await saisir('Quantité :', '1'));
    if (!quantite || !(parseFloat(quantite) > 0)) return;
    try {
      await axios.post(`${API}/couts-of/ordres-travail/${ot.id}/demande-achat`, { lignes: [{ designation: designation.trim(), quantite_demandee: parseFloat(quantite) }] });
      window.alert("Demande d'achat créée : elle est au service achat, rattachée à l'OF ou aux frais de maintenance.");
    } catch (e) { window.alert(e.response?.data?.error || 'Erreur de demande'); }
  };

  const changerStatutOT = async (ot, newStatut) => {
    try {
      await axios.put(`${API}/gmao/ots/${ot.id}`, {...ot, statut:newStatut});
      toast.success(`OT ${newStatut}`);
      chargerOnglet('ots');
      charger();
    } catch(e) { toast.error('Erreur'); }
  };

  const genererOT = async (planId) => {
    try {
      await axios.post(`${API}/gmao/plans/${planId}/generer-ot`);
      toast.success('OT généré depuis le plan ✓');
      chargerOnglet('ots');
    } catch(e) { toast.error(e.response?.data?.detail||'Erreur'); }
  };

  const PRIORITE_COLORS = {
    urgente:{bg:'#fee2e2',tx:'#dc2626'},
    haute:{bg:'#fed7aa',tx:'#c2410c'},
    normale:{bg:'#fef3c7',tx:'#92400e'},
    basse:{bg:'#f3f4f6',tx:'#6b7280'},
  };
  const STATUT_OT = {
    ouvert:{bg:'#fef3c7',tx:'#92400e'},
    planifie:{bg:'#dbeafe',tx:'#1d4ed8'},
    en_cours:{bg:'#dcfce7',tx:'#15803d'},
    en_attente_pieces:{bg:'#fee2e2',tx:'#dc2626'},
    termine:{bg:'#f3f4f6',tx:'#6b7280'},
    annule:{bg:'#f3f4f6',tx:'#9ca3af'},
  };
  const STATUT_EQ = {
    en_service:{bg:'#dcfce7',tx:'#15803d'},
    en_panne:{bg:'#fee2e2',tx:'#dc2626'},
    en_maintenance:{bg:'#fef3c7',tx:'#92400e'},
    hors_service:{bg:'#f3f4f6',tx:'#6b7280'},
    reforme:{bg:'#f3f4f6',tx:'#9ca3af'},
  };
  const CRITICITE_COLORS = {
    critique:{bg:'#fee2e2',tx:'#dc2626'},
    importante:{bg:'#fed7aa',tx:'#c2410c'},
    normale:{bg:'#dbeafe',tx:'#1d4ed8'},
    faible:{bg:'#f3f4f6',tx:'#6b7280'},
  };

  const F = ({label,k,type='text',ph='',required=false}) => (
    <div>
      <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>{label}{required&&<span style={{color:'#dc2626'}}> *</span>}</label>
      <input type={type} value={form[k]||''} onChange={e=>setForm({...form,[k]:e.target.value})} placeholder={ph}
        style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box'}}/>
    </div>
  );
  const S = ({label,k,opts,required=false}) => (
    <div>
      <label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>{label}{required&&<span style={{color:'#dc2626'}}> *</span>}</label>
      <select value={form[k]||''} onChange={e=>setForm({...form,[k]:e.target.value})}
        style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13}}>
        <option value="">-- Sélectionner --</option>
        {opts.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
    </div>
  );

  const ONGLETS = [
    {id:'dashboard',label:'📊 Tableau de bord'},
    {id:'equipements',label:'🏭 Équipements'},
    {id:'ots',label:'🔧 Ordres de travail'},
    {id:'plans',label:'📅 Maintenance préventive'},
    {id:'pieces',label:'🔩 Pièces détachées'},
    {id:'pannes',label:'⚡ Historique pannes'},
    {id:'energie',label:'💡 Énergie / kWh'},
  ];

  return (
    <div>
      <div style={{display:'flex',gap:0,marginBottom:20,borderBottom:'2px solid #e5e7eb',overflowX:'auto'}}>
        {ONGLETS.map(o=>(
          <button key={o.id} onClick={()=>chargerOnglet(o.id)} style={{
            padding:'10px 16px',border:'none',background:'none',cursor:'pointer',
            fontSize:12,whiteSpace:'nowrap',
            fontWeight:onglet===o.id?700:400,
            color:onglet===o.id?'#059669':'#6b7280',
            borderBottom:onglet===o.id?'3px solid #059669':'3px solid transparent',
          }}>{o.label}</button>
        ))}
      </div>

      {/* ══ DASHBOARD ══ */}
      {onglet==='dashboard' && (
        <div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12,marginBottom:24}}>
            {[
              {icon:'✅',label:'En service',value:dashboard.equipements_en_service||0,color:'#15803d',bg:'#dcfce7'},
              {icon:'🔴',label:'En panne',value:dashboard.equipements_en_panne||0,color:'#dc2626',bg:'#fee2e2'},
              {icon:'🔧',label:'En maintenance',value:dashboard.equipements_maintenance||0,color:'#d97706',bg:'#fef3c7'},
              {icon:'📋',label:'OT ouverts',value:dashboard.ot_ouverts||0,color:'#1d4ed8',bg:'#dbeafe'},
              {icon:'🚨',label:'OT urgents',value:dashboard.ot_urgents||0,color:'#dc2626',bg:'#fee2e2'},
              {icon:'⏳',label:'Attente pièces',value:dashboard.ot_attente_pieces||0,color:'#d97706',bg:'#fef3c7'},
              {icon:'📅',label:'MP à planifier',value:dashboard.maintenances_a_planifier||0,color:dashboard.maintenances_a_planifier>0?'#d97706':'#15803d',bg:dashboard.maintenances_a_planifier>0?'#fef3c7':'#dcfce7'},
              {icon:'🔩',label:'Pièces en alerte',value:dashboard.pieces_en_alerte||0,color:dashboard.pieces_en_alerte>0?'#dc2626':'#15803d',bg:dashboard.pieces_en_alerte>0?'#fee2e2':'#dcfce7'},
            ].map(k=>(
              <AnimatedCard key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
                <span className="naido-pastille" style={{background:k.bg}}>{k.icon}</span>
                <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginTop:10}}>{k.label}</div>
                <div style={{fontSize:26,fontWeight:800,color:k.color,marginTop:4,fontVariantNumeric:'tabular-nums'}}><AnimatedCounter valeur={Number(k.value)||0}/></div>
              </AnimatedCard>
            ))}
          </div>
          <div style={{background:'#f0fdf4',borderRadius:12,padding:16,marginBottom:16,border:'1px solid #bbf7d0'}}>
            <div style={{fontWeight:700,color:'#059669',marginBottom:8,fontSize:13}}>💰 Coût maintenance année en cours</div>
            <div style={{fontSize:28,fontWeight:800,color:'#059669'}}>{parseFloat(dashboard.cout_maintenance_annee||0).toLocaleString('fr-FR')} FCFA</div>
          </div>
          <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
            {[
              {label:'+ Nouvel équipement',action:()=>ouvrir('equipement',{statut:'en_service',criticite:'normale',type_equipement:'machine'})},
              {label:'🚨 Déclarer une panne',action:()=>ouvrir('ot',{type_ot:'urgence',priorite:'urgente',arret_machine:true})},
              {label:'+ Ordre de travail',action:()=>ouvrir('ot',{type_ot:'curatif',priorite:'normale'})},
              {label:'+ Plan maintenance',action:()=>ouvrir('plan',{periodicite_type:'jours',periodicite_valeur:30})},
            ].map(b=>(
              <button key={b.label} onClick={b.action}
                style={{background:'#059669',color:'#fff',border:'none',padding:'10px 18px',borderRadius:8,cursor:'pointer',fontWeight:700,fontSize:13}}>
                {b.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ══ ÉQUIPEMENTS ══ */}
      {onglet==='equipements' && (
        <div>
          <div style={{display:'flex',gap:8,marginBottom:16,flexWrap:'wrap',alignItems:'center'}}>
            <div style={{display:'flex',gap:0}}>
              {['','en_service','en_panne','en_maintenance','hors_service'].map(s=>(
                <button key={s} onClick={()=>{setFiltreStatut(s);setTimeout(()=>chargerOnglet('equipements'),50);}} style={{
                  padding:'7px 12px',border:'1px solid #e5e7eb',
                  background:filtreStatut===s?'#059669':'#fff',
                  color:filtreStatut===s?'#fff':'#6b7280',
                  cursor:'pointer',fontSize:11,fontWeight:filtreStatut===s?700:400,
                  borderRadius:s===''?'8px 0 0 8px':s==='hors_service'?'0 8px 8px 0':'0'
                }}>{s||'Tous'}</button>
              ))}
            </div>
            <button onClick={()=>ouvrir('equipement',{statut:'en_service',criticite:'normale',type_equipement:'machine'})}
              style={{background:'#059669',color:'#fff',border:'none',padding:'9px 18px',borderRadius:8,cursor:'pointer',fontWeight:700,marginLeft:'auto'}}>
              + Nouvel équipement
            </button>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:12}}>
            {equipements.map(eq=>{
              const sc=STATUT_EQ[eq.statut]||{bg:'#f3f4f6',tx:'#374151'};
              const cc=CRITICITE_COLORS[eq.criticite]||{bg:'#f3f4f6',tx:'#374151'};
              const maintenanceDate = eq.prochaine_maintenance ? new Date(eq.prochaine_maintenance) : null;
              const joursMP = maintenanceDate ? Math.ceil((maintenanceDate-new Date())/86400000) : null;
              return (
                <div key={eq.id} style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:16,cursor:'pointer',borderTop:`3px solid ${cc.tx}`}}
                  onClick={()=>setDetail(detail?.id===eq.id?null:eq)}>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:8}}>
                    <div>
                      <span style={{fontFamily:'monospace',fontWeight:800,color:'#059669',fontSize:13}}>{eq.code}</span>
                      <div style={{fontWeight:600,fontSize:14,marginTop:2}}>{eq.designation}</div>
                      <div style={{fontSize:11,color:'#9ca3af'}}>{eq.marque||''} {eq.modele||''}</div>
                    </div>
                    <div style={{display:'flex',flexDirection:'column',gap:4,alignItems:'flex-end'}}>
                      <span style={{background:sc.bg,color:sc.tx,padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>{eq.statut}</span>
                      <span style={{background:cc.bg,color:cc.tx,padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>{eq.criticite}</span>
                    </div>
                  </div>
                  <div style={{display:'flex',gap:12,fontSize:11,color:'#6b7280',marginBottom:8}}>
                    <span>🏭 {eq.atelier_libelle||'—'}</span>
                    <span>📍 {eq.localisation||'—'}</span>
                  </div>
                  <div style={{display:'flex',gap:8,fontSize:11}}>
                    <span style={{background:'#f3f4f6',padding:'2px 6px',borderRadius:20}}>🔧 {eq.ot_en_cours||0} OT</span>
                    <span style={{background:'#f3f4f6',padding:'2px 6px',borderRadius:20}}>⚡ {eq.nb_pannes_total||0} pannes</span>
                    {joursMP!==null&&<span style={{background:joursMP<7?'#fee2e2':joursMP<30?'#fef3c7':'#dcfce7',color:joursMP<7?'#dc2626':joursMP<30?'#92400e':'#15803d',padding:'2px 6px',borderRadius:20,fontWeight:700}}>
                      MP: {joursMP}j
                    </span>}
                  </div>
                  {detail?.id===eq.id&&(
                    <div style={{marginTop:12,paddingTop:12,borderTop:'1px solid #f3f4f6'}}>
                      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6,marginBottom:10,fontSize:11}}>
                        {[['N° série',eq.numero_serie],['Type',eq.type_equipement],['Mise en service',eq.date_mise_en_service?new Date(eq.date_mise_en_service).toLocaleDateString('fr-FR'):'—'],['Garantie',eq.date_fin_garantie?new Date(eq.date_fin_garantie).toLocaleDateString('fr-FR'):'—'],['Compteur',`${eq.compteur_heures||0}h`],['Valeur',`${parseFloat(eq.valeur_acquisition||0).toLocaleString('fr-FR')} FCFA`]].map(([l,v])=>v&&(
                          <div key={l} style={{background:'#f8fdf9',borderRadius:6,padding:'6px 8px'}}>
                            <div style={{color:'#9ca3af',fontSize:10}}>{l}</div>
                            <div style={{fontWeight:600,color:'#059669'}}>{v}</div>
                          </div>
                        ))}
                      </div>
                      <div style={{display:'flex',gap:6}}>
                        <button onClick={e=>{e.stopPropagation();ouvrir('equipement',{...eq});}}
                          style={{background:'#fef3c7',color:'#92400e',border:'none',padding:'5px 10px',borderRadius:6,cursor:'pointer',fontSize:11,fontWeight:600}}>✏ Modifier</button>
                        <button onClick={e=>{e.stopPropagation();ouvrir('ot',{equipement_id:eq.id,type_ot:'curatif',priorite:'normale',arret_machine:false});}}
                          style={{background:'#dbeafe',color:'#1d4ed8',border:'none',padding:'5px 10px',borderRadius:6,cursor:'pointer',fontSize:11,fontWeight:600}}>+ OT curatif</button>
                        <button onClick={e=>{e.stopPropagation();ouvrir('ot',{equipement_id:eq.id,type_ot:'urgence',priorite:'urgente',arret_machine:true});}}
                          style={{background:'#fee2e2',color:'#dc2626',border:'none',padding:'5px 10px',borderRadius:6,cursor:'pointer',fontSize:11,fontWeight:600}}>🚨 Panne</button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {equipements.length===0&&<div style={{textAlign:'center',padding:60,color:'#9ca3af',gridColumn:'1/-1'}}><div style={{fontSize:40,marginBottom:12}}>🏭</div><p>Aucun équipement — créez votre parc machines</p></div>}
          </div>
        </div>
      )}

      {/* ══ ORDRES DE TRAVAIL ══ */}
      {onglet==='ots' && (
        <div>
          <div style={{display:'flex',gap:8,marginBottom:16,flexWrap:'wrap',alignItems:'center'}}>
            <div style={{display:'flex',gap:0}}>
              {['','ouvert','planifie','en_cours','en_attente_pieces','termine'].map(s=>(
                <button key={s} onClick={()=>{setFiltreStatut(s);setTimeout(()=>chargerOnglet('ots'),50);}} style={{
                  padding:'7px 12px',border:'1px solid #e5e7eb',
                  background:filtreStatut===s?'#059669':'#fff',
                  color:filtreStatut===s?'#fff':'#6b7280',
                  cursor:'pointer',fontSize:11,fontWeight:filtreStatut===s?700:400,
                  borderRadius:s===''?'8px 0 0 8px':s==='termine'?'0 8px 8px 0':'0'
                }}>{s||'Tous'}</button>
              ))}
            </div>
            <button onClick={()=>ouvrir('ot',{type_ot:'curatif',priorite:'normale'})}
              style={{background:'#059669',color:'#fff',border:'none',padding:'9px 18px',borderRadius:8,cursor:'pointer',fontWeight:700,marginLeft:'auto'}}>
              + Nouvel OT
            </button>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:12,marginBottom:14}}>
            {[
              {label:'Ordres de travail',value:ots.length,icone:'🔧',fond:'#dcfce7',couleur:'#059669'},
              {label:'Ouverts',value:ots.filter(o=>o.statut==='ouvert').length,icone:'📂',fond:'#e0f2fe',couleur:'#0369a1'},
              {label:'En cours',value:ots.filter(o=>o.statut==='en_cours').length,icone:'⚙️',fond:'#fef3c7',couleur:'#d97706'},
              {label:'En attente pièces',value:ots.filter(o=>o.statut==='en_attente_pieces').length,icone:'⏳',fond:'#fee2e2',couleur:'#dc2626'},
            ].map(k=>(
              <AnimatedCard key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
                <span className="naido-pastille" style={{background:k.fond}}>{k.icone}</span>
                <div style={{fontSize:11,color:'#586a7e',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',marginTop:10}}>{k.label}</div>
                <div style={{fontSize:28,fontWeight:800,color:k.couleur,marginTop:4,letterSpacing:'-.03em',fontVariantNumeric:'tabular-nums'}}><AnimatedCounter valeur={k.value}/></div>
              </AnimatedCard>
            ))}
          </div>
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:800}}>
              <thead>
                <tr style={{background:'#f0fdf4'}}>
                  {['N° OT','Type','Équipement','Titre','Priorité','Technicien','Date','Coût','Statut','Actions'].map(h=>(
                    <th key={h} style={{padding:'10px 12px',textAlign:'left',fontWeight:700,color:'#059669',borderBottom:'2px solid #bbf7d0',whiteSpace:'nowrap'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ots.map((ot,i)=>{
                  const pc=PRIORITE_COLORS[ot.priorite]||{bg:'#f3f4f6',tx:'#374151'};
                  const sc=STATUT_OT[ot.statut]||{bg:'#f3f4f6',tx:'#374151'};
                  return (
                    <tr key={ot.id} style={{borderBottom:'1px solid #f0fdf4',background:i%2===0?'#fff':'#f9fefe'}}>
                      <td style={{padding:'9px 12px',fontFamily:'monospace',fontWeight:800,color:'#059669',fontSize:11}}>{ot.numero_ot}</td>
                      <td style={{padding:'9px 12px'}}><span style={{background:ot.type_ot==='urgence'?'#fee2e2':ot.type_ot==='preventif'?'#dbeafe':'#f3f4f6',color:ot.type_ot==='urgence'?'#dc2626':ot.type_ot==='preventif'?'#1d4ed8':'#374151',padding:'2px 6px',borderRadius:20,fontSize:10,fontWeight:700}}>{ot.type_ot}</span></td>
                      <td style={{padding:'9px 12px',fontSize:11}}>
                        <div style={{fontWeight:600,color:'#059669'}}>{ot.equipement_code||'—'}</div>
                        <div style={{fontSize:10,color:'#9ca3af'}}>{ot.equipement_designation||''}</div>
                      </td>
                      <td style={{padding:'9px 12px',fontWeight:500,maxWidth:200}}>{ot.titre}</td>
                      <td style={{padding:'9px 12px'}}><span style={{background:pc.bg,color:pc.tx,padding:'2px 6px',borderRadius:20,fontSize:10,fontWeight:700}}>{ot.priorite}</span></td>
                      <td style={{padding:'9px 12px',fontSize:11,color:'#6b7280'}}>{ot.technicien_nom||'—'}</td>
                      <td style={{padding:'9px 12px',fontSize:11,color:'#6b7280'}}>{ot.date_planifiee?new Date(ot.date_planifiee).toLocaleDateString('fr-FR'):new Date(ot.date_demande).toLocaleDateString('fr-FR')}</td>
                      <td style={{padding:'9px 12px',fontSize:12,fontWeight:600}}>{ot.cout_total>0?`${parseFloat(ot.cout_total).toLocaleString('fr-FR')} FCFA`:'—'}</td>
                      <td style={{padding:'9px 12px'}}><span style={{background:sc.bg,color:sc.tx,padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>{ot.statut}</span></td>
                      <td style={{padding:'9px 12px'}}>
                        <div style={{display:'flex',gap:4}}>
                          <button onClick={()=>ouvrir('ot',{...ot})}
                            style={{background:'#fef3c7',color:'#92400e',border:'none',padding:'3px 7px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>✏</button>
                          <button onClick={()=>rattacherOT(ot)} title="Rattacher cette intervention à un OF"
                            style={{background:'#e0f2fe',color:'#0369a1',border:'none',padding:'3px 7px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>🔗</button>
                          <button onClick={()=>demanderPieceOT(ot)} title="Demander une pièce pour cette intervention"
                            style={{background:'#ede9fe',color:'#6d28d9',border:'none',padding:'3px 7px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>🧾</button>
                          {ot.statut==='ouvert'&&<button onClick={()=>changerStatutOT(ot,'en_cours')}
                            style={{background:'#dcfce7',color:'#15803d',border:'none',padding:'3px 7px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>▶</button>}
                          {ot.statut==='en_cours'&&<button onClick={()=>ouvrir('ot',{...ot,statut:'termine'})}
                            style={{background:'#dbeafe',color:'#1d4ed8',border:'none',padding:'3px 7px',borderRadius:6,cursor:'pointer',fontSize:10,fontWeight:600}}>✓</button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {ots.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>🔧</div><p>Aucun ordre de travail</p></div>}
          </div>
        </div>
      )}

      {/* ══ PLANS MAINTENANCE ══ */}
      {onglet==='plans' && (
        <div>
          <div style={{display:'flex',justifyContent:'flex-end',marginBottom:16}}>
            <button onClick={()=>ouvrir('plan',{periodicite_type:'jours',periodicite_valeur:'30',type_maintenance:'preventive'})}
              style={{background:'#059669',color:'#fff',border:'none',padding:'9px 18px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
              + Nouveau plan MP
            </button>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))',gap:12}}>
            {plans.map(pm=>{
              const echeance = pm.prochaine_echeance ? new Date(pm.prochaine_echeance) : null;
              const jours = echeance ? Math.ceil((echeance-new Date())/86400000) : null;
              const urgent = jours!==null && jours<=7;
              const proche = jours!==null && jours<=30;
              return (
                <div key={pm.id} style={{background:'#fff',borderRadius:12,border:`2px solid ${urgent?'#fca5a5':proche?'#fde68a':'#bbf7d0'}`,padding:16}}>
                  <div style={{display:'flex',justifyContent:'space-between',marginBottom:8}}>
                    <div>
                      <div style={{fontWeight:700,color:'#059669',fontSize:13}}>{pm.equipement_code}</div>
                      <div style={{fontWeight:600,fontSize:14}}>{pm.titre}</div>
                    </div>
                    <span style={{background:urgent?'#fee2e2':proche?'#fef3c7':'#dcfce7',color:urgent?'#dc2626':proche?'#92400e':'#15803d',padding:'4px 10px',borderRadius:20,fontSize:11,fontWeight:800,whiteSpace:'nowrap'}}>
                      {jours!==null?`J${jours>0?'+':''}${jours}`:'—'}
                    </span>
                  </div>
                  <div style={{fontSize:11,color:'#6b7280',marginBottom:8}}>
                    <div>⏱ Tous les {pm.periodicite_valeur} {pm.periodicite_type} | {pm.duree_estimee_h}h</div>
                    <div>👤 {pm.technicien_nom||'Non assigné'}</div>
                    <div>📅 Prochaine: {echeance?echeance.toLocaleDateString('fr-FR'):'—'}</div>
                  </div>
                  <div style={{display:'flex',gap:6}}>
                    <button onClick={()=>genererOT(pm.id)}
                      style={{background:'#059669',color:'#fff',border:'none',padding:'5px 10px',borderRadius:6,cursor:'pointer',fontSize:11,fontWeight:700}}>
                      ▶ Générer OT
                    </button>
                    <button onClick={()=>ouvrir('plan',{...pm})}
                      style={{background:'#f3f4f6',border:'none',padding:'5px 10px',borderRadius:6,cursor:'pointer',fontSize:11}}>
                      ✏ Modifier
                    </button>
                  </div>
                </div>
              );
            })}
            {plans.length===0&&<div style={{textAlign:'center',padding:60,color:'#9ca3af',gridColumn:'1/-1'}}><div style={{fontSize:40,marginBottom:12}}>📅</div><p>Aucun plan de maintenance</p></div>}
          </div>
        </div>
      )}

      {/* ══ PIÈCES DÉTACHÉES ══ */}
      {onglet==='pieces' && (
        <div>
          <div style={{display:'flex',gap:8,marginBottom:16,alignItems:'center'}}>
            <button onClick={()=>ouvrir('piece',{unite:'pcs',qte_minimum:'2'})}
              style={{background:'#059669',color:'#fff',border:'none',padding:'9px 18px',borderRadius:8,cursor:'pointer',fontWeight:700,marginLeft:'auto'}}>
              + Nouvelle pièce
            </button>
          </div>
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:600}}>
              <thead>
                <tr style={{background:'#f0fdf4'}}>
                  {['Code','Désignation','Famille','Stock','Mini','Prix unit.','Valeur stock','Emplacement','Alerte'].map(h=>(
                    <th key={h} style={{padding:'10px 12px',textAlign:'left',fontWeight:700,color:'#059669',borderBottom:'2px solid #bbf7d0'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pieces.map((p,i)=>{
                  const alerte = p.qte_stock <= p.qte_minimum;
                  const valeur = parseFloat(p.qte_stock||0) * parseFloat(p.prix_unitaire||0);
                  return (
                    <tr key={p.id} style={{borderBottom:'1px solid #f0fdf4',background:alerte?'#fff5f5':i%2===0?'#fff':'#f9fefe'}}>
                      <td style={{padding:'9px 12px',fontFamily:'monospace',fontWeight:700,color:'#059669',fontSize:11}}>{p.code}</td>
                      <td style={{padding:'9px 12px',fontWeight:500}}>{p.designation}</td>
                      <td style={{padding:'9px 12px',fontSize:11,color:'#6b7280'}}>{p.famille||'—'}</td>
                      <td style={{padding:'9px 12px',fontWeight:800,color:alerte?'#dc2626':'#15803d',fontSize:14}}>{p.qte_stock} {p.unite}</td>
                      <td style={{padding:'9px 12px',color:'#6b7280'}}>{p.qte_minimum}</td>
                      <td style={{padding:'9px 12px'}}>{parseFloat(p.prix_unitaire||0).toLocaleString('fr-FR')} FCFA</td>
                      <td style={{padding:'9px 12px',fontWeight:600}}>{valeur.toLocaleString('fr-FR')} FCFA</td>
                      <td style={{padding:'9px 12px',fontSize:11,color:'#6b7280'}}>{p.emplacement_magasin||'—'}</td>
                      <td style={{padding:'9px 12px'}}>
                        {alerte&&<span style={{background:'#fee2e2',color:'#dc2626',padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:700}}>⚠ Stock bas</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {pieces.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>🔩</div><p>Aucune pièce détachée</p></div>}
          </div>
        </div>
      )}

      {/* ══ HISTORIQUE PANNES ══ */}
      {onglet==='pannes' && (
        <div>
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:700}}>
              <thead>
                <tr style={{background:'#fef2f2'}}>
                  {['Date','Équipement','Symptômes','Cause','Arrêt (h)','MTTR (h)','Coût','OT'].map(h=>(
                    <th key={h} style={{padding:'10px 12px',textAlign:'left',fontWeight:700,color:'#dc2626',borderBottom:'2px solid #fecaca',whiteSpace:'nowrap'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pannes.map((p,i)=>(
                  <tr key={p.id} style={{borderBottom:'1px solid #fef2f2',background:i%2===0?'#fff':'#fff5f5'}}>
                    <td style={{padding:'9px 12px',fontSize:11,color:'#6b7280'}}>{new Date(p.date_panne).toLocaleDateString('fr-FR')}</td>
                    <td style={{padding:'9px 12px',fontWeight:600,color:'#059669'}}>{p.eq_code}</td>
                    <td style={{padding:'9px 12px',maxWidth:200,fontSize:12}}>{p.symptomes}</td>
                    <td style={{padding:'9px 12px',fontSize:12,color:'#6b7280'}}>{p.cause||'—'}</td>
                    <td style={{padding:'9px 12px',fontWeight:700,color:'#dc2626'}}>{parseFloat(p.duree_arret_h||0).toFixed(1)}</td>
                    <td style={{padding:'9px 12px',color:'#92400e'}}>{p.mttr?parseFloat(p.mttr).toFixed(1):'—'}</td>
                    <td style={{padding:'9px 12px'}}>{p.cout_panne>0?`${parseFloat(p.cout_panne).toLocaleString('fr-FR')} FCFA`:'—'}</td>
                    <td style={{padding:'9px 12px',fontFamily:'monospace',fontSize:11,color:'#059669'}}>{p.ot_id?'Lié':'—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pannes.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>⚡</div><p>Aucune panne enregistrée</p></div>}
          </div>
        </div>
      )}

      {/* ══ ÉNERGIE / kWh ══ */}
      {onglet==='energie' && (
        <div>
          {/* KPIs énergie mois en cours */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:12,marginBottom:20}}>
            {[
              {icon:'⚡',label:'Consommation mois',value:`${parseFloat(energieDash.total_kwh||0).toLocaleString('fr-FR')} kWh`,color:'#1d4ed8',bg:'#dbeafe'},
              {icon:'💰',label:'Coût électricité',value:`${parseFloat(energieDash.cout_fcfa||0).toLocaleString('fr-FR')} FCFA`,color:'#15803d',bg:'#dcfce7'},
              {icon:'🏭',label:'Machines suivies',value:energieDash.nb_equipements||0,color:'#059669',bg:'#f0fdf4'},
              {icon:'📋',label:'Relevés saisis',value:energieDash.nb_releves||0,color:'#6d28d9',bg:'#f5f3ff'},
              {icon:'⏱',label:'Heures de marche',value:`${parseFloat(energieDash.total_heures||0).toLocaleString('fr-FR')} h`,color:'#92400e',bg:'#fef3c7'},
              {icon:'📊',label:'Tarif kWh',value:`${parseFloat(energieDash.tarif_kwh||105).toFixed(0)} FCFA`,color:'#374151',bg:'#f3f4f6'},
            ].map(k=>(
              <div key={k.label} className="naido-kpi" style={{background:'#fff','--kpi-bg':'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',padding:16}}>
                <div style={{fontSize:11,color:'#6b7280',marginBottom:4}}>{k.icon} {k.label}</div>
                <div style={{fontSize:k.label.includes('Consommation')||k.label.includes('Coût')||k.label.includes('Heures')?13:24,fontWeight:800,color:k.color}}>{typeof k.value==='number'?<AnimatedCounter valeur={k.value}/>:k.value}</div>
              </div>
            ))}
          </div>

          {/* Top consommateurs */}
          {energieDash.top5_consommateurs?.length > 0 && (
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:20}}>
              <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:16}}>
                <div style={{fontWeight:700,color:'#1d4ed8',marginBottom:12,fontSize:13}}>🏆 Top consommateurs (mois)</div>
                {energieDash.top5_consommateurs.map((m,i)=>(
                  <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                    <span style={{fontSize:12,fontWeight:600}}>{m.code} — {m.designation}</span>
                    <span style={{fontWeight:800,color:'#1d4ed8',fontSize:13}}>{parseFloat(m.kwh||0).toLocaleString('fr-FR')} kWh</span>
                  </div>
                ))}
              </div>
              <div style={{background:'#fff',borderRadius:12,border:'1px solid #e5e7eb',padding:16}}>
                <div style={{fontWeight:700,color:'#059669',marginBottom:12,fontSize:13}}>🏭 Par atelier (mois)</div>
                {(energieDash.par_atelier||[]).map((a,i)=>(
                  <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                    <span style={{fontSize:12,fontWeight:600}}>{a.atelier_code} — {a.atelier}</span>
                    <div style={{textAlign:'right'}}>
                      <div style={{fontWeight:800,color:'#059669',fontSize:13}}>{parseFloat(a.kwh||0).toLocaleString('fr-FR')} kWh</div>
                      <div style={{fontSize:10,color:'#9ca3af'}}>{parseFloat(a.heures||0).toFixed(1)} h</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div style={{display:'flex',gap:10,marginBottom:16,alignItems:'center'}}>
            <button onClick={()=>ouvrir('releve',{shift:'journee',date_releve:new Date().toISOString().split('T')[0],index_debut:'0',index_fin:'0',heures_marche:'8'})}
              style={{background:'#059669',color:'#fff',border:'none',padding:'9px 18px',borderRadius:8,cursor:'pointer',fontWeight:700}}>
              + Saisir relevé
            </button>
            <div style={{marginLeft:'auto',display:'flex',alignItems:'center',gap:8}}>
              <span style={{fontSize:12,color:'#9ca3af'}}>Tarif CIE :</span>
              {editTarif ? (
                <div style={{display:'flex',gap:6,alignItems:'center'}}>
                  <input type="number" value={newTarif} onChange={e=>setNewTarif(e.target.value)}
                    style={{width:80,border:'1px solid #bfdbfe',borderRadius:6,padding:'4px 8px',fontSize:13,fontWeight:700}}/>
                  <span style={{fontSize:11,color:'#6b7280'}}>FCFA/kWh</span>
                  <button onClick={async()=>{
                    await axios.put(`${API}/gmao/energie/parametres`,{tarif_kwh:parseFloat(newTarif)});
                    toast.success('Tarif mis à jour');setEditTarif(false);
                    const {data}=await axios.get(`${API}/gmao/energie/dashboard`);setEnergieDash(data);
                  }} style={{background:'#059669',color:'#fff',border:'none',padding:'4px 10px',borderRadius:6,cursor:'pointer',fontSize:11,fontWeight:700}}>✓</button>
                  <button onClick={()=>setEditTarif(false)} style={{background:'#f3f4f6',border:'none',padding:'4px 8px',borderRadius:6,cursor:'pointer',fontSize:11}}>✕</button>
                </div>
              ) : (
                <span onClick={()=>{setNewTarif(energieDash.tarif_kwh||105);setEditTarif(true);}}
                  style={{fontSize:13,fontWeight:700,color:'#1d4ed8',cursor:'pointer',textDecoration:'underline',textDecorationStyle:'dotted'}}>
                  {parseFloat(energieDash.tarif_kwh||105).toFixed(0)} FCFA/kWh ✏
                </span>
              )}
            </div>
          </div>

          {/* Tableau des relevés */}
          <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto',marginBottom:20}}>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:700}}>
              <thead>
                <tr style={{background:'#eff6ff'}}>
                  {['Date','Shift','Machine','Index début','Index fin','Consommation','Heures','Puissance moy.','Opérateur'].map(h=>(
                    <th key={h} style={{padding:'10px 12px',textAlign:'left',fontWeight:700,color:'#1d4ed8',borderBottom:'2px solid #bfdbfe',whiteSpace:'nowrap'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {releves.map((r,i)=>(
                  <tr key={r.id} style={{borderBottom:'1px solid #eff6ff',background:i%2===0?'#fff':'#f8fbff'}}>
                    <td style={{padding:'9px 12px',fontSize:12}}>{new Date(r.date_releve).toLocaleDateString('fr-FR')}</td>
                    <td style={{padding:'9px 12px'}}><span style={{background:'#dbeafe',color:'#1d4ed8',padding:'2px 6px',borderRadius:20,fontSize:10,fontWeight:700}}>{r.shift}</span></td>
                    <td style={{padding:'9px 12px',fontWeight:600,color:'#059669'}}>{r.eq_code} <span style={{color:'#9ca3af',fontWeight:400,fontSize:11}}>{r.eq_designation}</span></td>
                    <td style={{padding:'9px 12px',fontFamily:'monospace'}}>{parseFloat(r.index_debut||0).toLocaleString('fr-FR')}</td>
                    <td style={{padding:'9px 12px',fontFamily:'monospace'}}>{parseFloat(r.index_fin||0).toLocaleString('fr-FR')}</td>
                    <td style={{padding:'9px 12px',fontWeight:800,color:'#1d4ed8',fontSize:14}}>{parseFloat(r.consommation_kwh||0).toLocaleString('fr-FR')} kWh</td>
                    <td style={{padding:'9px 12px'}}>{parseFloat(r.heures_marche||0).toFixed(1)} h</td>
                    <td style={{padding:'9px 12px',color:'#6b7280'}}>{r.puissance_moyenne_kw?`${parseFloat(r.puissance_moyenne_kw).toFixed(2)} kW`:'—'}</td>
                    <td style={{padding:'9px 12px',fontSize:11,color:'#6b7280'}}>{r.operateur_nom||'—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {releves.length===0&&<div style={{textAlign:'center',padding:40,color:'#9ca3af'}}><div style={{fontSize:36,marginBottom:8}}>💡</div><p>Aucun relevé — commencez la saisie quotidienne</p></div>}
          </div>

          {/* Historique mensuel */}
          {consoMensuelle.length > 0 && (
            <div style={{background:'#fff',borderRadius:20,border:'1px solid #e1e7ee',boxShadow:'0 2px 10px #223a5312',overflow:'auto'}}>
              <div style={{padding:'14px 16px',fontWeight:700,color:'#1d4ed8',borderBottom:'1px solid #e5e7eb'}}>📅 Historique mensuel par machine</div>
              <table style={{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:600}}>
                <thead>
                  <tr style={{background:'#eff6ff'}}>
                    {['Mois','Machine','Atelier','kWh total','Heures','P. moy. kW','Coût FCFA'].map(h=>(
                      <th key={h} style={{padding:'8px 12px',textAlign:'left',fontWeight:700,color:'#1d4ed8',borderBottom:'1px solid #bfdbfe'}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {consoMensuelle.slice(0,20).map((c,i)=>(
                    <tr key={i} style={{borderBottom:'1px solid #eff6ff',background:i%2===0?'#fff':'#f8fbff'}}>
                      <td style={{padding:'8px 12px',fontWeight:600}}>{new Date(c.mois).toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}</td>
                      <td style={{padding:'8px 12px',color:'#059669',fontWeight:600}}>{c.equipement_code}</td>
                      <td style={{padding:'8px 12px',color:'#6b7280'}}>{c.atelier||'—'}</td>
                      <td style={{padding:'8px 12px',fontWeight:800,color:'#1d4ed8'}}>{parseFloat(c.total_kwh||0).toLocaleString('fr-FR')}</td>
                      <td style={{padding:'8px 12px'}}>{parseFloat(c.total_heures||0).toFixed(1)}</td>
                      <td style={{padding:'8px 12px'}}>{parseFloat(c.puissance_moyenne_kw||0).toFixed(2)}</td>
                      <td style={{padding:'8px 12px',fontWeight:700,color:'#15803d'}}>{parseFloat(c.cout_fcfa||0).toLocaleString('fr-FR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ══ FORMULAIRES ══ */}
      {showForm && (
        <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,background:'rgba(0,0,0,0.5)',zIndex:1000,display:'flex',alignItems:'flex-start',justifyContent:'center',paddingTop:60,overflowY:'auto'}}>
          <div style={{background:'#fff',borderRadius:14,width:'95%',maxWidth:720,padding:24,maxHeight:'85vh',overflowY:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:20}}>
              <h3 style={{margin:0,color:'#059669',fontSize:16,fontWeight:800}}>
                {formType==='equipement'?'🏭 Équipement':formType==='ot'?'🔧 Ordre de travail':formType==='plan'?'📅 Plan de maintenance':'🔩 Pièce détachée'}
              </h3>
              <button onClick={()=>setShowForm(false)} style={{background:'none',border:'none',fontSize:20,cursor:'pointer',color:'#9ca3af'}}>✕</button>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12,marginBottom:16}}>

              {formType==='equipement' && <>
                <F label="Code *" k="code" ph="EQ-001" required/>
                <F label="Désignation *" k="designation" ph="Extrudeuse PP" required/>
                <S label="Type" k="type_equipement" opts={[{v:'machine',l:'Machine'},{v:'installation',l:'Installation'},{v:'vehicule',l:'Véhicule'},{v:'outillage',l:'Outillage'},{v:'informatique',l:'Informatique'},{v:'autre',l:'Autre'}]}/>
                <S label="Criticité" k="criticite" opts={[{v:'critique',l:'🔴 Critique'},{v:'importante',l:'🟠 Importante'},{v:'normale',l:'🔵 Normale'},{v:'faible',l:'⚪ Faible'}]}/>
                <S label="Statut" k="statut" opts={[{v:'en_service',l:'✅ En service'},{v:'en_panne',l:'🔴 En panne'},{v:'en_maintenance',l:'🔧 En maintenance'},{v:'hors_service',l:'⛔ Hors service'}]}/>
                <S label="Atelier" k="atelier_id" opts={ateliers.map(a=>({v:String(a.id),l:`${a.code} — ${a.libelle}`}))}/>
                <F label="Localisation" k="localisation" ph="Zone A, Ligne 2..."/>
                <F label="Marque" k="marque" ph="Battenfeld, Engel..."/>
                <F label="Modèle" k="modele" ph="EM 80/350"/>
                <F label="N° Série" k="numero_serie" ph="SN-2021-001"/>
                <F label="Puissance nominale (kW)" k="puissance_kw" type="number" ph="55"/>
                <F label="Facteur de puissance" k="facteur_puissance" type="number" ph="0.85"/>
                <F label="Tension (V)" k="tension_v" type="number" ph="380"/>
                <F label="Intensité (A)" k="intensite_a" type="number" ph="100"/>
                <F label="Date acquisition" k="date_acquisition" type="date"/>
                <F label="Date mise en service" k="date_mise_en_service" type="date"/>
                <F label="Date fin garantie" k="date_fin_garantie" type="date"/>
                <F label="Valeur acquisition (FCFA)" k="valeur_acquisition" type="number"/>
                <F label="Compteur heures" k="compteur_heures" type="number" ph="0"/>
                <S label="Responsable" k="responsable_id" opts={utilisateurs.map(u=>({v:u.id,l:`${u.prenom} ${u.nom}`}))}/>
                <div style={{gridColumn:'1/-1'}}><F label="Notes" k="notes" ph="Informations complémentaires..."/></div>
              </>}

              {formType==='ot' && <>
                <S label="Type OT *" k="type_ot" required opts={[{v:'curatif',l:'🔧 Curatif'},{v:'preventif',l:'📅 Préventif'},{v:'amelioratif',l:'⬆ Amélioratif'},{v:'urgence',l:'🚨 Urgence'}]}/>
                <S label="Priorité" k="priorite" opts={[{v:'urgente',l:'🔴 Urgente'},{v:'haute',l:'🟠 Haute'},{v:'normale',l:'🟡 Normale'},{v:'basse',l:'⚪ Basse'}]}/>
                <S label="Équipement" k="equipement_id" opts={equipements.map(e=>({v:e.id,l:`${e.code} — ${e.designation}`}))}/>
                <F label="Titre *" k="titre" ph="Remplacement joint..." required/>
                <F label="Date planifiée" k="date_planifiee" type="date"/>
                <F label="Durée estimée (h)" k="duree_estimee_h" type="number" ph="1"/>
                <S label="Technicien" k="technicien_id" opts={utilisateurs.map(u=>({v:u.id,l:`${u.prenom} ${u.nom}`}))}/>
                <S label="Statut" k="statut" opts={[{v:'ouvert',l:'Ouvert'},{v:'planifie',l:'Planifié'},{v:'en_cours',l:'En cours'},{v:'en_attente_pieces',l:'Attente pièces'},{v:'termine',l:'Terminé'},{v:'annule',l:'Annulé'}]}/>
                <div style={{gridColumn:'1/-1',display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                  <div><label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Symptômes</label>
                    <textarea value={form.symptomes||''} onChange={e=>setForm({...form,symptomes:e.target.value})} rows={2}
                      style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box',resize:'vertical'}}/></div>
                  <div><label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Description</label>
                    <textarea value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})} rows={2}
                      style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box',resize:'vertical'}}/></div>
                </div>
                {form.statut==='termine'&&<>
                  <div style={{gridColumn:'1/-1'}}><label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Travaux réalisés</label>
                    <textarea value={form.travaux_realises||''} onChange={e=>setForm({...form,travaux_realises:e.target.value})} rows={2}
                      style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box',resize:'vertical'}}/></div>
                  <div style={{gridColumn:'1/-1'}}><label style={{fontSize:11,fontWeight:600,display:'block',marginBottom:3}}>Cause de la panne</label>
                    <textarea value={form.cause_panne||''} onChange={e=>setForm({...form,cause_panne:e.target.value})} rows={2}
                      style={{width:'100%',border:'1px solid #d1d5db',borderRadius:8,padding:'9px',fontSize:13,boxSizing:'border-box',resize:'vertical'}}/></div>
                  <F label="Coût MO (FCFA)" k="cout_main_oeuvre" type="number" ph="0"/>
                  <F label="Coût pièces (FCFA)" k="cout_pieces" type="number" ph="0"/>
                  <F label="Durée arrêt (h)" k="duree_arret_h" type="number" ph="0"/>
                </>}
                <div style={{display:'flex',alignItems:'center',gap:8,gridColumn:'1/-1'}}>
                  <input type="checkbox" id="arretMachine" checked={!!form.arret_machine}
                    onChange={e=>setForm({...form,arret_machine:e.target.checked})}/>
                  <label htmlFor="arretMachine" style={{fontSize:13,fontWeight:600,color:'#dc2626'}}>⚠ Arrêt machine (impact production)</label>
                </div>
              </>}

              {formType==='plan' && <>
                <S label="Équipement *" k="equipement_id" required opts={equipements.map(e=>({v:e.id,l:`${e.code} — ${e.designation}`}))}/>
                <F label="Titre *" k="titre" ph="Vidange huile, Graissage..." required/>
                <S label="Type" k="type_maintenance" opts={[{v:'preventive',l:'Préventive'},{v:'predictive',l:'Prédictive'},{v:'conditionnelle',l:'Conditionnelle'}]}/>
                <S label="Périodicité" k="periodicite_type" opts={[{v:'jours',l:'Jours'},{v:'semaines',l:'Semaines'},{v:'mois',l:'Mois'},{v:'heures',l:'Heures compteur'}]}/>
                <F label="Valeur période" k="periodicite_valeur" type="number" ph="30"/>
                <F label="Durée estimée (h)" k="duree_estimee_h" type="number" ph="1"/>
                <F label="Coût estimé (FCFA)" k="cout_estime" type="number" ph="0"/>
                <S label="Technicien" k="technicien_id" opts={utilisateurs.map(u=>({v:u.id,l:`${u.prenom} ${u.nom}`}))}/>
                <F label="Dernière réalisation" k="derniere_realisation" type="date"/>
                <div style={{gridColumn:'1/-1'}}><F label="Description / Procédure" k="description" ph="Étapes à suivre..."/></div>
              </>}

              {formType==='releve' && <>
                <S label="Équipement *" k="equipement_id" required opts={equipements.map(e=>({v:e.id,l:`${e.code} — ${e.designation}`}))}/>
                <S label="Atelier" k="atelier_id" opts={ateliers.map(a=>({v:String(a.id),l:`${a.code} — ${a.libelle}`}))}/>
                <F label="Date *" k="date_releve" type="date" required/>
                <S label="Shift" k="shift" opts={[{v:'matin',l:'🌅 Matin'},{v:'apres_midi',l:'🌞 Après-midi'},{v:'nuit',l:'🌙 Nuit'},{v:'journee',l:'☀ Journée complète'}]}/>
                <F label="Index début (kWh)" k="index_debut" type="number" ph="0"/>
                <F label="Index fin (kWh)" k="index_fin" type="number" ph="0"/>
                <div style={{gridColumn:'1/-1',background:'#eff6ff',borderRadius:8,padding:12,fontSize:13,color:'#1d4ed8',fontWeight:700,textAlign:'center'}}>
                  ⚡ Consommation = {Math.max(0,parseFloat(form.index_fin||0)-parseFloat(form.index_debut||0)).toLocaleString('fr-FR')} kWh
                </div>
                <F label="Heures de marche" k="heures_marche" type="number" ph="8"/>
                <F label="Quantité produite" k="quantite_produite" type="number" ph="0"/>
                <F label="Unité production" k="unite_production" ph="kg, sacs, m..."/>
                <div style={{gridColumn:'1/-1'}}><F label="Notes" k="notes" ph="Observations..."/></div>
              </>}

              {formType==='piece' && <>
                <F label="Code *" k="code" ph="PD-001" required/>
                <F label="Désignation *" k="designation" ph="Joint torique 50x3" required/>
                <F label="Famille" k="famille" ph="Joint, Roulement, Courroie..."/>
                <S label="Unité" k="unite" opts={[{v:'pcs',l:'Pièces'},{v:'kg',l:'Kg'},{v:'m',l:'Mètre'},{v:'l',l:'Litre'},{v:'boite',l:'Boîte'}]}/>
                <F label="Stock actuel" k="qte_stock" type="number" ph="0"/>
                <F label="Stock minimum" k="qte_minimum" type="number" ph="2"/>
                <F label="Prix unitaire (FCFA)" k="prix_unitaire" type="number" ph="0"/>
                <F label="Emplacement magasin" k="emplacement_magasin" ph="Étagère A2, Case 3..."/>
                <S label="Fournisseur" k="fournisseur_id" opts={fournisseurs.map(f=>({v:f.id,l:f.nom}))}/>
                <F label="Réf. fournisseur" k="reference_fournisseur" ph="REF-FRN-001"/>
                <F label="Délai livraison (j)" k="delai_livraison_jours" type="number" ph="7"/>
              </>}

            </div>
            <div style={{display:'flex',gap:10,paddingTop:16,borderTop:'1px solid #f3f4f6'}}>
              <button onClick={sauvegarder}
                style={{background:'#059669',color:'#fff',border:'none',padding:'12px 32px',borderRadius:10,cursor:'pointer',fontWeight:800,fontSize:14}}>
                ✓ Enregistrer
              </button>
              <button onClick={()=>setShowForm(false)}
                style={{background:'#f3f4f6',border:'none',padding:'12px 20px',borderRadius:10,cursor:'pointer'}}>
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
