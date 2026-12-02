import { useEffect, useRef } from "react";
import { createGameEngine } from "../../game-engine/createGameEngine.js";

export function GameCanvas({
  mode, nickname, character, weapon, roomAction, roomId, privateRoom, maxPlayers, token, onState, onConnection, engineRef,
}) {
  const canvasRef = useRef(null);
  const onStateRef = useRef(onState);
  onStateRef.current = onState;

  useEffect(() => {
    if (!canvasRef.current) return undefined;
    const engine = createGameEngine(canvasRef.current, {
      mode,
      nickname,
      character,
      weapon,
      roomAction,
      roomId,
      privateRoom,
      maxPlayers,
      token,
      onState: (state) => onStateRef.current(state),
      onConnection,
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [character, engineRef, maxPlayers, mode, nickname, onConnection, privateRoom, roomAction, roomId, token, weapon]);

  return <canvas ref={canvasRef} className="game-canvas" aria-label="Cyber Arena game arena" tabIndex={0} />;
}
