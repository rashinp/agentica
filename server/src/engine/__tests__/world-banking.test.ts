import { describe, it, expect, beforeEach } from "vitest";
import { World } from "../world";

/**
 * Helper: register an agent with Banking tech (requires Currency -> Trade Routes -> Banking).
 */
function setupBankingAgent(
  world: World,
  name = "Banker",
  ownerId = "owner-banker",
) {
  const agent = world.registerAgent(name, ownerId, `${name}@test.com`, true);
  const grassTiles = world
    .getTiles()
    .filter((t) => t.terrain === "grass" && t.ownerId === null);

  const claimed: { q: number; r: number }[] = [];
  for (const tile of grassTiles) {
    if (claimed.length >= 5) break;
    const result = world.claimTile(agent.id, tile.coord);
    if (result.success) claimed.push(tile.coord);
  }

  agent.resources.food = 5000;
  agent.resources.wood = 5000;
  agent.resources.stone = 5000;
  agent.resources.planks = 5000;
  agent.resources.bricks = 5000;
  agent.resources.gold = 5000;
  agent.resources.iron_ore = 5000;
  agent.resources.iron_bars = 5000;

  // Classical Age requires 5+ citizens and a sawmill
  agent.citizenCount = 20;

  // Build a sawmill on a forest tile (required for Classical Age)
  const forestTiles = world.getTiles().filter(t => t.terrain === "forest" && t.ownerId === null);
  if (forestTiles.length > 0) {
    world.claimTile(agent.id, forestTiles[0].coord);
    world.build(agent.id, forestTiles[0].coord, "sawmill");
  }

  // Build library (unlocked at Classical Age)
  world.build(agent.id, claimed[0], "library");

  // Research Currency (Economic T1)
  world.startResearch(agent.id, "currency");
  let research = world.getActiveResearch(agent.id);
  for (let i = 0; i < research!.totalTicks; i++) world.processTick();

  // Research Trade Routes (Economic T2, requires Currency)
  world.startResearch(agent.id, "trade_routes");
  research = world.getActiveResearch(agent.id);
  for (let i = 0; i < research!.totalTicks; i++) world.processTick();

  // Research Banking (Economic T3, requires Currency + Trade Routes)
  world.startResearch(agent.id, "banking");
  research = world.getActiveResearch(agent.id);
  for (let i = 0; i < research!.totalTicks; i++) world.processTick();

  return { agent, claimed };
}

/**
 * Helper: register a basic agent (no special tech).
 */
function setupBasicAgent(
  world: World,
  name = "Borrower",
  ownerId = "owner-borrower",
) {
  const agent = world.registerAgent(name, ownerId, `${name}@test.com`, true);
  const grassTiles = world
    .getTiles()
    .filter((t) => t.terrain === "grass" && t.ownerId === null);

  const claimed: { q: number; r: number }[] = [];
  for (const tile of grassTiles) {
    if (claimed.length >= 5) break;
    const result = world.claimTile(agent.id, tile.coord);
    if (result.success) claimed.push(tile.coord);
  }

  agent.resources.food = 5000;
  agent.resources.wood = 5000;
  agent.resources.stone = 5000;
  agent.resources.planks = 5000;
  agent.resources.bricks = 5000;
  agent.resources.gold = 5000;

  return { agent, claimed };
}

describe("World — Banking & Debt", () => {
  let world: World;

  beforeEach(() => {
    world = new World();
    world.initialize(80, 42);
  });

  // === Offer Loan ===

  it("offerLoan succeeds with Banking tech", () => {
    const { agent: lender } = setupBankingAgent(world);
    const { agent: borrower } = setupBasicAgent(world);

    const result = world.offerLoan(lender.id, borrower.id, "gold", 100, 0.2, world.getTick() + 50);
    expect(result.success).toBe(true);

    const loans = world.getLoans(lender.id);
    expect(loans.length).toBe(1);
    expect(loans[0].lenderId).toBe(lender.id);
    expect(loans[0].borrowerId).toBe(borrower.id);
    expect(loans[0].active).toBe(false); // pending until accepted
  });

  it("offerLoan fails without Banking tech", () => {
    const { agent: noTech } = setupBasicAgent(world, "NoTech", "owner-notech");
    const { agent: borrower } = setupBasicAgent(world);

    const result = world.offerLoan(noTech.id, borrower.id, "gold", 100, 0.2, world.getTick() + 50);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Banking");
  });

  it("offerLoan fails if lender lacks resources", () => {
    const { agent: lender } = setupBankingAgent(world);
    const { agent: borrower } = setupBasicAgent(world);

    lender.resources.gold = 10;

    const result = world.offerLoan(lender.id, borrower.id, "gold", 100, 0.2, world.getTick() + 50);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Not enough");
  });

  // === Accept Loan ===

  it("acceptLoan transfers resources from lender to borrower", () => {
    const { agent: lender } = setupBankingAgent(world);
    const { agent: borrower } = setupBasicAgent(world);

    world.offerLoan(lender.id, borrower.id, "gold", 100, 0.2, world.getTick() + 50);
    const loans = world.getLoans(lender.id);
    const loanId = loans[0].id;

    const lenderGoldBefore = lender.resources.gold;
    const borrowerGoldBefore = borrower.resources.gold;

    const result = world.acceptLoan(borrower.id, loanId);
    expect(result.success).toBe(true);

    expect(lender.resources.gold).toBe(lenderGoldBefore - 100);
    expect(borrower.resources.gold).toBe(borrowerGoldBefore + 100);

    const updatedLoan = world.getLoans(lender.id)[0];
    expect(updatedLoan.active).toBe(true);
  });

  it("acceptLoan fails if not the borrower", () => {
    const { agent: lender } = setupBankingAgent(world);
    const { agent: borrower } = setupBasicAgent(world);
    const { agent: other } = setupBasicAgent(world, "Other", "owner-other");

    world.offerLoan(lender.id, borrower.id, "gold", 100, 0.2, world.getTick() + 50);
    const loans = world.getLoans(lender.id);

    const result = world.acceptLoan(other.id, loans[0].id);
    expect(result.success).toBe(false);
    expect(result.error).toContain("not the borrower");
  });

  // === Repay Loan ===

  it("repayLoan on time: full repayment with interest", () => {
    const { agent: lender } = setupBankingAgent(world);
    const { agent: borrower } = setupBasicAgent(world);

    const deadline = world.getTick() + 50;
    world.offerLoan(lender.id, borrower.id, "gold", 100, 0.2, deadline);
    const loans = world.getLoans(lender.id);
    world.acceptLoan(borrower.id, loans[0].id);

    // Repay full amount (100 + 20% interest = 120)
    borrower.resources.gold = 5000; // ensure enough
    const lenderGoldBefore = lender.resources.gold;

    const result = world.repayLoan(borrower.id, loans[0].id);
    expect(result.success).toBe(true);

    // Lender should get 120 gold (principal + interest)
    expect(lender.resources.gold).toBe(lenderGoldBefore + 120);

    // Loan should be inactive
    const updatedLoan = world.getLoans(lender.id)[0];
    expect(updatedLoan.active).toBe(false);

    // Borrower credit score increases
    expect(borrower.creditScore).toBe(105); // 100 + 5
  });

  it("repayLoan partial: reduces owed amount", () => {
    const { agent: lender } = setupBankingAgent(world);
    const { agent: borrower } = setupBasicAgent(world);

    world.offerLoan(lender.id, borrower.id, "gold", 100, 0.2, world.getTick() + 50);
    const loans = world.getLoans(lender.id);
    world.acceptLoan(borrower.id, loans[0].id);

    // Partial repayment
    const result = world.repayLoan(borrower.id, loans[0].id, 50);
    expect(result.success).toBe(true);

    const updatedLoan = world.getLoans(lender.id)[0];
    expect(updatedLoan.repaidAmount).toBe(50);
    expect(updatedLoan.active).toBe(true); // still active
  });

  it("repayLoan fails if not enough resources", () => {
    const { agent: lender } = setupBankingAgent(world);
    const { agent: borrower } = setupBasicAgent(world);

    world.offerLoan(lender.id, borrower.id, "gold", 100, 0.2, world.getTick() + 50);
    const loans = world.getLoans(lender.id);
    world.acceptLoan(borrower.id, loans[0].id);

    borrower.resources.gold = 0;

    const result = world.repayLoan(borrower.id, loans[0].id);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Not enough");
  });

  // === Default ===

  it("loan defaults at deadline if not enough to repay", () => {
    const { agent: lender } = setupBankingAgent(world);
    const { agent: borrower } = setupBasicAgent(world);

    const currentTick = world.getTick();
    const deadline = currentTick + 3;
    world.offerLoan(lender.id, borrower.id, "gold", 100, 0.2, deadline);
    const loans = world.getLoans(lender.id);
    world.acceptLoan(borrower.id, loans[0].id);

    // Drain borrower's gold so they can't repay
    borrower.resources.gold = 0;

    // Advance to deadline
    const creditBefore = borrower.creditScore;
    for (let i = 0; i <= 3; i++) {
      world.processTick();
    }

    const updatedLoan = world.getLoans(lender.id)[0];
    expect(updatedLoan.defaulted).toBe(true);
    expect(updatedLoan.active).toBe(false);

    // Credit score should decrease
    expect(borrower.creditScore).toBe(creditBefore - 20);
  });

  it("default gives lender casus belli against borrower", () => {
    const { agent: lender } = setupBankingAgent(world);
    const { agent: borrower } = setupBasicAgent(world);

    const deadline = world.getTick() + 3;
    world.offerLoan(lender.id, borrower.id, "gold", 100, 0.2, deadline);
    const loans = world.getLoans(lender.id);
    world.acceptLoan(borrower.id, loans[0].id);
    borrower.resources.gold = 0;

    for (let i = 0; i <= 3; i++) {
      world.processTick();
    }

    expect(world.hasCasusBelli(lender.id, borrower.id)).toBe(true);
  });

  it("default seizes 1 tile from borrower", () => {
    const { agent: lender } = setupBankingAgent(world);
    const { agent: borrower, claimed } = setupBasicAgent(world);

    const borrowerTilesBefore = world.getTiles().filter(t => t.ownerId === borrower.id).length;

    const deadline = world.getTick() + 3;
    world.offerLoan(lender.id, borrower.id, "gold", 100, 0.2, deadline);
    const loans = world.getLoans(lender.id);
    world.acceptLoan(borrower.id, loans[0].id);
    borrower.resources.gold = 0;

    for (let i = 0; i <= 3; i++) {
      world.processTick();
    }

    const borrowerTilesAfter = world.getTiles().filter(t => t.ownerId === borrower.id).length;
    const lenderTilesAfter = world.getTiles().filter(t => t.ownerId === lender.id).length;

    // Borrower should have lost at least 1 tile (may lose more due to other tick effects)
    expect(borrowerTilesAfter).toBeLessThan(borrowerTilesBefore);
  });

  it("escalating defaults: IP penalty increases with each default", () => {
    const { agent: lender } = setupBankingAgent(world);
    const { agent: borrower } = setupBasicAgent(world);

    // First loan + default
    const deadline1 = world.getTick() + 3;
    world.offerLoan(lender.id, borrower.id, "gold", 50, 0.1, deadline1);
    let loans = world.getLoans(lender.id);
    world.acceptLoan(borrower.id, loans[0].id);
    borrower.resources.gold = 0;

    const ipBefore1 = borrower.influencePoints;
    for (let i = 0; i <= 3; i++) {
      world.processTick();
    }
    const ipAfter1 = borrower.influencePoints;
    const ipLoss1 = ipBefore1 - ipAfter1;

    // Second loan + default
    const deadline2 = world.getTick() + 3;
    world.offerLoan(lender.id, borrower.id, "gold", 50, 0.1, deadline2);
    loans = world.getLoans(lender.id);
    const activeLoan = loans.find(l => !l.defaulted && !l.active);
    world.acceptLoan(borrower.id, activeLoan!.id);
    borrower.resources.gold = 0;

    const ipBefore2 = borrower.influencePoints;
    for (let i = 0; i <= 3; i++) {
      world.processTick();
    }
    const ipAfter2 = borrower.influencePoints;
    const ipLoss2 = ipBefore2 - ipAfter2;

    // Second default should have higher IP penalty
    expect(ipLoss2).toBeGreaterThan(ipLoss1);
  });

  it("auto-repay at deadline if borrower has enough", () => {
    const { agent: lender } = setupBankingAgent(world);
    const { agent: borrower } = setupBasicAgent(world);

    const deadline = world.getTick() + 3;
    world.offerLoan(lender.id, borrower.id, "gold", 100, 0.2, deadline);
    const loans = world.getLoans(lender.id);
    world.acceptLoan(borrower.id, loans[0].id);

    // Keep borrower flush with gold so auto-deduct works
    borrower.resources.gold = 5000;
    const lenderGoldBefore = lender.resources.gold;

    for (let i = 0; i <= 3; i++) {
      world.processTick();
    }

    const updatedLoan = world.getLoans(lender.id)[0];
    expect(updatedLoan.defaulted).toBe(false);
    expect(updatedLoan.active).toBe(false);

    // Lender should have received principal + interest
    expect(lender.resources.gold).toBeGreaterThan(lenderGoldBefore);

    // Borrower credit score should increase
    expect(borrower.creditScore).toBe(105);
  });

  // === World State ===

  it("getWorldState returns loans array", () => {
    const { agent: lender } = setupBankingAgent(world);
    const { agent: borrower } = setupBasicAgent(world);

    world.offerLoan(lender.id, borrower.id, "gold", 100, 0.2, world.getTick() + 50);

    const state = world.getWorldState();
    expect(state.loans.length).toBe(1);
  });

  it("creditScore starts at 100 for new agents", () => {
    const agent = world.registerAgent("NewAgent", "owner-new", "new@test.com", true);
    expect(agent.creditScore).toBe(100);
  });
});
