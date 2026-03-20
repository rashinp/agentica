import { useState, useEffect, useRef } from "react";
import type { WorldState } from "@agentica/shared";
import { UI } from "./styles";

interface NotificationToastsProps {
  worldState: WorldState;
}

interface Toast {
  id: string;
  icon: string;
  text: string;
  color: string;
  createdAt: number;
}

const TOAST_DURATION = 5000;

export function NotificationToasts({ worldState }: NotificationToastsProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const prevMsgCount = useRef(worldState.messages.length);
  const prevWarCount = useRef(worldState.warDeclarations?.length ?? 0);
  const prevTreatyCount = useRef(worldState.treaties?.length ?? 0);
  const prevDisasterCount = useRef(worldState.disasters?.length ?? 0);
  const agentNames = new Map(worldState.agents.map(a => [a.id, { name: a.name, color: a.color }]));

  useEffect(() => {
    const newToasts: Toast[] = [];

    // New messages (broadcasts only, to avoid toast spam)
    const currentMsgCount = worldState.messages.length;
    if (currentMsgCount > prevMsgCount.current) {
      const newMsgs = worldState.messages.slice(prevMsgCount.current);
      for (const msg of newMsgs) {
        if (!msg.toAgentId) {
          const from = agentNames.get(msg.fromAgentId);
          newToasts.push({
            id: `msg-${msg.id}`,
            icon: "\u{1F4E2}",
            text: `${from?.name || "?"}: ${msg.content.slice(0, 80)}`,
            color: from?.color || UI.colors.text,
            createdAt: Date.now(),
          });
        }
      }
    }
    prevMsgCount.current = currentMsgCount;

    // New war declarations
    const currentWarCount = worldState.warDeclarations?.length ?? 0;
    if (currentWarCount > prevWarCount.current) {
      const newWars = (worldState.warDeclarations || []).slice(prevWarCount.current);
      for (const war of newWars) {
        const atk = agentNames.get(war.attackerId);
        const def = agentNames.get(war.defenderId);
        newToasts.push({
          id: `war-${war.id}`,
          icon: "\u{2694}\u{FE0F}",
          text: `${atk?.name || "?"} declared war on ${def?.name || "?"}`,
          color: UI.colors.danger,
          createdAt: Date.now(),
        });
      }
    }
    prevWarCount.current = currentWarCount;

    // New treaties
    const currentTreatyCount = worldState.treaties?.length ?? 0;
    if (currentTreatyCount > prevTreatyCount.current) {
      const newTreaties = (worldState.treaties || []).slice(prevTreatyCount.current);
      for (const treaty of newTreaties) {
        const a = agentNames.get(treaty.agentAId);
        const b = agentNames.get(treaty.agentBId);
        newToasts.push({
          id: `treaty-${treaty.id}`,
          icon: "\u{1F91D}",
          text: `${a?.name || "?"} and ${b?.name || "?"} signed a ${treaty.type.replace("_", " ")}`,
          color: UI.colors.accent,
          createdAt: Date.now(),
        });
      }
    }
    prevTreatyCount.current = currentTreatyCount;

    // New disasters
    const currentDisasterCount = worldState.disasters?.length ?? 0;
    if (currentDisasterCount > prevDisasterCount.current) {
      const newDisasters = (worldState.disasters || []).slice(prevDisasterCount.current);
      for (const d of newDisasters) {
        newToasts.push({
          id: `disaster-${d.id}`,
          icon: "\u{1F30B}",
          text: `${d.type.toUpperCase()} strikes! Severity ${d.severity}`,
          color: UI.colors.warning,
          createdAt: Date.now(),
        });
      }
    }
    prevDisasterCount.current = currentDisasterCount;

    if (newToasts.length > 0) {
      setToasts(prev => [...prev, ...newToasts].slice(-8));
    }
  }, [worldState.messages.length, worldState.warDeclarations?.length, worldState.treaties?.length, worldState.disasters?.length]);

  // Expire old toasts
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setToasts(prev => prev.filter(t => now - t.createdAt < TOAST_DURATION));
    }, 500);
    return () => clearInterval(interval);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div style={{
      position: "absolute",
      bottom: 60,
      left: 16,
      display: "flex",
      flexDirection: "column",
      gap: 6,
      zIndex: 80,
      pointerEvents: "none",
    }}>
      {toasts.map((toast) => {
        const age = Date.now() - toast.createdAt;
        const fadeOut = age > TOAST_DURATION - 800;
        return (
          <div
            key={toast.id}
            style={{
              ...UI.glass,
              padding: "8px 14px",
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontFamily: UI.font.family,
              fontSize: UI.font.size.sm,
              color: UI.colors.text,
              maxWidth: 380,
              opacity: fadeOut ? 0.3 : 1,
              transform: `translateX(${fadeOut ? -20 : 0}px)`,
              transition: "opacity 0.5s, transform 0.5s",
              borderLeft: `3px solid ${toast.color}`,
            }}
          >
            <span style={{ fontSize: 16, flexShrink: 0 }}>{toast.icon}</span>
            <span style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}>
              {toast.text}
            </span>
          </div>
        );
      })}
    </div>
  );
}
