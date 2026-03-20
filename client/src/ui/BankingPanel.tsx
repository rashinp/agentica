import type { WorldState } from "@agentica/shared";
import { UI } from "./styles";

interface BankingPanelProps {
  worldState: WorldState;
}

export function BankingPanel({ worldState }: BankingPanelProps) {
  const loans = worldState.loans || [];
  const agents = worldState.agents || [];
  const agentNames = new Map(agents.map(a => [a.id, { name: a.name, color: a.color }]));

  const activeLoans = loans.filter(l => l.active && !l.defaulted);
  const defaultedLoans = loans.filter(l => l.defaulted);
  const sortedAgents = [...agents].sort((a, b) => (b.creditScore ?? 0) - (a.creditScore ?? 0));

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
      {/* Active Loans */}
      <div style={{
        fontSize: UI.font.size.xs,
        color: UI.colors.textMuted,
        fontWeight: 600,
        textTransform: "uppercase",
        letterSpacing: "0.5px",
        marginBottom: 6,
      }}>
        Active Loans
      </div>

      {activeLoans.length === 0 ? (
        <div style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs, marginBottom: 10 }}>
          No active loans.
        </div>
      ) : (
        activeLoans.map(loan => {
          const lender = agentNames.get(loan.lenderId);
          const borrower = agentNames.get(loan.borrowerId);
          const remaining = loan.repaymentDeadline - worldState.tick;
          const totalOwed = loan.amount * (1 + loan.interestRate);
          const repayPct = totalOwed > 0 ? Math.round((loan.repaidAmount / totalOwed) * 100) : 0;
          const isOverdue = remaining <= 0;

          return (
            <div key={loan.id} style={{
              ...UI.glassLight,
              padding: "8px 10px",
              marginBottom: 6,
              borderLeft: `3px solid ${isOverdue ? UI.colors.danger : UI.colors.warning}`,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <span style={{ color: lender?.color || UI.colors.textMuted, fontWeight: 600, fontSize: UI.font.size.xs }}>
                  {lender?.name || "?"}
                </span>
                <span style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs }}>{"\u2192"}</span>
                <span style={{ color: borrower?.color || UI.colors.textMuted, fontWeight: 600, fontSize: UI.font.size.xs }}>
                  {borrower?.name || "?"}
                </span>
                <span style={{
                  marginLeft: "auto",
                  fontFamily: UI.font.mono,
                  fontSize: 9,
                  color: isOverdue ? UI.colors.danger : UI.colors.textMuted,
                  fontWeight: isOverdue ? 700 : 400,
                }}>
                  {isOverdue ? "OVERDUE" : `${remaining}t left`}
                </span>
              </div>

              <div style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 9,
                color: UI.colors.textMuted,
                marginBottom: 4,
              }}>
                <span>
                  <span style={{ fontFamily: UI.font.mono, color: UI.colors.warning }}>
                    {loan.amount}
                  </span>
                  {" "}{loan.resource}
                </span>
                <span>@{Math.round(loan.interestRate * 100)}%</span>
              </div>

              {/* Repayment bar */}
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}>
                <div style={{
                  flex: 1,
                  height: 4,
                  borderRadius: 2,
                  background: "rgba(255,255,255,0.06)",
                  overflow: "hidden",
                }}>
                  <div style={{
                    width: `${repayPct}%`,
                    height: "100%",
                    background: repayPct >= 100 ? UI.colors.success : UI.colors.accent,
                    borderRadius: 2,
                    transition: "width 0.3s ease",
                  }} />
                </div>
                <span style={{
                  fontFamily: UI.font.mono,
                  fontSize: 9,
                  color: UI.colors.textMuted,
                  flexShrink: 0,
                }}>
                  {repayPct}%
                </span>
              </div>
            </div>
          );
        })
      )}

      {/* Defaulted Loans */}
      {defaultedLoans.length > 0 && (
        <>
          <div style={{
            fontSize: UI.font.size.xs,
            color: UI.colors.danger,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.5px",
            marginTop: 10,
            marginBottom: 6,
          }}>
            Defaulted
          </div>
          {defaultedLoans.map(loan => {
            const lender = agentNames.get(loan.lenderId);
            const borrower = agentNames.get(loan.borrowerId);
            return (
              <div key={loan.id} style={{
                padding: "4px 8px",
                marginBottom: 3,
                fontSize: UI.font.size.xs,
                display: "flex",
                alignItems: "center",
                gap: 4,
                background: "rgba(239, 68, 68, 0.08)",
                borderRadius: 4,
              }}>
                <span style={{ color: borrower?.color || UI.colors.textMuted }}>{borrower?.name || "?"}</span>
                <span style={{ color: UI.colors.textMuted }}>owes</span>
                <span style={{ color: lender?.color || UI.colors.textMuted }}>{lender?.name || "?"}</span>
                <span style={{ color: UI.colors.danger, fontFamily: UI.font.mono, marginLeft: "auto" }}>
                  {loan.amount} {loan.resource}
                </span>
              </div>
            );
          })}
        </>
      )}

      {/* Credit Scores */}
      <div style={{
        fontSize: UI.font.size.xs,
        color: UI.colors.textMuted,
        fontWeight: 600,
        textTransform: "uppercase",
        letterSpacing: "0.5px",
        marginTop: 10,
        marginBottom: 6,
      }}>
        Credit Scores
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        {sortedAgents.map(agent => {
          const score = agent.creditScore ?? 100;
          const scoreColor = score >= 80 ? UI.colors.success : score >= 50 ? UI.colors.warning : UI.colors.danger;
          return (
            <div key={agent.id} style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: UI.font.size.xs,
            }}>
              <div style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: agent.color,
                flexShrink: 0,
              }} />
              <span style={{ color: agent.color, flex: 1 }}>{agent.name}</span>
              <div style={{
                width: 40,
                height: 3,
                borderRadius: 2,
                background: "rgba(255,255,255,0.06)",
                overflow: "hidden",
              }}>
                <div style={{
                  width: `${score}%`,
                  height: "100%",
                  background: scoreColor,
                  borderRadius: 2,
                }} />
              </div>
              <span style={{
                color: scoreColor,
                fontFamily: UI.font.mono,
                fontWeight: 600,
                minWidth: 24,
                textAlign: "right",
              }}>
                {score}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
