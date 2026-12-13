// NAIdo V2 — barre supérieure. Même rôle que l'ancien en-tête : titre du module,
// date, alertes, thème clair/sombre, bascule d'interface. Aucune logique métier.
export default function HeaderV2({ titre, nbAlertes, onAlertes, sombre, onTheme, interfaceV2, onToggleInterface, mobile, onOpenMenu }) {
  const date = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <header className="v2-haut">
      <div className="v2-haut-gauche">
        {mobile && <button type="button" className="v2-bascule" onClick={onOpenMenu} aria-label="Ouvrir le menu">☰</button>}
        <h1 className="v2-titre-page">{titre}</h1>
      </div>
      <div className="v2-haut-droite">
        {!mobile && <span className="v2-date">{date}</span>}
        {nbAlertes > 0 && (
          <button type="button" className="v2-alerte" onClick={onAlertes}>⚠ {nbAlertes} alerte{nbAlertes > 1 ? 's' : ''}</button>
        )}
        <button type="button" className="v2-pill" onClick={onTheme} aria-label="Changer de thème clair ou sombre">
          {sombre ? '☀ Clair' : '☾ Sombre'}
        </button>
        <button type="button" className="v2-pill v2-pill--accent" onClick={onToggleInterface}>
          {interfaceV2 ? 'Interface classique' : 'Interface V2'}
        </button>
      </div>
    </header>
  );
}
