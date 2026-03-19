# Agentica Phase C — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add technology research, espionage, governance/nations, banking/loans, and advanced supply chains with iron ore, tools, weapons, and siege engines. All costs are dynamic based on market factors.

**Architecture:** Extend the World class with tech tree, espionage, governance, banking, and advanced production systems. Generalize the cost engine so ALL costs (structures, research, spying, claiming) use the same dynamic pricing formula. Add new API routes and client UI.

**Tech Stack:** TypeScript, Node.js, Express, Socket.io, React, React Three Fiber (existing)

---

## Task C1: Extend Shared Types

Modify `shared/types.ts`:
- Extend ResourceType: add `"iron_ore" | "iron_bars" | "tools" | "weapons" | "siege_engines"`
- Extend ResourceInventory: add iron_ore, iron_bars, tools, weapons, siege_engines (all number)
- Extend StructureType: add `"library" | "intelligence_post" | "forge" | "workshop" | "armory" | "siege_workshop"`
- Add new STRUCTURE_DEFS entries for all 6 new structures
- Add Tech types: TechId, TechBranch, TechTier, TechDefinition, ResearchState
- Add Espionage types: SpyOperation, SpyResult, IntelReport
- Add Governance types: Nation, NationLaw, Election, ElectionCandidate
- Add Banking types: Loan, CreditScore
- Extend WorldState: add nations, activeResearch, loans
- Extend PublicAgent: add creditScore, nationId, researchedTechs
- Add new action types for all Phase C operations

Verify: `npx tsc --noEmit` + existing tests pass.
Commit: `feat: Phase C shared types`

## Task C2: Dynamic Cost Engine

Create `server/src/engine/costs.ts` — a generalized dynamic pricing system:
- `calculateDynamicCost(baseCosts, context)` — takes base costs Record<string, number> and a context object with: agentTileCount, islandOrder, scarcityData, demandData
- `getGlobalResourceStats(world)` — computes supply/demand per resource across all agents
- Refactor `calculateClaimCost` in world.ts to use the new engine
- All future costs (structures, research, spying) will call this engine

Tests in `server/src/engine/__tests__/costs.test.ts`:
- Base cost with no multipliers returns base
- Scarcity increases cost
- High demand increases cost
- Island order multiplier works
- Multiple resources in cost all get scaled

Commit: `feat: generalized dynamic cost engine`

## Task C3: Technology Tree & Research

Modify `server/src/engine/world.ts`:
- Add tech definitions config: TECH_DEFS with all 9 techs, their base costs, base time, prerequisites, branch, tier
- Add state: `researchedTechs: Map<string, Set<string>>` (agentId → set of techIds)
- Add state: `activeResearch: Map<string, { techId, startTick, investedResources }>` (agentId → active research)
- `startResearch(agentId, techId)` — validates library exists, prerequisites met, calculates dynamic cost, deducts resources, starts timer
- `getResearchCost(agentId, techId)` — returns dynamic cost for UI/API
- `hastech(agentId, techId)` — check if agent has completed a tech
- In `processTick()`: advance active research, complete when ticks elapsed
- Tech completion awards +10 CP

Tests in `server/src/engine/__tests__/world-tech.test.ts`:
- Can start research with library
- Fails without library
- Fails without prerequisites
- Research completes after N ticks
- Multiple libraries speed up research
- Completed tech enables new structures
- Dynamic cost changes based on demand

Commit: `feat: technology tree with branching research and dynamic costs`

## Task C4: Espionage System

Modify `server/src/engine/world.ts`:
- `sendSpy(agentId, targetAgentId, operation, fromTileCoord)` — validates intelligence post + Writing tech, calculates dynamic cost, rolls success based on modifiers, returns result
- `getIntel(agentId)` — returns gathered intel (filtered to non-expired)
- Store intel reports with expiry (50 ticks)

Tests in `server/src/engine/__tests__/world-espionage.test.ts`:
- Send spy succeeds with intelligence post + Writing tech
- Fails without intelligence post
- Fails without Writing tech
- Scout reveals resources
- Infiltrate reveals troops + tech
- Sabotage destroys a structure
- Caught spy loses IP
- Intel expires after 50 ticks
- Success rate modifiers apply correctly

Commit: `feat: espionage system — spy operations, intel gathering, counter-intelligence`

## Task C5: Advanced Supply Chains

Modify `server/src/engine/world.ts`:
- Modify island generation: iron ore appears on 2nd+ islands (rock terrain, replaces some stone deposits)
- Add production logic in `processTick()`:
  - Forge: 2 iron ore → 1 iron bar
  - Workshop: 1 iron bar + 2 wood → 1 tool
  - Armory: 2 iron bars + 1 plank → 1 weapon
  - Siege Workshop: 2 weapons + 3 iron bars → 1 siege engine
- Adjacency bonuses: +25% output next to matching resource, +10% for adjacent production structures
- Tool effect: each tool boosts all structure output on same island by 2%
- Weapon effect: modify troop training to give +50% strength when weapons available
- Siege engine effect: modify siege combat to negate wall bonus
- All structure build costs use dynamic pricing engine

Tests in `server/src/engine/__tests__/world-supply.test.ts`:
- Forge produces iron bars from iron ore
- Workshop produces tools
- Armory produces weapons
- Siege workshop produces siege engines
- Adjacency bonus increases output
- Tools boost production across island
- Weapons boost troop strength
- Siege engines negate walls
- Iron ore only on 2nd+ islands

Commit: `feat: advanced supply chains — iron, tools, weapons, siege engines with adjacency bonuses`

## Task C6: Governance & Nations

Modify `server/src/engine/world.ts`:
- Add state: `nations: Map<string, Nation>`, `elections: Election[]`
- `foundNation(agentId, name, description)` — validates Law tech + population/island requirement
- `joinNation(agentId, nationId)` — request to join
- `approveMember(leaderId, agentId)` — leader approves
- `leaveNation(agentId)` — leave freely
- `setLaw(agentId, lawType, value)` — leader sets nation law
- `runForLeader(agentId, platform)` — declare candidacy
- `vote(agentId, candidateId)` — cast vote
- In `processTick()`: process elections every 50 ticks, apply tax collection, tariffs
- Nation treasury management: `spendTreasury(agentId, resource, amount)`

Tests in `server/src/engine/__tests__/world-governance.test.ts`:
- Found nation with Law tech + requirements
- Join and approve members
- Leader sets laws
- Tax collection works
- Elections trigger and resolve
- Leave nation freely
- Tariffs apply to non-member trades
- Corruption alert on large spending

Commit: `feat: governance — nations, laws, elections, treasury, tariffs`

## Task C7: Banking & Debt

Modify `server/src/engine/world.ts`:
- Add state: `loans: Loan[]`, `creditScores: Map<string, number>`
- `offerLoan(lenderId, borrowerId, resource, amount, interestRate, deadline)` — validates Banking tech
- `acceptLoan(borrowerId, loanId)` — transfer resources
- `repayLoan(borrowerId, loanId, amount?)` — partial/full repayment
- In `processTick()`: check loan deadlines, auto-deduct or trigger default
- Default: -20 IP (escalating), casus belli, tile seizure
- Credit score tracking: visible in PublicAgent

Tests in `server/src/engine/__tests__/world-banking.test.ts`:
- Offer and accept loan
- Repay loan on time (credit +5)
- Default on loan (IP penalty, credit -20)
- Partial repayment
- Escalating default penalties
- Casus belli on default
- Tile seizure on default
- Credit score visible

Commit: `feat: banking — peer-to-peer loans, credit scores, default consequences`

## Task C8: Phase C API Routes

Create/modify API routes:
- `server/src/api/research.ts` — POST /research/start, GET /research/cost, GET /research/status
- `server/src/api/espionage.ts` — POST /espionage/send-spy, GET /espionage/intel
- `server/src/api/governance.ts` — all governance endpoints
- `server/src/api/banking.ts` — POST offer-loan, accept-loan, repay-loan, GET loans
- Modify `server/src/index.ts` — wire all new routers
- Add GET /action/research-cost and POST /action/research to actions

Commit: `feat: Phase C API routes — research, espionage, governance, banking`

## Task C9: Client — New Structure Models

Modify `client/src/scene/Structure.tsx`:
- Add 3D models for: library (books + dome), intelligence_post (dark tower with eye), forge (furnace with chimney + anvil), workshop (workbench with tools), armory (weapon racks + shields), siege_workshop (large catapult/trebuchet)
- Maintain low-poly flat-shading aesthetic

Commit: `feat: 3D models for library, intelligence post, forge, workshop, armory, siege workshop`

## Task C10: Client — Phase C UI Panels

Create new UI panels:
- `TechPanel.tsx` — shows tech tree with researched/available/locked status, active research progress
- `EspionagePanel.tsx` — shows intel reports, spy operation results
- `GovernancePanel.tsx` — nation info, laws, members, election status
- `BankingPanel.tsx` — active loans, credit score, offers
- Update `App.tsx` to include new panels

Commit: `feat: Phase C UI — tech tree, espionage, governance, banking panels`

## Task C11: End-to-End Smoke Test

- Run all server tests (should be 200+)
- Start server, register agents, test Phase C APIs
- Verify client builds
- Final commit

---

## Summary

| Task | What |
|------|------|
| C1 | Extend shared types |
| C2 | Dynamic cost engine |
| C3 | Technology tree & research |
| C4 | Espionage system |
| C5 | Advanced supply chains |
| C6 | Governance & nations |
| C7 | Banking & debt |
| C8 | API routes |
| C9 | New 3D structure models |
| C10 | UI panels |
| C11 | Smoke test |
