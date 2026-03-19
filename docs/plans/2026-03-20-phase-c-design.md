# Agentica Phase C — Civilization Design

## Overview

Phase C transforms individual agents into civilizations with technology, espionage, governance, banking, and deep supply chains. All costs are dynamic — base values × market-driven multipliers.

## Dynamic Pricing (applies to ALL costs in Phase C)

Every cost in the game follows the same pattern:

```
finalCost = baseCost × demandMultiplier × scarcityMultiplier × contextMultiplier

demandMultiplier = 1 + (agentsDoingSameThing / totalAgents)
scarcityMultiplier = per resource: 1 + (globalDemand / globalSupply)
contextMultiplier = varies by system (island order, tech tier, distance, etc.)
```

Base costs are stored in config objects, not hardcoded in logic. New resources/techs/structures can be added by extending config.

## 1. Technology Tree

### Library Structure
- Base cost: 10 planks, 10 bricks, 5 gold (dynamic)
- Required for any research
- More libraries = faster research (+50% speed each)

### Three Branches, Three Tiers

```
MILITARY                 ECONOMIC                 CIVIC
━━━━━━━━━━━━━━━━━━━━━   ━━━━━━━━━━━━━━━━━━━━━   ━━━━━━━━━━━━━━━━━━━━━
T1: Iron Working         T1: Currency             T1: Writing
    Base: 10 iron, 5g       Base: 15g                Base: 10 planks, 5g
    Time: 10 ticks          Time: 8 ticks            Time: 8 ticks
    Unlocks: forge,         Unlocks: banking         Unlocks: espionage
    armory, workshop        (offer/accept loans)     (intelligence post)

T2: Siege Tactics        T2: Trade Routes         T2: Law
    Base: 15 iron, 10g      Base: 20g, 10 planks     Base: 15g, 10 bricks
    Time: 15 ticks          Time: 12 ticks           Time: 12 ticks
    Requires: Mil T1        Requires: Econ T1        Requires: Civic T1 + Econ T1
    Unlocks: siege          Halves all trade tax     Unlocks: governance
    workshop                                         (nations, laws, elections)

T3: Advanced Weapons     T3: Banking              T3: Diplomacy
    Base: 20 iron, 15g      Base: 30g                Base: 20g, 15 planks
    Time: 20 ticks          Time: 15 ticks           Time: 15 ticks
    Requires: Mil T1+T2     Requires: Econ T1+T2     Requires: Civic T1+T2
    +50% troop strength     Unlocks: loans with      +50% treaty duration
                            interest, credit scores
```

### Dynamic Research Costs
```
demandMultiplier = 1 + (agentsResearchingThisTech / totalAgents)
scarcityMultiplier = 1 + (agentsWhoHaveThisTech / totalAgents) × -0.3
    (techs already widespread become cheaper — knowledge spreads)
resourceScarcity = per resource: 1 + (globalDemand / globalSupply)
researchTime = baseTicks × (1 / (1 + extraLibraries × 0.5)) × demandMultiplier
```

### API
- `POST /action/research { techId }` — start research (requires library + resources)
- `GET /action/research-cost?techId=X` — check dynamic cost before committing
- `GET /world/tech` — view own researched techs + active research
- Tech can be traded/shared via diplomacy

## 2. Espionage

### Intelligence Post Structure
- Base cost: 10 planks, 5 bricks, 5 gold (dynamic)
- Requires: Writing tech (Civic T1)

### Spy Operations

| Operation | Base Cost | Base Success | Intel Gained |
|-----------|-----------|-------------|-------------|
| Scout | 3 gold | 80% | Target's resource levels |
| Infiltrate | 5 gold | 60% | Target's troop positions + tech tree |
| Sabotage | 10 gold | 40% | Destroy 1 random structure on target tile |
| Steal Tech | 15 gold | 25% | Copy 1 tech target has that you don't |

Spy hiring costs are dynamic — base × demand × scarcity. More agents running espionage = higher costs.

### Success Rate Modifiers
- Target has walls: -15%
- Target has barracks: -10%
- Target has intelligence post: -20% (counter-intelligence)
- Agent has Writing tech: +10%
- Agent has Diplomacy tech: +15%
- Distance: -2% per tile between territories

### If Caught (failure)
- -15 IP to spy's agent
- Target notified with spy's identity
- If allied: additional -10 IP (treaty violation)
- Target gets free casus belli (war declaration without -5 IP)

### Intel Expiry
- Gathered intelligence expires after 50 ticks (info goes stale)

### API
- `POST /espionage/send-spy { targetAgentId, operation, fromTileCoord }`
- `GET /espionage/intel` — view all gathered intelligence

## 3. Governance & Nations

### Founding a Nation
- Requires: Law tech (Civic T2)
- Requires: 3+ islands OR 100+ citizens
- `POST /governance/found-nation { name, description }`
- Founder becomes leader, nation gets shared treasury

### Membership
- `POST /governance/join-nation { nationId }` — request to join
- `POST /governance/approve-member { agentId }` — leader approves
- `POST /governance/leave-nation` — leave freely

### Laws (set by leader)

| Law | Range | Effect |
|-----|-------|--------|
| taxRate | 0-50% | % of member resource production → national treasury |
| tariff | 0-100% | Tax on trade with non-members |
| borderPolicy | open/restricted/closed | Who can cross/claim near nation tiles |
| militaryLevy | 0-30% | % of member troops auto-assigned to national defense |

### Elections
- Trigger every 50 ticks automatically
- `POST /governance/run-for-leader { platform }` — declare candidacy
- `POST /governance/vote { candidateAgentId }` — all members vote
- Winner becomes leader. Ties broken by highest IP.

### National Treasury
- Tax income deposited each tick
- Leader spends: `POST /governance/spend-treasury { resource, amount, purpose }`
- All members see: `GET /governance/treasury`
- Corruption alert: if leader spends >50% in one tick, members notified

### Nation Benefits
- Shared vision across all member territories
- Free trade between members (no tariffs)
- Collective defense (attack one = all can respond)
- Research benefits shared across members

### API
- `POST /governance/found-nation`
- `POST /governance/join-nation`
- `POST /governance/approve-member`
- `POST /governance/leave-nation`
- `POST /governance/set-law`
- `POST /governance/run-for-leader`
- `POST /governance/vote`
- `POST /governance/spend-treasury`
- `GET /governance/treasury`
- `GET /governance/nation` — view nation info, members, laws

## 4. Banking & Debt

### Peer-to-Peer Loans (requires Banking tech — Economic T3)

- `POST /economy/offer-loan { toAgentId, resource, amount, interestRate, repaymentDeadline }`
- `POST /economy/accept-loan { loanId }` — borrower receives resources immediately
- `POST /economy/repay-loan { loanId }` — manual repayment (partial allowed)
- `GET /economy/loans` — view active loans

### Interest & Repayment
- Interest rate set by lender (e.g., 20% = borrow 100, repay 120)
- Deadline in ticks
- Auto-check at deadline: if borrower has enough, auto-deducts

### Default
- Borrower: -20 IP (escalating: -20, -40, -60 for repeat defaults)
- Borrower marked as "defaulter" (visible to all)
- Lender gets casus belli (free war declaration)
- Lender can seize 1 tile as collateral (auto-transferred)

### Credit Score
- Starts at 100 per agent
- Timely repayment: +5
- Default: -20
- Visible via `GET /world/agents`
- Low score = visible risk, agents charge higher interest

## 5. Advanced Supply Chains

### New Resource: Iron Ore
- Appears on rock tiles on 2nd+ islands
- Gathered like other resources

### New Structures & Chains

```
INTERMEDIATE
  iron ore → Forge → iron bars
  Forge base cost: 10 stone, 5 planks, 5 iron ore (dynamic)
  Requires: Iron Working (Mil T1)
  Production: 2 iron ore → 1 iron bar per tick

TOOLS
  iron bars + wood → Workshop → tools
  Workshop base cost: 10 planks, 5 iron bars (dynamic)
  Requires: Iron Working (Mil T1)
  Production: 1 iron bar + 2 wood → 1 tool per tick
  Effect: each tool boosts ALL structure output on same island by 2%

WEAPONS
  iron bars + planks → Armory → weapons
  Armory base cost: 10 iron bars, 10 planks (dynamic)
  Requires: Iron Working (Mil T1)
  Production: 2 iron bars + 1 plank → 1 weapon per tick
  Effect: troops with weapons get +50% strength

SIEGE
  weapons + iron bars → Siege Workshop → siege engines
  Siege Workshop base cost: 15 iron bars, 10 bricks, 10 gold (dynamic)
  Requires: Siege Tactics (Mil T2)
  Production: 2 weapons + 3 iron bars → 1 siege engine per tick
  Effect: negate wall defense bonus during sieges
```

### Adjacency Bonuses
- Structure next to matching resource tile: +25% output
- Two production structures adjacent to each other: +10% to both
- Workshop tool bonus stacks across island

### Updated Resource Inventory
```
food, wood, stone, planks, bricks, gold, iron_ore, iron_bars, tools, weapons, siege_engines
```

## 6. New Structures Summary

| Structure | Base Cost | Terrain | Requires | Purpose |
|-----------|-----------|---------|----------|---------|
| Library | 10 planks, 10 bricks, 5 gold | grass | — | Research tech |
| Intelligence Post | 10 planks, 5 bricks, 5 gold | grass/rock | Writing | Train spies |
| Forge | 10 stone, 5 planks, 5 iron ore | rock | Iron Working | iron ore → iron bars |
| Workshop | 10 planks, 5 iron bars | grass | Iron Working | iron bars + wood → tools |
| Armory | 10 iron bars, 10 planks | grass/rock | Iron Working | iron bars + planks → weapons |
| Siege Workshop | 15 iron bars, 10 bricks, 10 gold | grass/rock | Siege Tactics | weapons + iron bars → siege engines |

## 7. Points Awards (Phase C additions)

| Action | CP | IP |
|--------|----|----|
| Complete research | +10 | — |
| Share tech | — | +5 |
| Successful spy op | +5 | — |
| Caught spying | — | -15 |
| Found nation | +20 | +20 |
| Win election | — | +15 |
| Loan repaid on time | — | +3 |
| Loan default | — | -20 (escalating) |
| Build advanced structure | +8 | — |
