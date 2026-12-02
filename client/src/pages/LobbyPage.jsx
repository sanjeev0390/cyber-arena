import { useState } from "react";
import { ArrowRight, Check, Clock3, Crosshair, Gamepad2, Plus, Radio, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Modal, PageHeading, Panel } from "../components/common/UI.jsx";
import { useToast } from "../components/common/Toast.jsx";
import { SocialPanel } from "../components/social/SocialPanel.jsx";

const modes = [
  { id: "district", name: "NEON DISTRICT", type: "TEAM DEATHMATCH", players: "2–4 PLAYERS", time: "3 MIN", color: "cyan", description: "Control the streets. First team to 30 eliminations takes it." },
  { id: "practice", name: "PRACTICE SIM", type: "TRAINING", players: "SOLO + BOTS", time: "3 MIN", color: "violet", description: "Warm up against combat bots. Learn the map and tune your aim." },
  { id: "overclock", name: "OVERCLOCK", type: "FREE FOR ALL", players: "2–4 PLAYERS", time: "3 MIN", color: "orange", description: "All signal, all targets. First operator to 20 eliminations wins." },
];

export function LobbyPage() {
  const [selectedMode, setSelectedMode] = useState("district");
  const [onlineMode, setOnlineMode] = useState("ffa");
  const [roomCode, setRoomCode] = useState("");
  const [modal, setModal] = useState("");
  const [privateRoom, setPrivateRoom] = useState(true);
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [activeFilter, setActiveFilter] = useState("ALL MODES");
  const navigate = useNavigate();
  const notify = useToast();
  const availableModes = modes.filter((mode) =>
    activeFilter === "ALL MODES" ||
    (activeFilter === "TRAINING" ? mode.type === "TRAINING" : mode.type === activeFilter),
  );
  const launchMode = (modeId) => navigate(`/game?mode=${modeId === "district" ? "tdm" : modeId === "overclock" ? "ffa" : "practice"}`);
  return <div className="lobby-page">
    <PageHeading eyebrow="DEPLOYMENT BAY" title={<>FIND YOUR</>} highlight="NEXT FIGHT." description="Pick a mode, gather your squad, and drop into the grid." action={<><button className="button button-outline" onClick={() => setModal("join")}><Radio size={16} /> JOIN ROOM</button><button className="button button-primary" onClick={() => setModal("create")}><Plus size={16} /> CREATE ROOM</button></>} />
    <div className="lobby-summary"><div className="lobby-summary-live"><span className="live-pulse" /><div><b>2,481</b><span>OPERATORS ONLINE</span></div></div><i /><div className="lobby-summary-live"><Gamepad2 size={19} /><div><b>186</b><span>ACTIVE MATCHES</span></div></div><div className="lobby-summary-note">MATCHMAKING STATUS <b>OPTIMAL</b></div></div>
    <div className="lobby-layout">
      <section className="mode-section"><div className="section-heading-row compact"><div><p className="section-eyebrow">CHOOSE YOUR BATTLE</p><h2>AVAILABLE MODES</h2></div><div className="filter-tabs">{["ALL MODES", "TEAM DEATHMATCH", "TRAINING", "FREE FOR ALL"].map((filter) => <button key={filter} className={activeFilter === filter ? "filter-active" : ""} onClick={() => setActiveFilter(filter)}>{filter === "TEAM DEATHMATCH" ? "TDM" : filter === "FREE FOR ALL" ? "FFA" : filter === "TRAINING" ? "PRACTICE" : "ALL"}</button>)}</div></div>
        <div className="mode-cards">{availableModes.map((mode) => <article key={mode.id} className={`mode-card mode-${mode.color} ${selectedMode === mode.id ? "mode-selected" : ""}`} onClick={() => setSelectedMode(mode.id)}><div className="mode-art"><div className="mode-art-grid" /><Crosshair size={33} strokeWidth={1} /><span className="mode-art-code">CA // {mode.id.toUpperCase()}</span><span className="mode-status-pill"><i /> READY</span></div><div className="mode-card-body"><div className="mode-title-row"><div><span className="mode-type">{mode.type}</span><h3>{mode.name}</h3></div><button className={`mode-check ${selectedMode === mode.id ? "mode-check-on" : ""}`} aria-label={`Select ${mode.name}`} onClick={(event) => { event.stopPropagation(); setSelectedMode(mode.id); }}>{selectedMode === mode.id && <Check size={14} />}</button></div><p>{mode.description}</p><div className="mode-meta"><span><Users size={14} /> {mode.players}</span><span><Clock3 size={14} /> {mode.time}</span><span>{mode.type === "TRAINING" ? "NO RANK / NO PRESSURE" : "LOCAL BOTS SIM"}</span></div></div></article>)}</div>
        <div className="mode-deploy-row"><span><span className="live-pulse" /> LOCAL SIMULATION READY</span><button className="button button-primary button-large" onClick={() => launchMode(selectedMode)}>DEPLOY TO {modes.find((mode) => mode.id === selectedMode)?.name} <ArrowRight size={16} /></button></div>
      </section>
      <aside className="lobby-aside"><SocialPanel notify={notify} /></aside>
    </div>
    {modal === "create" && <Modal title="CREATE ONLINE ROOM" onClose={() => setModal("")}><p className="modal-copy">Create a server-authoritative room. Private rooms require the owner to start once at least two players are ready.</p><div className="modal-form"><label className="form-field"><span>GAME MODE</span><select value={onlineMode} onChange={(event) => setOnlineMode(event.target.value)}><option value="ffa">FREE FOR ALL</option><option value="tdm">TEAM DEATHMATCH</option></select></label><label className="form-field"><span>PLAYER LIMIT</span><select value={maxPlayers} onChange={(event) => setMaxPlayers(Number(event.target.value))}><option value={2}>2 PLAYERS</option><option value={3}>3 PLAYERS</option><option value={4}>4 PLAYERS</option></select></label><label className="private-room-toggle"><input type="checkbox" checked={privateRoom} onChange={(event) => setPrivateRoom(event.target.checked)} /><span>PRIVATE ROOM <small>Join with its invite code only</small></span></label><div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setModal("")}>CANCEL</button><button className="button button-primary" onClick={() => navigate(`/game?mode=${onlineMode}&action=create&private=${privateRoom ? "1" : "0"}&maxPlayers=${maxPlayers}`)}><Plus size={15} /> CREATE ROOM</button></div></div></Modal>}
    {modal === "join" && <Modal title="JOIN ONLINE ROOM" onClose={() => setModal("")}><p className="modal-copy">Enter the six-character room code shared by the room host. Rooms support up to four authenticated players.</p><div className="modal-form"><label className="form-field"><span>ROOM CODE</span><input aria-label="Room code" autoComplete="off" maxLength={6} placeholder="E.G. A7K2QX" value={roomCode} onChange={(event) => setRoomCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} /></label><div className="modal-actions"><button className="button button-outline" onClick={() => setModal("")}>CANCEL</button><button className="button button-primary" disabled={roomCode.length !== 6} onClick={() => navigate(`/game?mode=ffa&action=join&room=${encodeURIComponent(roomCode)}`)}>JOIN ROOM <ArrowRight size={15} /></button></div></div></Modal>}
  </div>;
}
