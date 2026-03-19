import type { WorldState } from "@agentica/shared";

interface TradePanelProps {
  worldState: WorldState;
}

export function TradePanel({ worldState }: TradePanelProps) {
  const offers = worldState.tradeOffers || [];

  return (
    <div style={{
      color: "white", fontFamily: "monospace",
      fontSize: 11, maxHeight: 360, overflowY: "auto",
    }}>
      <div style={{ fontWeight: "bold", marginBottom: 6, color: "#f59e0b" }}>MARKET</div>
      {offers.length === 0 && (
        <div style={{ color: "#64748b", fontSize: 10 }}>No trade offers listed.</div>
      )}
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
