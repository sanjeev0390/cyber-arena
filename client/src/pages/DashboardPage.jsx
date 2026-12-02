import { useEffect, useState } from "react";
import { ArrowRight, Crosshair, Flame, Medal, Plus, Trophy, TrendingUp, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { Avatar, PageHeading, Panel, ProgressBar } from "../components/common/UI.jsx";
import { matches, player } from "../data/mockData.js";
import { fetchInventory } from "../services/loadout.js";
import { fetchMatchHistory, fetchProgression, fetchRewardTransactions } from "../services/progression.js";

export function DashboardPage() {
  const [hasSession] = useState(() => Boolean(localStorage.getItem("arena.token")));
  const [wallet, setWallet] = useState({ loading: hasSession, coins: null, error: "" });
  const [progression, setProgression] = useState(null);
  const [progressionError, setProgressionError] = useState("");
  const [history, setHistory] = useState(matches);
  const [historyError, setHistoryError] = useState("");
  const [rewardHistory, setRewardHistory] = useState([]);
  const [rewardHistoryError, setRewardHistoryError] = useState("");
  useEffect(() => {
    if (!hasSession) return undefined;
    let active = true;
    fetchProgression().then(({ progression: data }) => {
      if (active) setProgression(data);
    }).catch((error) => {
      if (active) setProgressionError(error.message || "Unable to load player progression.");
    });
    fetchMatchHistory().then(({ matches: rows }) => {
      if (active) {
        const userId = localStorage.getItem("arena.userId");
        setHistory(rows.map((match) => {
          const ownResult = match.players.find((entry) => entry.userId?._id === userId);
          const won = match.mode === "tdm"
            ? Boolean(match.winningTeam && ownResult?.team === match.winningTeam)
            : match.winner?._id === userId;
          return {
            mode: match.mode.toUpperCase(),
            result: won ? "VICTORY" : "DEFEAT",
            time: new Date(match.createdAt).toLocaleDateString(),
            score: `${ownResult?.kills ?? 0} / ${ownResult?.deaths ?? 0}`,
            xp: `+${ownResult?.xpAwarded ?? 0} XP · +${ownResult?.coinsAwarded ?? 0}¢`,
          };
        }));
      }
    }).catch((error) => {
      if (active) setHistoryError(error.message || "Unable to load match history.");
    });
    fetchRewardTransactions({ limit: 4 }).then(({ transactions }) => {
      if (active) setRewardHistory(transactions);
    }).catch((error) => {
      if (active) setRewardHistoryError(error.message || "Unable to load reward history.");
    });
    fetchInventory().then((inventory) => {
      if (active) setWallet({ loading: false, coins: inventory.coins, error: "" });
    }).catch((error) => {
      if (active) setWallet({ loading: false, coins: null, error: error.message || "Unable to load your balance." });
    });
    return () => { active = false; };
  }, [hasSession]);
  const profile = progression ?? player;
  const matchesPlayed = profile.totalMatches ?? player.matches;
  const winCount = profile.wins ?? player.wins;
  const totalKills = profile.kills ?? 0;
  const winRate = matchesPlayed ? Math.round((winCount / matchesPlayed) * 100) : 0;
  const xpForNextLevel = progression?.xpForNextLevel ?? player.nextLevelXp;
  const xpRequiredThisLevel = progression?.xpRequiredThisLevel ?? player.nextLevelXp;
  const xpProgress = progression?.xpProgress ?? player.xp;
  const xpToNextLevel = progression?.xpToNextLevel ?? player.nextLevelXp - player.xp;
  const walletValue = hasSession
    ? wallet.loading ? "…" : wallet.coins?.toLocaleString() ?? "—"
    : player.coins.toLocaleString();
  return <div className="dashboard-page">
    <PageHeading eyebrow="COMMAND CENTER" title={<>GOOD TO HAVE YOU BACK,</>} highlight={profile.username ?? player.username} description={progressionError || "Your next great run is one match away."} action={<Link to="/lobby" className="button button-primary"><Crosshair size={16} /> FIND A MATCH <ArrowRight size={15} /></Link>} />
    <div className="welcome-strip"><div className="welcome-icon"><Zap size={18} /></div><div><b>THE GRID IS HEATING UP.</b><span>2,481 operators are online. Your squad could be next.</span></div><Link to="/lobby">DEPLOY NOW <ArrowRight size={14} /></Link><span className="welcome-decoration">04</span></div>
    <div className="dashboard-grid">
      <Panel className="profile-overview"><div className="panel-topline"><span>OPERATOR PROFILE</span><Link to="/profile">VIEW PROFILE <ArrowRight size={13} /></Link></div><div className="profile-overview-main"><Avatar name={profile.username ?? player.username} size="xl" className="profile-avatar" /><div className="profile-overview-info"><span className="rank-label">◆ {player.rank}</span><h2>{profile.username ?? player.username}</h2><span>LEVEL {profile.level ?? player.level} OPERATOR</span></div><div className="rank-mark"><Medal size={29} /></div></div><div className="xp-summary"><div><span>CAREER XP</span><b>{(profile.xp ?? player.xp).toLocaleString()} <i>/ {xpForNextLevel.toLocaleString()}</i></b></div><span>{xpForNextLevel ? `LEVEL ${(profile.level ?? player.level) + 1}` : "MAX LEVEL"} <ArrowRight size={12} /></span></div><ProgressBar value={xpRequiredThisLevel ? Math.round((xpProgress / xpRequiredThisLevel) * 100) : 100} /><div className="xp-footnote">{xpToNextLevel.toLocaleString()} XP TO NEXT LEVEL <span>LEVELS AUTO-UNLOCK</span></div></Panel>
      <Panel className="wallet-card"><div className="panel-topline"><span>YOUR WALLET</span><span className="wallet-live">SECURE</span></div><div className="coin-emblem">¢</div><div className="coin-value">{walletValue}</div><span className="coin-label">{wallet.error ? "BALANCE UNAVAILABLE" : "ARENA CREDITS"}</span>{wallet.error && <span className="wallet-error" role="alert">{wallet.error}</span>}<div className="wallet-activity"><span>RECENT REWARDS</span>{rewardHistoryError && <small className="wallet-error" role="alert">{rewardHistoryError}</small>}{rewardHistory.map((transaction) => <div key={transaction._id}><span>{transaction.description}</span><b className={transaction.status === "credited" ? "" : "reward-pending"}>{transaction.status === "credited" ? "+" : "…"}{transaction.coins}¢{transaction.xp > 0 ? ` · +${transaction.xp} XP` : ""}</b></div>)}</div><Link className="wallet-button" to="/characters"><Plus size={14} /> EXPLORE LOADOUT STORE</Link></Panel>
    </div>
    <div className="stats-grid">
      <Panel className="stat-card"><span className="stat-card-label"><Crosshair size={15} /> MATCHES PLAYED</span><strong>{matchesPlayed}</strong><span className="stat-card-note">ACROSS ALL MODES</span></Panel>
      <Panel className="stat-card"><span className="stat-card-label"><Trophy size={15} /> VICTORIES</span><strong>{winCount}</strong><span className="stat-card-note positive"><TrendingUp size={13} /> {winRate}% WIN RATE</span></Panel>
      <Panel className="stat-card"><span className="stat-card-label"><Flame size={15} /> CURRENT STREAK</span><strong>04 <i>W</i></strong><span className="stat-card-note">KEEP IT BURNING</span></Panel>
      <Panel className="stat-card"><span className="stat-card-label"><Zap size={15} /> TOTAL ELIMS</span><strong>{hasSession ? totalKills : "2,849"}</strong><span className="stat-card-note">{hasSession ? "CAREER KILLS" : "7.4 AVG / MATCH"}</span></Panel>
    </div>
    <div className="dashboard-lower">
      <Panel className="history-panel"><div className="panel-title-row"><div><span className="panel-kicker">RECENT ACTIVITY</span><h2>MATCH HISTORY</h2></div><Link to="/lobby" className="table-link">ALL MATCHES <ArrowRight size={14} /></Link></div>{historyError && <p className="wallet-error" role="alert">{historyError}</p>}<div className="match-table"><div className="match-table-head"><span>MODE</span><span>RESULT</span><span>K / D</span><span>REWARDS</span></div>{history.map((match, index) => <div className="match-row" key={`${match.mode}-${index}`}><div className="mode-cell"><span className={`mode-minimap mini-${index % 4}`}><Crosshair size={14} /></span><div><b>{match.mode}</b><span>{match.time}</span></div></div><span className={`match-result ${match.result === "VICTORY" ? "result-win" : "result-loss"}`}>{match.result}</span><b className="match-score">{match.score}</b><span className="match-reward">{match.xp}</span></div>)}</div></Panel>
      <Panel className="quickplay-panel"><div className="quickplay-art"><div className="quickplay-lines" /><span>01 / 04</span><Crosshair size={37} /></div><p className="panel-kicker">QUICK DEPLOY</p><h2>READY TO<br /><span>MAKE YOUR MARK?</span></h2><p>Jump into a live match and prove what you're made of.</p><Link to="/lobby" className="button button-primary button-full">FIND A MATCH <ArrowRight size={15} /></Link><Link to="/characters" className="quickplay-loadout">CHECK YOUR LOADOUT <ArrowRight size={13} /></Link></Panel>
    </div>
  </div>;
}
