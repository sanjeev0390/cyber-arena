import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import {
  Bell, ChevronDown, Crosshair, Gamepad2, Hexagon, Home, Menu,
  Settings, Shield, Trophy, UserRound, X, Zap,
} from "lucide-react";
import { Avatar } from "../common/UI.jsx";
import { useToast } from "../common/Toast.jsx";
import { player } from "../../data/mockData.js";

const navGroups = [
  { label: "PLAY", links: [{ to: "/dashboard", label: "Overview", Icon: Home }, { to: "/lobby", label: "Game lobby", Icon: Gamepad2 }] },
  { label: "LOADOUT", links: [{ to: "/characters", label: "Operators", Icon: Shield }, { to: "/weapons", label: "Arsenal", Icon: Crosshair }] },
  { label: "COMMUNITY", links: [{ to: "/leaderboard", label: "Leaderboard", Icon: Trophy }, { to: "/profile", label: "My profile", Icon: UserRound }] },
];

export function GameLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const notify = useToast();
  const title = navGroups.flatMap((group) => group.links).find((link) => link.to === location.pathname)?.label ?? "Overview";

  return (
    <div className="game-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <NavLink to="/" className="brand-lockup" onClick={() => setMenuOpen(false)}>
          <span className="brand-symbol"><Hexagon size={23} strokeWidth={2.2} /><i /></span>
          <span className="brand-copy">CYBER<span>ARENA</span></span>
        </NavLink>
        <div className="side-season"><span className="season-signal" /> SEASON 04 <b>·</b> OVERDRIVE</div>
        <nav className="side-navigation" aria-label="Main navigation">
          {navGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <span className="nav-group-title">{group.label}</span>
              {group.links.map(({ to, label, Icon }) => (
                <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`} onClick={() => setMenuOpen(false)}>
                  <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{label === "Game lobby" && <span className="nav-live-dot" />}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="season-card"><div className="season-card-icon"><Zap size={17} /></div><div><b>SEASON PASS</b><span>3,240 / 10,000 XP</span></div><ChevronDown size={14} /></div>
          <NavLink to="/settings" className={({ isActive }) => `nav-link settings-link ${isActive ? "nav-link-active" : ""}`}><Settings size={17} /><span>Settings</span></NavLink>
          <div className="sidebar-player">
            <Avatar name={player.username} />
            <div className="sidebar-player-copy"><b>{player.username}</b><span>LVL {player.level} · {player.rank}</span></div>
            <button className="icon-button side-profile" aria-label="Open profile" onClick={() => navigate("/profile")}><ChevronDown size={15} /></button>
          </div>
        </div>
      </aside>
      {menuOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className="game-content">
        <header className="game-topbar">
          <button className="icon-button mobile-menu-button" aria-label="Open navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
          <div className="breadcrumb"><span>COMMAND</span><i>/</i>{title.toUpperCase()}</div>
          <div className="topbar-actions"><span className="server-state"><span /> ALL SYSTEMS OPERATIONAL</span><button className="icon-button notification-button" aria-label="Notifications" onClick={() => notify("You're all caught up. No new alerts.")}><Bell size={17} /><i /></button><button className="topbar-user" onClick={() => navigate("/profile")}><Avatar name={player.username} size="sm" /><span>{player.username}</span><ChevronDown size={14} /></button></div>
        </header>
        <main className="page-content"><Outlet /></main>
        <footer className="app-footer"><span>CYBER ARENA <i>·</i> BUILD 0.4.2</span><span>MADE FOR THE FEARLESS <b>◆</b></span></footer>
      </div>
    </div>
  );
}
