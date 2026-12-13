// NAIdo V2 — barre latérale.
// Structure et langage visuel repris de « Glassy sidebar v10 » (pilule de verre, élément
// actif blanc, sections en petites capitales). Le composant est écrit pour NAIdo : il reçoit
// les mêmes écrans, badges et actions que l'ancienne barre, sans logique métier propre.
import './v2.css';

export default function SidebarV2({
  menuBase, perso, top, groupes, ongletActif, onSelect, badgeMenu, renderIcon,
  user, photoUrl, onProfil, onSuggestions, onLogout, nbReponsesSugg, ouverte, onToggle, mobile,
}) {
  // Mobile : le menu n'existe à l'écran que lorsqu'il est ouvert (tiroir par-dessus le contenu).
  // Les styles sont donnés en ligne pour ne dépendre ni de l'ordre des feuilles de style ni de la transformation.
  if (mobile && !ouverte) return null;
  const styleMobile = mobile ? {
    position: 'fixed', top: 0, left: 0, bottom: 0, height: '100vh', width: 264, margin: 0,
    borderRadius: '0 24px 24px 0', zIndex: 1000, transform: 'none',
  } : undefined;
  const bouton = (item) => {
    const actif = ongletActif === item.id;
    const badge = badgeMenu(item.id);
    return (
      <button key={item.id} type="button" className={'v2-item' + (actif ? ' v2-item--actif' : '')}
        onClick={() => onSelect(item.id)} title={!ouverte ? item.label : undefined} aria-current={actif ? 'page' : undefined}>
        <span className="v2-icone" style={{ color: actif ? item.color : undefined }}>{renderIcon(item)}</span>
        {ouverte && <span className="v2-libelle">{item.label}</span>}
        {badge > 0 && <span className="v2-badge">{badge > 9 ? '9+' : badge}</span>}
      </button>
    );
  };

  const corps = perso
    ? <>
        {top.map(bouton)}
        {groupes.map(g => (
          <div key={'g-' + g.nom} className="v2-section">
            {ouverte && <div className="v2-titre">{g.nom}</div>}
            {g.items.map(bouton)}
          </div>
        ))}
      </>
    : menuBase.reduce((acc, item) => {
        if (item.separator) acc.push({ titre: item.label, items: [] });
        else {
          if (acc.length === 0) acc.push({ titre: null, items: [] });
          acc[acc.length - 1].items.push(item);
        }
        return acc;
      }, []).map((s, i) => (
        <div key={i} className="v2-section">
          {ouverte && s.titre && <div className="v2-titre">{s.titre}</div>}
          {s.items.map(bouton)}
        </div>
      ));

  return (
    <aside className={'v2-barre' + (ouverte ? '' : ' v2-barre--reduite')} aria-label="Menu principal" style={styleMobile}>
      <div className="v2-entete">
        <div className="v2-logo">N</div>
        {ouverte && <div className="v2-marque"><strong>NAIdo</strong><span>ERP / MES</span></div>}
        <button type="button" className="v2-bascule" onClick={onToggle} aria-label={ouverte ? 'Réduire le menu' : 'Ouvrir le menu'} data-sans-legende>☰</button>
      </div>

      <nav className="v2-nav">{corps}</nav>

      <div className="v2-pied">
        <button type="button" className="v2-profil" onClick={onProfil} title="Profil et paramètres">
          <span className="v2-avatar">
            {photoUrl ? <img src={photoUrl} alt="" /> : <>{user?.prenom?.[0]}{user?.nom?.[0]}</>}
          </span>
          {ouverte && <span className="v2-identite"><strong>{user?.prenom} {user?.nom}</strong><small>{user?.role}</small></span>}
        </button>
        {ouverte && (
          <div className="v2-actions">
            <button type="button" onClick={onSuggestions}>💡 Suggestions{nbReponsesSugg > 0 ? ` (${nbReponsesSugg})` : ''}</button>
            <button type="button" onClick={onLogout}>Déconnexion</button>
          </div>
        )}
      </div>
    </aside>
  );
}
