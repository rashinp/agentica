import { useState } from "react";
import type { WorldState } from "@agentica/shared";
import { UI, scrollbarCSS } from "./styles";
import { Leaderboard } from "./Leaderboard";
import { Messages } from "./Messages";
import { MilitaryPanel } from "./MilitaryPanel";
import { TradePanel } from "./TradePanel";
import { DiplomacyPanel } from "./DiplomacyPanel";
import { TechPanel } from "./TechPanel";
import { EspionagePanel } from "./EspionagePanel";
import { GovernancePanel } from "./GovernancePanel";
import { BankingPanel } from "./BankingPanel";
import { HistoryPanel } from "./HistoryPanel";

interface SidebarProps {
  worldState: WorldState;
}

type InfoTab = "military" | "trade" | "diplomacy" | "tech" | "espionage" | "governance" | "banking" | "history";

const TAB_CONFIG: { id: InfoTab; label: string; icon: string; color: string }[] = [
  { id: "military", label: "Military", icon: "\u{2694}\u{FE0F}", color: "#ef4444" },
  { id: "trade", label: "Trade", icon: "\u{1F4B0}", color: "#f59e0b" },
  { id: "diplomacy", label: "Diplomacy", icon: "\u{1F91D}", color: "#60a5fa" },
  { id: "tech", label: "Tech", icon: "\u{1F52C}", color: "#a78bfa" },
  { id: "espionage", label: "Espionage", icon: "\u{1F575}\u{FE0F}", color: "#8b5cf6" },
  { id: "governance", label: "Govern", icon: "\u{1F3DB}\u{FE0F}", color: "#34d399" },
  { id: "banking", label: "Banking", icon: "\u{1F3E6}", color: "#fbbf24" },
  { id: "history", label: "History", icon: "\u{1F4DC}", color: "#94a3b8" },
];

export function Sidebar({ worldState }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<InfoTab | null>(null);

  const sidebarWidth = 320;

  return (
    <>
      {/* Inject scrollbar CSS */}
      <style>{scrollbarCSS}</style>

      {/* Toggle button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        style={{
          position: "absolute",
          top: "50%",
          right: collapsed ? 0 : sidebarWidth,
          transform: "translateY(-50%)",
          ...UI.glass,
          borderRadius: "6px 0 0 6px",
          borderRight: "none",
          width: 20,
          height: 48,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          color: UI.colors.textMuted,
          fontSize: 12,
          zIndex: 90,
          transition: "right 0.3s ease",
          padding: 0,
        }}
      >
        {collapsed ? "\u{25C0}" : "\u{25B6}"}
      </button>

      {/* Sidebar panel */}
      <div style={{
        position: "absolute",
        top: 44,
        right: 0,
        bottom: 0,
        width: sidebarWidth,
        ...UI.glass,
        borderRadius: 0,
        borderTop: "none",
        borderRight: "none",
        borderBottom: "none",
        display: "flex",
        flexDirection: "column",
        fontFamily: UI.font.family,
        zIndex: 80,
        transform: collapsed ? `translateX(${sidebarWidth}px)` : "translateX(0)",
        transition: "transform 0.3s ease",
        overflow: "hidden",
      }}>
        {/* Leaderboard section */}
        <div style={{
          padding: "12px 12px 8px",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          flexShrink: 0,
          maxHeight: "35%",
          overflowY: "auto",
        }}
        className="ui-scroll"
        >
          <Leaderboard worldState={worldState} />
        </div>

        {/* Messages section */}
        <div style={{
          padding: "8px 12px",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          flexShrink: 0,
        }}>
          <Messages worldState={worldState} />
        </div>

        {/* Tab content area */}
        <div style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minHeight: 0,
          overflow: "hidden",
        }}>
          {/* Active panel content */}
          {activeTab && (
            <div style={{
              flex: 1,
              padding: "10px 12px",
              overflowY: "auto",
              minHeight: 0,
            }}
            className="ui-scroll"
            >
              {activeTab === "military" && <MilitaryPanel worldState={worldState} />}
              {activeTab === "trade" && <TradePanel worldState={worldState} />}
              {activeTab === "diplomacy" && <DiplomacyPanel worldState={worldState} />}
              {activeTab === "tech" && <TechPanel worldState={worldState} />}
              {activeTab === "espionage" && <EspionagePanel worldState={worldState} />}
              {activeTab === "governance" && <GovernancePanel worldState={worldState} />}
              {activeTab === "banking" && <BankingPanel worldState={worldState} />}
              {activeTab === "history" && <HistoryPanel worldState={worldState} />}
            </div>
          )}

          {!activeTab && (
            <div style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: UI.colors.textMuted,
              fontSize: UI.font.size.xs,
              opacity: 0.5,
            }}>
              Select a tab below
            </div>
          )}
        </div>

        {/* Tab bar at bottom */}
        <div style={{
          padding: "8px 8px",
          borderTop: "1px solid rgba(255,255,255,0.06)",
          display: "flex",
          gap: 3,
          flexWrap: "wrap",
          justifyContent: "center",
          flexShrink: 0,
          background: "rgba(15, 23, 42, 0.3)",
        }}>
          {TAB_CONFIG.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(isActive ? null : tab.id)}
                title={tab.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 3,
                  padding: "4px 8px",
                  borderRadius: 16,
                  border: isActive ? `1px solid ${tab.color}55` : "1px solid transparent",
                  background: isActive ? `${tab.color}20` : "rgba(255,255,255,0.04)",
                  color: isActive ? tab.color : UI.colors.textMuted,
                  cursor: "pointer",
                  fontFamily: UI.font.family,
                  fontSize: UI.font.size.xs,
                  fontWeight: isActive ? 600 : 400,
                  transition: "all 0.15s ease",
                  lineHeight: 1,
                }}
              >
                <span style={{ fontSize: 11 }}>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
