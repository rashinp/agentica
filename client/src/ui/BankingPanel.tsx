import type { WorldState } from "@agentica/shared";

interface BankingPanelProps {
  worldState: WorldState;
}

export function BankingPanel({ worldState }: BankingPanelProps) {
  const loans = worldState.loans || [];
  const agents = worldState.agents || [];
  const agentNames = new Map(agents.map(a => [a.id, { name: a.name, color: a.color }]));

  const activeLoans = loans.filter(l => l.active && !l.defaulted);
  const defaultedLoans = loans.filter(l => l.defaulted);

  // Sort agents by credit score descending
  const sortedAgents = [...agents].sort((a, b) => (b.creditScore ?? 0) - (a.creditScore ?? 0));

  return (
    <div style={{
      color: "white", fontFamily: "monospace", fontSize: 11,
      maxHeight: 360, overflowY: "auto",
    }}>
      <div style={{ fontWeight: "bold", marginBottom: 8, color: "#fbbf24" }}>BANKING</div>

      {/* Active Loans */}
      <div style={{ color: "#94a3b8", fontSize: 10, marginBottom: 4, textTransform: "uppercase" }}>Active Loans</div>
      {activeLoans.length === 0 ? (
        <div style={{ color: "#64748b", fontSize: 10, marginBottom: 8 }}>No active loans.</div>
      ) : (
        activeLoans.map(loan => {
          const lender = agentNames.get(loan.lenderId);
          const borrower = agentNames.get(loan.borrowerId);
          const remaining = loan.repaymentDeadline - worldState.tick;
          const repayPct = loan.amount > 0 ? Math.round((loan.repaidAmount / (loan.amount * (1 + loan.interestRate))) * 100) : 0;
          return (
            <div key={loan.id} style={{ marginBottom: 5, padding: "2px 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <div>
                <span style={{ color: lender?.color || "#94a3b8" }}>{lender?.name || "?"}</span>
                <span style={{ color: "#94a3b8" }}>{" \u2192 "}</span>
                <span style={{ color: borrower?.color || "#94a3b8" }}>{borrower?.name || "?"}</span>
              </div>
              <div style={{ fontSize: 9, color: "#94a3b8" }}>
                {loan.amount} {loan.resource} @ {Math.round(loan.interestRate * 100)}% interest
                {" | "}repaid: {repayPct}%
                {" | "}{remaining > 0 ? `${remaining} ticks left` : <span style={{ color: "#ef4444" }}>OVERDUE</span>}
              </div>
            </div>
          );
        })
      )}

      {/* Defaulted Loans */}
      {defaultedLoans.length > 0 && (
        <>
          <div style={{ color: "#ef4444", fontSize: 10, marginTop: 6, marginBottom: 4, textTransform: "uppercase" }}>Defaulted</div>
          {defaultedLoans.map(loan => {
            const lender = agentNames.get(loan.lenderId);
            const borrower = agentNames.get(loan.borrowerId);
            return (
              <div key={loan.id} style={{ marginBottom: 3, fontSize: 10 }}>
                <span style={{ color: borrower?.color || "#94a3b8" }}>{borrower?.name || "?"}</span>
                <span style={{ color: "#94a3b8" }}> owes </span>
                <span style={{ color: lender?.color || "#94a3b8" }}>{lender?.name || "?"}</span>
                <span style={{ color: "#ef4444" }}> {loan.amount} {loan.resource}</span>
              </div>
            );
          })}
        </>
      )}

      {/* Credit Scores */}
      <div style={{ color: "#94a3b8", fontSize: 10, marginTop: 8, marginBottom: 4, textTransform: "uppercase" }}>Credit Scores</div>
      {sortedAgents.map(agent => {
        const score = agent.creditScore ?? 100;
        const scoreColor = score >= 80 ? "#4ade80" : score >= 50 ? "#fbbf24" : "#ef4444";
        return (
          <div key={agent.id} style={{ marginBottom: 2, display: "flex", gap: 6 }}>
            <span style={{ color: agent.color }}>{agent.name}</span>
            <span style={{ color: scoreColor }}>{score}</span>
          </div>
        );
      })}
    </div>
  );
}
