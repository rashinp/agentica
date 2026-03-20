import type { WorldState } from "@agentica/shared";
import { UI } from "./styles";

interface TradePanelProps {
  worldState: WorldState;
}

const RESOURCE_COLORS: Record<string, string> = {
  food: "#4ade80",
  wood: "#a3714f",
  stone: "#94a3b8",
  gold: "#fbbf24",
  iron_ore: "#78716c",
  iron_bars: "#9ca3af",
  tools: "#60a5fa",
  weapons: "#ef4444",
  planks: "#d4a76a",
  bricks: "#dc6843",
  siege_engines: "#a855f7",
};

export function TradePanel({ worldState }: TradePanelProps) {
  const offers = worldState.tradeOffers || [];

  return (
    <div style={{
      color: UI.colors.text,
      fontFamily: UI.font.family,
      fontSize: UI.font.size.sm,
      maxHeight: 320,
      overflowY: "auto",
    }}
    className="ui-scroll"
    >
      {offers.length === 0 && (
        <div style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs, padding: "8px 0" }}>
          No trade offers listed. The market is quiet.
        </div>
      )}

      {offers.map(o => {
        const sellColor = RESOURCE_COLORS[o.sellResource] || UI.colors.text;
        const buyColor = RESOURCE_COLORS[o.buyResource] || UI.colors.text;
        return (
          <div key={o.id} style={{
            ...UI.glassLight,
            padding: "8px 10px",
            marginBottom: 6,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}>
            {/* Seller name */}
            <span style={{
              color: UI.colors.success,
              fontWeight: 600,
              fontSize: UI.font.size.sm,
              minWidth: 60,
            }}>
              {o.sellerName}
            </span>

            {/* Selling */}
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              padding: "2px 8px",
              background: `${sellColor}15`,
              border: `1px solid ${sellColor}33`,
              borderRadius: 4,
            }}>
              <div style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: sellColor,
              }} />
              <span style={{ fontFamily: UI.font.mono, fontWeight: 600, fontSize: UI.font.size.xs }}>
                {o.sellAmount}
              </span>
              <span style={{ fontSize: UI.font.size.xs, textTransform: "capitalize" }}>
                {o.sellResource.replace("_", " ")}
              </span>
            </div>

            {/* Arrow */}
            <span style={{ color: UI.colors.textMuted, fontSize: UI.font.size.lg }}>{"\u2192"}</span>

            {/* Buying */}
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              padding: "2px 8px",
              background: `${buyColor}15`,
              border: `1px solid ${buyColor}33`,
              borderRadius: 4,
            }}>
              <div style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: buyColor,
              }} />
              <span style={{ fontFamily: UI.font.mono, fontWeight: 600, fontSize: UI.font.size.xs }}>
                {o.buyAmount}
              </span>
              <span style={{ fontSize: UI.font.size.xs, textTransform: "capitalize" }}>
                {o.buyResource.replace("_", " ")}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
