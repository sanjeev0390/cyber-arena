import { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, Crosshair, Flame, Medal, Share2, Shield, Star, Trophy, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { Avatar, PageHeading, Panel, ProgressBar } from "../components/common/UI.jsx";
import { useToast } from "../components/common/Toast.jsx";
import { matches, player } from "../data/mockData.js";
import { fetchMatchHistory, fetchProgression } from "../services/progression.js";

const achievements = [
  { title: "FIRST BLOOD", description: "Score your first elimination", Icon: Crosshair, complete: true, progress: "1 / 1" },
  { title: "SQUAD GOALS", description: "Win 25 team matches", Icon: Shield, complete: true, progress: "25 / 25" },
  { title: "NIGHT OWL", description: "Play 50 matches after dark", Icon: Star, complete: false, progress: "38 / 50" },
  { title: "UNTOUCHABLE", description: "Win 5 matches without a loss", Icon: Medal, complete: false, progress: "3 / 5" },
];
const achievementIcons = {
  first_blood: Crosshair,
  first_victory: Trophy,
  kills_10: Zap,
  kills_50: Flame,
  matches_100: Medal,
  unstoppable: Shield,
};

export function ProfilePage() {
  const [activeTab, setActiveTab] = useState("OVERVIEW");
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState("");
  const [matchHistory, setMatchHistory] = useState(matches);
  const notify = useToast();
  useEffect(() => {
    if (!localStorage.getItem("arena.token")) return undefined;
    let active = true;
    fetchProgression().then(({ progression }) => {
      if (active) setProfile(progression);
    }).catch((error) => {
      if (active) setProfileError(error.message || "Unable to load player progression.");
    });
    fetchMatchHistory({ limit: 20 }).then(({ matches: rows }) => {
      if (!active) return;
      const userId = localStorage.getItem("arena.userId");
      setMatchHistory(rows.map((match) => {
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
    }).catch((error) => {
      if (active) setProfileError(error.message || "Unable to load match history.");
    });
    return () => { active = false; };
  }, []);
  const currentPlayer = profile ?? player;
  const careerMatches = currentPlayer.totalMatches ?? player.matches;
  const careerWins = currentPlayer.wins ?? player.wins;
  const careerKills = currentPlayer.kills ?? 0;
  const careerWinRate = careerMatches ? Math.round((careerWins / careerMatches) * 100) : 0;
  const currentAchievements = profile?.achievements?.map((achievement) => ({
    ...achievement,
    title: achievement.title.toUpperCase(),
    Icon: achievementIcons[achievement.key] ?? Star,
    complete: Boolean(achievement.unlockedAt),
    progress: `${achievement.progress} / ${achievement.target}`,
  })) ?? achievements;
  const xpLevelRange = profile?.xpRequiredThisLevel ?? player.nextLevelXp;
  const currentXpProgress = profile?.xpProgress ?? player.xp;
  const nextLevelXp = profile?.xpToNextLevel ?? player.nextLevelXp - player.xp;
  const copyProfile = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/profile`);
      notify("Profile link copied to clipboard.");
    } catch {
      notify("Profile link: /profile");
    }
  };
  return <div className="profile-page"><PageHeading eyebrow="OPERATOR DOSSIER" title={<>YOUR LEGACY,</>} highlight="IN FOCUS." description={profileError || "The arena sees every fight. Here's what you've made of them."} action={<button className="button button-outline" onClick={copyProfile}><Share2 size={15} /> SHARE PROFILE</button>} />
    <Panel className="profile-hero"><div className="profile-hero-pattern" /><div className="profile-hero-content"><Avatar name={currentPlayer.username} size="xxl" className="profile-avatar" /><div className="profile-hero-info"><span className="profile-kicker"><BadgeCheck size={14} /> VERIFIED OPERATOR <i>·</i> ONLINE</span><h2>{currentPlayer.username}</h2><span className="profile-level">LEVEL {currentPlayer.level} <i>·</i> {player.rank}</span></div><div className="profile-hero-actions"><span>MEMBER SINCE <b>SEASON 01</b></span><Link className="profile-edit-link" to="/settings">EDIT PROFILE <ArrowRight size={13} /></Link></div></div><div className="profile-xp"><span>CAREER EXPERIENCE <b>{(currentPlayer.xp ?? player.xp).toLocaleString()} XP</b></span><ProgressBar value={xpLevelRange ? Math.round((currentXpProgress / xpLevelRange) * 100) : 100} /><small>{nextLevelXp.toLocaleString()} XP TO {nextLevelXp ? `LEVEL ${currentPlayer.level + 1}` : "MAX LEVEL"}</small></div></Panel>
    <div className="profile-tabs">{["OVERVIEW", "ACHIEVEMENTS", "MATCH HISTORY"].map((tab) => <button key={tab} className={activeTab === tab ? "profile-tab-active" : ""} onClick={() => setActiveTab(tab)}>{tab}{tab === "ACHIEVEMENTS" && <span>{currentAchievements.filter((item) => item.complete).length}/{currentAchievements.length}</span>}</button>)}</div>
    {activeTab === "OVERVIEW" && <div className="profile-content-grid"><Panel className="profile-stat-panel"><div className="panel-title-row"><div><span className="panel-kicker">CAREER PERFORMANCE</span><h2>THE NUMBERS</h2></div><Trophy size={18} /></div><div className="career-stats"><div><span><Crosshair size={14} /> MATCHES PLAYED</span><b>{careerMatches}</b></div><div><span><Trophy size={14} /> VICTORIES</span><b>{careerWins}</b></div><div><span><Flame size={14} /> WIN RATE</span><b>{careerWinRate}<small>%</small></b></div><div><span><Zap size={14} /> TOTAL ELIMS</span><b>{profile ? careerKills : "2,849"}</b></div></div><div className="career-detail"><span>LEVEL <b>{currentPlayer.level}</b></span><span>TOTAL LOSSES <b>{currentPlayer.losses ?? 0}</b></span><span>CAREER XP <b>{(currentPlayer.xp ?? player.xp).toLocaleString()}</b></span></div></Panel><Panel className="profile-achievement-panel"><div className="panel-title-row"><div><span className="panel-kicker">MILESTONES</span><h2>ACHIEVEMENTS <span className="friend-count">{currentAchievements.filter((item) => item.complete).length} / {currentAchievements.length}</span></h2></div><button className="text-button" onClick={() => setActiveTab("ACHIEVEMENTS")}>VIEW ALL <ArrowRight size={12} /></button></div><div className="achievement-list">{currentAchievements.slice(0, 3).map((achievement) => <div className="achievement-row" key={achievement.title}><span className={`achievement-icon ${achievement.complete ? "achievement-complete" : ""}`}><achievement.Icon size={18} /></span><div><b>{achievement.title}</b><span>{achievement.description}</span></div><small>{achievement.progress}</small></div>)}</div></Panel></div>}
    {activeTab === "ACHIEVEMENTS" && <div className="achievement-grid">{currentAchievements.map((achievement) => <Panel className={`achievement-card ${achievement.complete ? "achievement-card-complete" : ""}`} key={achievement.title}><div className="achievement-card-icon"><achievement.Icon size={24} /></div><span className="panel-kicker">{achievement.complete ? "UNLOCKED" : "IN PROGRESS"}</span><h3>{achievement.title}</h3><p>{achievement.description}</p><div className="achievement-progress"><ProgressBar value={Number(achievement.progress.split("/")[0]) / Number(achievement.progress.split("/")[1]) * 100} /><span>{achievement.progress}</span></div></Panel>)}</div>}
    {activeTab === "MATCH HISTORY" && <Panel className="profile-history"><div className="match-table"><div className="match-table-head"><span>MODE</span><span>RESULT</span><span>K / D</span><span>REWARDS</span></div>{matchHistory.map((match, index) => <div className="match-row" key={`${match.mode}-${index}`}><div className="mode-cell"><span className={`mode-minimap mini-${index % 4}`}><Crosshair size={14} /></span><div><b>{match.mode}</b><span>{match.time}</span></div></div><span className={`match-result ${match.result === "VICTORY" ? "result-win" : "result-loss"}`}>{match.result}</span><b className="match-score">{match.score}</b><span className="match-reward">{match.xp}</span></div>)}</div></Panel>}
  </div>;
}
