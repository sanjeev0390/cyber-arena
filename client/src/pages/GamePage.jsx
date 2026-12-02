import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, Maximize, MessageSquare, Pause, Play, RotateCcw, Send, Shield,
  Signal, X,
} from "lucide-react";
import { GameCanvas } from "../components/game/GameCanvas.jsx";
import { useToast } from "../components/common/Toast.jsx";
import { starterCharacter, starterWeapon } from "../../../shared/catalogDefaults.js";
import { fetchInventory } from "../services/loadout.js";
import { fetchFriends } from "../services/social.js";

const ALLOWED_MODES = ["practice", "ffa", "tdm"];

const modeDetails = {
  practice: { title: "PRACTICE SIMULATION", subtitle: "ELIMINATE 15 HOSTILES · BOTS RESPAWN", color: "cyan" },
  ffa: { title: "FREE FOR ALL", subtitle: "FIRST TO 20 ELIMINATIONS WINS", color: "violet" },
  tdm: { title: "TEAM DEATHMATCH", subtitle: "BLUE TEAM VS RED TEAM · FIRST TO 30", color: "blue" },
};

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  return `${minutes}:${Math.ceil(seconds % 60).toString().padStart(2, "0")}`;
}

export function GamePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const requestedMode = searchParams.get("mode") ?? "practice";
  const mode = ALLOWED_MODES.includes(requestedMode) ? requestedMode : "practice";
  const requestedAction = searchParams.get("action") ?? "";
  const roomAction = requestedAction === "create" || requestedAction === "join" ? requestedAction : "";
  const privateRoom = roomAction === "create" && searchParams.get("private") === "1";
  const maxPlayers = Math.min(4, Math.max(2, Number(searchParams.get("maxPlayers")) || 4));
  const roomId = searchParams.get("room") ?? "";
  const [token] = useState(() => localStorage.getItem("arena.token") ?? "");
  const online = Boolean(roomAction);
  const [nickname] = useState(() => localStorage.getItem("arena.username") || "NOVA_ZERO");
  const [loadout, setLoadout] = useState({ character: starterCharacter, weapon: starterWeapon });
  const [loadoutLoading, setLoadoutLoading] = useState(Boolean(token && !online));
  const [loadoutError, setLoadoutError] = useState("");
  const [roomFriends, setRoomFriends] = useState([]);
  const [roomInviteTarget, setRoomInviteTarget] = useState("");
  const [roomChatDraft, setRoomChatDraft] = useState("");
  const [roomChatError, setRoomChatError] = useState("");
  const engineRef = useRef(null);
  const notify = useToast();
  const [game, setGame] = useState({
    mode,
    elapsed: 0,
    timeRemaining: 180,
    finished: false,
    paused: false,
    player: {
      health: starterCharacter.health,
      maxHealth: starterCharacter.health,
      ammo: starterWeapon.magazineCapacity,
      magazineCapacity: starterWeapon.magazineCapacity,
      weaponName: starterWeapon.name,
      abilityName: starterCharacter.specialAbility.name,
      kills: 0,
      deaths: 0,
      abilityCooldown: 0,
      reloadTimer: 0,
    },
    botsAlive: 0,
    teamScores: { blue: 0, red: 0 },
    online,
    phase: online ? "connecting" : "active",
    roomId: "",
    players: [],
    connectionStatus: online ? "connecting" : "local",
    connectionError: "",
  });
  useEffect(() => {
    if (!token || online) return undefined;
    let active = true;
    fetchInventory().then(({ inventory }) => {
      const character = inventory?.equippedItems?.character;
      const weapon = inventory?.equippedItems?.weapon;
      if (!character || !weapon) throw new Error("Equip a character and weapon before deploying.");
      if (active) setLoadout({ character, weapon });
    }).catch((error) => {
      if (active) setLoadoutError(error.message || "Unable to load your equipped items.");
    }).finally(() => {
      if (active) setLoadoutLoading(false);
    });
    return () => { active = false; };
  }, [online, token]);
  useEffect(() => {
    if (!online || !token) return undefined;
    let active = true;
    fetchFriends().then(({ friends }) => {
      if (active) setRoomFriends(friends);
    }).catch((error) => {
      if (active) setRoomChatError(error.message || "Unable to load your friends.");
    });
    return () => { active = false; };
  }, [online, token]);
  const details = modeDetails[game.mode] ?? modeDetails[mode];
  const handleConnection = useCallback((connection) => {
    setGame((current) => ({
      ...current,
      connectionStatus: connection.status,
      roomId: connection.roomId ?? current.roomId,
      mode: connection.mode ?? current.mode,
      connectionError: connection.error ?? "",
    }));
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (error) {
      console.error("Fullscreen request failed.", error);
    }
  };

  const exitGame = () => navigate("/lobby", { replace: true });
  const holdControl = (control) => (event) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    engineRef.current?.setControl(control, true);
  };
  const releaseControl = (control) => (event) => {
    event.preventDefault();
    engineRef.current?.setControl(control, false);
  };
  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(game.roomId);
      notify(`Room code ${game.roomId} copied.`);
    } catch {
      notify("Clipboard access is unavailable. Copy the room code manually.");
    }
  };
  const startPrivateMatch = () => {
    engineRef.current?.startMatch((response) => {
      if (!response?.ok) notify(response?.error ?? "Unable to start the match.");
    });
  };
  const inviteFriend = () => {
    if (!roomInviteTarget) return;
    engineRef.current?.inviteFriend(roomInviteTarget, (response) => {
      if (!response?.ok) {
        setRoomChatError(response?.error ?? "Unable to send room invitation.");
        return;
      }
      setRoomChatError("");
      notify("Room invitation sent.");
    });
  };
  const sendRoomMessage = (event) => {
    event.preventDefault();
    const text = roomChatDraft.trim();
    if (!text) return;
    engineRef.current?.sendRoomMessage(text, (response) => {
      if (!response?.ok) {
        setRoomChatError(response?.error ?? "Unable to send room message.");
        return;
      }
      setRoomChatDraft("");
      setRoomChatError("");
    });
  };
  const winnerName = game.players.find((player) => player.id === game.winnerId)?.username;
  const playerTeam = game.players.find((player) => player.id === game.playerId)?.team;
  const onlineWinnerTitle = game.winningTeam
    ? game.winningTeam === playerTeam ? "YOUR TEAM WINS." : "OPPOSING TEAM WINS."
    : game.winnerId === game.playerId ? "VICTORY." : game.winnerId ? "DEFEAT." : "MATCH DRAW.";

  return (
    <main className="live-game">
      {loadoutLoading
      ? <section className="game-overlay"><div className="game-menu-card"><span className="panel-kicker">LOADOUT CHECK</span><h1>PREPARING YOUR OPERATOR.</h1><p>Loading your saved character and weapon configuration.</p></div></section>
      : loadoutError
        ? <section className="game-overlay"><div className="game-menu-card"><span className="panel-kicker">LOADOUT UNAVAILABLE</span><h1>DEPLOYMENT PAUSED.</h1><p>{loadoutError}</p><div className="game-menu-actions"><Link className="button button-outline" to="/characters">CHARACTERS</Link><Link className="button button-primary" to="/weapons">WEAPONS</Link></div></div></section>
        : <GameCanvas mode={mode} nickname={nickname} character={loadout.character} weapon={loadout.weapon}
          roomAction={roomAction} roomId={roomId} privateRoom={privateRoom} maxPlayers={maxPlayers} token={token} onState={setGame}
          onConnection={handleConnection} engineRef={engineRef} />}
      <header className="live-game-top">
        <Link to="/lobby" className="game-exit"><ArrowLeft size={16} /><span>{online ? "LEAVE MATCH" : "EXIT TO LOBBY"}</span></Link>
        <div className={`game-mode-indicator game-mode-${details.color}`}><span className="live-pulse" /><div><b>{modeDetails[game.mode]?.title ?? details.title}</b><small>{modeDetails[game.mode]?.subtitle ?? details.subtitle}</small></div></div>
        <div className="game-top-actions">
          <div className="game-online"><Signal size={14} />{online ? `ONLINE · ${game.players.filter((player) => player.connected !== false).length}/${game.maxPlayers ?? 4}` : "LOCAL SIM"}</div>
          <button className="game-icon-button" aria-label="Toggle fullscreen" onClick={toggleFullscreen}><Maximize size={16} /></button>
          {online
            ? <Link to="/lobby" className="game-icon-button" aria-label="Leave match"><X size={16} /></Link>
            : <button className="game-icon-button game-pause-button" aria-label={game.paused ? "Resume match" : "Pause match"} onClick={() => engineRef.current?.setPaused(!game.paused)}>{game.paused ? <Play size={16} /> : <Pause size={16} />}</button>}
        </div>
      </header>
      {!online && !game.paused && !game.finished && game.elapsed < 2.5 && (
        <div className="game-start-hint"><Crosshair size={15} /> MOVE WITH WASD <i /> AIM + FIRE WITH MOUSE</div>
      )}
      {!game.paused && !game.finished && (!online || game.phase === "active") && (
        <div className="game-touch-controls" aria-label="Touch controls">
          <div className="touch-dpad">
            <button aria-label="Move up" onPointerDown={holdControl("up")} onPointerUp={releaseControl("up")} onPointerCancel={releaseControl("up")}><ArrowUp size={18} /></button>
            <button aria-label="Move left" onPointerDown={holdControl("left")} onPointerUp={releaseControl("left")} onPointerCancel={releaseControl("left")}><ArrowLeft size={18} /></button>
            <button aria-label="Move down" onPointerDown={holdControl("down")} onPointerUp={releaseControl("down")} onPointerCancel={releaseControl("down")}><ArrowDown size={18} /></button>
            <button aria-label="Move right" onPointerDown={holdControl("right")} onPointerUp={releaseControl("right")} onPointerCancel={releaseControl("right")}><ArrowRight size={18} /></button>
          </div>
          <div className="touch-actions">
            <button aria-label="Reload weapon" onClick={() => engineRef.current?.reload()}>RELOAD</button>
            <button aria-label="Use special ability" onClick={() => engineRef.current?.useAbility()}>ABILITY</button>
          </div>
        </div>
      )}
      {online && ((!game.finished && game.phase !== "active") ||
        game.connectionStatus === "error" || game.connectionStatus === "disconnected") && !game.finished && (
        <section className="game-overlay">
          <div className="game-menu-card">
            <span className="panel-kicker">{game.phase === "countdown" ? "MATCH STARTING" : game.connectionStatus === "error" ? "ROOM ERROR" : "ONLINE ROOM"}</span>
            <h1>{game.connectionStatus === "disconnected"
              ? "CONNECTION LOST."
              : game.connectionStatus === "error"
                ? game.phase === "active" ? "MATCH SERVICE ERROR." : "ROOM UNAVAILABLE."
              : game.phase === "countdown" ? `DEPLOYING IN ${game.startsIn || 1}...` : "WAITING FOR SQUAD."}</h1>
            <p>{game.connectionError || (game.phase === "countdown"
              ? "The server is locking the arena. Get ready to deploy."
              : game.isPrivate ? "Invite friends with this code. The room owner starts the match when the squad is ready."
                : "Share the code below. The match starts when another operator joins.")}</p>
            {game.roomId && <button className="room-code-display" onClick={copyRoomCode} aria-label={`Copy room code ${game.roomId}`}>
              ROOM CODE <b>{game.roomId}</b><small>CLICK TO COPY</small>
            </button>}
            <div className="online-room-roster">
              {game.players.map((player) => <span key={player.id}>{player.username} · {player.team.toUpperCase()}</span>)}
              {game.players.length === 0 && <span>CONNECTING TO GAME SERVER…</span>}
            </div>
            {game.isPrivate && game.phase === "waiting" && game.ownerId === game.playerId && <>
              <div className="game-menu-actions">
                <select aria-label="Select friend to invite" value={roomInviteTarget} onChange={(event) => setRoomInviteTarget(event.target.value)}>
                  <option value="">INVITE A FRIEND</option>
                  {roomFriends.filter(({ user }) => user.online).map(({ user }) => <option key={user._id} value={user._id}>{user.username} · ONLINE</option>)}
                </select>
                <button className="button button-outline" disabled={!roomInviteTarget} onClick={inviteFriend}>INVITE</button>
                <button className="button button-primary" disabled={game.players.length < 2} onClick={startPrivateMatch}><Play size={14} /> START MATCH</button>
              </div>
            </>}
            {roomChatError && <p className="room-chat-error" role="alert">{roomChatError}</p>}
            <div className="game-menu-actions">
              <button className="button button-outline" onClick={exitGame}><X size={15} /> LEAVE ROOM</button>
              {game.connectionStatus === "error" && !token && <Link className="button button-primary" to="/login">SIGN IN</Link>}
            </div>
          </div>
        </section>
      )}
      {online && game.roomId && game.connectionStatus === "joined" && <section className="room-chat-panel" aria-label="Room chat">
        <div className="room-chat-heading"><MessageSquare size={14} /> ROOM CHAT</div>
        <div className="room-chat-messages">{(game.roomMessages ?? []).slice(-12).map((message) => <p key={message.id}><b>{message.sender.username}</b> {message.text}<time>{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time></p>)}</div>
        <form onSubmit={sendRoomMessage}><input aria-label="Room message" maxLength={500} value={roomChatDraft} onChange={(event) => setRoomChatDraft(event.target.value)} placeholder="Message room…" /><button aria-label="Send room message" type="submit"><Send size={14} /></button></form>
      </section>}
      {game.paused && (
        <section className="game-overlay">
          <div className="game-menu-card">
            <span className="panel-kicker">{game.finished ? online ? "MATCH COMPLETE" : "SIMULATION COMPLETE" : "OPERATOR PAUSED"}</span>
            <h1>{game.finished ? online ? onlineWinnerTitle : (game.mode === "tdm"
              ? game.teamScores.blue >= 30 ? "BLUE TEAM WINS." : game.teamScores.red >= 30 ? "RED TEAM WINS." : "TIME EXPIRED."
              : game.player.kills >= (game.mode === "practice" ? 15 : 20) ? "ARENA CLEARED." : "TIME EXPIRED.") : "CATCH YOUR BREATH."}</h1>
            <p>{game.finished ? online
              ? `${winnerName ? `${winnerName} takes the match. ` : ""}Server-verified results have been saved to player records.`
              : "The round is over. Reset the arena or lock in your results and redeploy."
              : "Your operator is safe while the simulation is paused."}</p>
            <div className="game-result-stats">
              <span><b>{game.player.kills}</b> ELIMINATIONS</span>
              <span><b>{game.player.deaths}</b> DEATHS</span>
              <span><b>{formatTime(game.elapsed)}</b> TIME ALIVE</span>
            </div>
            <div className="game-menu-actions">
              {!online && !game.finished && <button className="button button-primary" onClick={() => engineRef.current?.setPaused(false)}><Play size={15} /> RESUME MATCH</button>}
              {!online && <button className={game.finished ? "button button-primary" : "button button-outline"} onClick={() => engineRef.current?.restart()}><RotateCcw size={15} /> RESTART SIM</button>}
              <button className="button button-outline" onClick={exitGame}><X size={15} /> EXIT TO LOBBY</button>
            </div>
            {!online && !game.finished && <span className="pause-shortcut"><kbd>ESC</kbd> TO RESUME</span>}
          </div>
        </section>
      )}
      <div className="game-edge-controls" aria-hidden="true"><span><Shield size={12} /> {online ? "SERVER-AUTHORITATIVE MATCH · RESULTS SAVED" : "LOCAL SIMULATION · NOT RANKED"}</span><span>{online ? "NET BUILD 0.2.0" : "SIM BUILD 0.1.0"}</span></div>
    </main>
  );
}
