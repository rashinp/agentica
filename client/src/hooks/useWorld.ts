import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import type { WorldState } from "@agentica/shared";

const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3001";

let socket: Socket | null = null;

function getSocket(): Socket {
  if (!socket) {
    socket = io(SERVER_URL);
  }
  return socket;
}

export function useWorld() {
  const [worldState, setWorldState] = useState<WorldState | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const s = getSocket();
    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    s.on("world:update", (state: WorldState) => setWorldState(state));

    return () => {
      s.off("connect");
      s.off("disconnect");
      s.off("world:update");
    };
  }, []);

  useEffect(() => {
    fetch(`${SERVER_URL}/world/state`)
      .then((r) => r.json())
      .then((state) => {
        if (!worldState) setWorldState(state);
      })
      .catch(console.error);
  }, []);

  return { worldState, connected };
}
