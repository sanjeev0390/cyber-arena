import { useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, Medal, Trophy } from "lucide-react";
import { Avatar, PageHeading, Panel } from "../components/common/UI.jsx";
import { fetchLeaderboard } from "../services/progression.js";

const periods = [{ id: "global", label: "GLOBAL" }, { id: "weekly", label: "WEEKLY" }, { id: "monthly", label: "MONTHLY" }];
const medals = ["gold", "silver", "bronze"];

function tierForRank(rank) {
  if (rank <= 3) return "RADIANT";
  if (rank <= 10) return "DIAMOND";
  if (rank <= 25) return "PLATINUM";
  return "GOLD";
}

export function LeaderboardPage() {
  const [period, setPeriod] = useState("global");
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ entries: [], pagination: { pages: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchLeaderboard({ period, page, limit: 10 }).then((result) => {
      if (active) {
        setData(result);
        setError("");
      }
    }).catch((requestError) => {
      if (active) setError(requestError.message || "Unable to load rankings.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [period, page]);

  const userId = localStorage.getItem("arena.userId");
  const ownEntry = data.entries.find((entry) => (entry._id ?? entry.userId) === userId);
  const changePeriod = (nextPeriod) => {
    setPeriod(nextPeriod);
    setPage(1);
  };
  return <div className="leaderboard-page"><PageHeading eyebrow="THE BEST OF THE BEST" title={<>PROVE YOUR</>} highlight="DOMINANCE." description="Career rankings show total wins and kills. Weekly and monthly boards use matches in each period." action={<div className="leaderboard-period">{periods.map((item) => <button key={item.id} className={period === item.id ? "period-active" : ""} onClick={() => changePeriod(item.id)}>{item.label}</button>)}</div>} />
    <div className="leaderboard-hero"><div className="leaderboard-hero-grid" /><div className="leaderboard-hero-icon"><Trophy size={47} strokeWidth={0.9} /></div><div><span>CAREER · {period.toUpperCase()} RANKINGS</span><h2>THE GRID REMEMBERS.</h2><p>Ranked by wins, then eliminations. Will your name make the cut?</p></div><div className="leaderboard-season-time"><span>{loading ? "RANKINGS" : `${data.pagination.total ?? 0} OPERATORS`}</span><b>{loading ? "LOADING" : error ? "UNAVAILABLE" : "LIVE"}</b></div></div>
    <div className="leaderboard-layout"><Panel className="leaderboard-panel"><div className="leaderboard-title"><div><span className="panel-kicker">TOP OPERATORS</span><h2>{period === "global" ? "GLOBAL RANKING" : `${period.toUpperCase()} RANKING`}</h2></div><span>PAGE {page} <i>·</i> LIVE</span></div>{error && <p className="wallet-error" role="alert">{error}</p>}<div className="leaderboard-table"><div className="leaderboard-table-head"><span>RANK</span><span>OPERATOR</span><span>RATING</span><span>TIER</span></div>{!loading && !error && data.entries.map((entry) => {
      const rank = entry.rank;
      const entryName = entry.username;
      const isSelf = (entry._id ?? entry.userId) === userId;
      const tier = tierForRank(rank);
      return <div key={entry._id ?? entry.userId} className={`leaderboard-row ${isSelf ? "leaderboard-self" : ""}`}><span className={`leader-place ${medals[rank - 1] ? `place-${medals[rank - 1]}` : ""}`}>{rank <= 3 ? <Medal size={17} /> : `#${String(rank).padStart(2, "0")}`}</span><div className="leader-operator"><Avatar name={entryName} size="sm" /><span><b>{entryName}</b>{isSelf && <i>YOU</i>}<small>LEVEL {entry.level} · {entry.totalWins ?? entry.wins} W · {entry.totalKills ?? entry.kills} K</small></span></div><b className="leader-rating">{Number(entry.rating ?? 0).toLocaleString()}</b><span className={`leader-tier tier-${tier.toLowerCase()}`}>{tier}</span></div>;
    })}{!loading && !error && data.entries.length === 0 && <p className="leaderboard-empty">No completed matches have been ranked yet.</p>}</div><div className="leaderboard-more"><button disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))}><ArrowLeft size={14} /> PREVIOUS</button><span>PAGE {page} OF {Math.max(data.pagination.pages ?? 0, 1)}</span><button disabled={loading || page >= (data.pagination.pages ?? 0)} onClick={() => setPage((value) => value + 1)}>NEXT <ArrowRight size={14} /></button></div></Panel>
      <aside className="leaderboard-aside"><Panel className="your-rank-card"><span className="panel-kicker">YOUR CURRENT STANDING</span>{ownEntry ? <><div className="your-rank-number">#<b>{ownEntry.rank}</b></div><span className="your-rank-period">{period.toUpperCase()} RANK</span><div className="your-rank-divider" /><div className="your-rating"><span>CAREER WINS · KILLS</span><b>{ownEntry.totalWins ?? ownEntry.wins} · {ownEntry.totalKills ?? ownEntry.kills}</b><small>LEVEL {ownEntry.level}</small></div></> : <p>{userId ? "Play matches to appear on the board." : "Sign in and play matches to see your standing."}</p>}</Panel><Panel className="rank-guide"><span className="panel-kicker">RANK DIVISIONS</span><h3>CLIMB THE LADDER</h3>{[["RADIANT", "Top 3", "radiant"], ["DIAMOND", "Top 10", "diamond"], ["PLATINUM", "Top 25", "platinum"], ["GOLD", "Others", "gold"]].map(([name, range, tier]) => <div className={`rank-guide-row tier-${tier}`} key={name}><span><i />{name}</span><small>{range}</small></div>)}</Panel></aside></div>
  </div>;
}
