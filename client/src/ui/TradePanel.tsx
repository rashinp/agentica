import type { WorldState } from "@agentica/shared";

interface TradePanelProps {
  worldState: WorldState;
}

export function TradePanel({ worldState }: TradePanelProps) {
  const offers = worldState.tradeOffers || [];
  if (offers.length === 0) return null;

  return (
    <div style={{
      position: "absolute", bottom: 16, right: 320, color: "white", fontFamily: "monospace",
      fontSize: 11, background: "rgba(0,0,0,0.7)", padding: 12, borderRadius: 8,
      maxWidth: 280, maxHeight: 200, overflowY: "auto",
    }}>
      <div style={{ fontWeight: "bold", marginBottom: 6, color: "#f59e0b" }}>MARKET</div>
      {offers.map(o => (
        <div key={o.id} style={{ marginBottom: 4 }}>
          <span style={{ color: "#4ade80" }}>{o.sellerName}</span>
          {": "}
          <span style={{ color: "#fbbf24" }}>{o.sellAmount} {o.sellResource}</span>
          {" → "}
          <span style={{ color: "#60a5fa" }}>{o.buyAmount} {o.buyResource}</span>
        </div>
      ))}
    </div>
  );
}
