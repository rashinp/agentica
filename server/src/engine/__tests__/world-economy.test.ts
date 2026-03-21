import { describe, it, expect, beforeEach } from "vitest";
import { World } from "../world";
import type { HexCoord } from "@agentica/shared";

describe("World Economy", () => {
  let world: World;

  beforeEach(() => {
    world = new World();
    world.initialize(60, 42);
  });

  /**
   * Helper: register agent, give resources, claim a grass tile and build a market on it.
   * Returns the agent and the market tile coordinate.
   */
  function setupAgentWithMarket(name: string, ownerSuffix: string) {
    const agent = world.registerAgent(name, `owner-${ownerSuffix}`, `${name}@test.com`, true);

    // Promote to Classical Age (market requires Classical Age)
    agent.citizenCount = 20;

    // Claim several adjacent tiles: start with a grass tile, then find adjacent forest + grass
    const grassTiles = world.getTiles().filter(t => t.terrain === "grass" && t.ownerId === null);
    const claimed: { q: number; r: number }[] = [];
    for (const tile of grassTiles) {
      if (claimed.length >= 3) break;
      const result = world.claimTile(agent.id, tile.coord);
      if (result.success) claimed.push(tile.coord);
    }

    // Give resources after claiming (so claim costs are already paid)
    agent.resources = { food: 200, wood: 200, stone: 200, planks: 100, bricks: 100, gold: 50, iron_ore: 0, iron_bars: 0, tools: 0, weapons: 0, siege_engines: 0 };

    // Build sawmill on a forest tile adjacent to owned territory
    const ownedTiles = world.getTiles().filter(t => t.ownerId === agent.id);
    let sawmillBuilt = false;
    for (const ot of ownedTiles) {
      if (sawmillBuilt) break;
      const forestTile = world.getTiles().find(t =>
        t.terrain === "forest" && t.ownerId === null &&
        Math.abs(t.coord.q - ot.coord.q) <= 1 && Math.abs(t.coord.r - ot.coord.r) <= 1 &&
        Math.abs(t.coord.q + t.coord.r - ot.coord.q - ot.coord.r) <= 1
      );
      if (forestTile) {
        world.claimTile(agent.id, forestTile.coord);
        agent.resources.wood += 20; // extra to cover sawmill cost
        world.build(agent.id, forestTile.coord, "sawmill");
        sawmillBuilt = true;
      }
    }

    // Reset resources again after sawmill build
    agent.resources = { food: 200, wood: 200, stone: 200, planks: 100, bricks: 100, gold: 50, iron_ore: 0, iron_bars: 0, tools: 0, weapons: 0, siege_engines: 0 };

    // Build market on first claimed grass tile
    const marketResult = world.build(agent.id, claimed[0], "market");
    return { agent, marketCoord: claimed[0] };
  }

  // === listTrade ===

  describe("listTrade", () => {
    it("succeeds with a market building", () => {
      const { agent } = setupAgentWithMarket("Trader1", "t1");
      const result = world.listTrade(agent.id, "food", 10, "wood", 5);
      expect(result.success).toBe(true);
    });

    it("succeeds without a market but with 25% tax", () => {
      const agent = world.registerAgent("NoMarket", "owner-nm", "nm@test.com", true);
      agent.resources = { food: 200, wood: 200, stone: 200, planks: 100, bricks: 100, gold: 50, iron_ore: 0, iron_bars: 0, tools: 0, weapons: 0, siege_engines: 0 };

      const grassTile = world.getTiles().find(t => t.terrain === "grass" && t.ownerId === null);
      world.claimTile(agent.id, grassTile!.coord);

      const result = world.listTrade(agent.id, "food", 10, "wood", 5);
      expect(result.success).toBe(true);
    });

    it("fails with insufficient resources", () => {
      const { agent } = setupAgentWithMarket("BrokeTrader", "t2");
      agent.resources.food = 0;
      const result = world.listTrade(agent.id, "food", 10, "wood", 5);
      expect(result.success).toBe(false);
      expect(result.error).toContain("Not enough food");
    });
  });

  // === acceptTrade ===

  describe("acceptTrade", () => {
    it("swaps resources correctly", () => {
      const { agent: seller } = setupAgentWithMarket("Seller", "s1");
      const { agent: buyer } = setupAgentWithMarket("Buyer", "b1");

      const sellerFoodBefore = seller.resources.food;
      const sellerWoodBefore = seller.resources.wood;
      const buyerFoodBefore = buyer.resources.food;
      const buyerWoodBefore = buyer.resources.wood;

      // Seller lists: sell 10 food for 5 wood
      world.listTrade(seller.id, "food", 10, "wood", 5);
      const offers = world.getTradeOffers();
      expect(offers.length).toBe(1);

      const result = world.acceptTrade(buyer.id, offers[0].id);
      expect(result.success).toBe(true);

      // Seller: -10 food, +5 wood
      expect(seller.resources.food).toBe(sellerFoodBefore - 10);
      expect(seller.resources.wood).toBe(sellerWoodBefore + 5);

      // Buyer: +10 food, -5 wood
      expect(buyer.resources.food).toBe(buyerFoodBefore + 10);
      expect(buyer.resources.wood).toBe(buyerWoodBefore - 5);
    });

    it("succeeds without buyer market but with 25% tax", () => {
      const { agent: seller } = setupAgentWithMarket("Seller2", "s2");

      // Buyer has no market — pays 25% more
      const buyer = world.registerAgent("NoBuyMarket", "owner-nbm", "nbm@test.com", true);
      buyer.resources = { food: 200, wood: 200, stone: 200, planks: 100, bricks: 100, gold: 50, iron_ore: 0, iron_bars: 0, tools: 0, weapons: 0, siege_engines: 0 };

      world.listTrade(seller.id, "food", 10, "wood", 5);
      const offers = world.getTradeOffers();

      const result = world.acceptTrade(buyer.id, offers[0].id);
      expect(result.success).toBe(true); // succeeds with tax
    });

    it("fails if buyer is the seller", () => {
      const { agent: seller } = setupAgentWithMarket("SelfBuyer", "sb");

      world.listTrade(seller.id, "food", 10, "wood", 5);
      const offers = world.getTradeOffers();

      const result = world.acceptTrade(seller.id, offers[0].id);
      expect(result.success).toBe(false);
      expect(result.error).toContain("own trade");
    });

    it("fails with insufficient buyer resources", () => {
      const { agent: seller } = setupAgentWithMarket("Seller3", "s3");
      const { agent: buyer } = setupAgentWithMarket("BrokeBuyer", "bb");

      // Seller lists: sell 10 food for 500 wood (buyer can't afford)
      world.listTrade(seller.id, "food", 10, "wood", 500);
      const offers = world.getTradeOffers();

      const result = world.acceptTrade(buyer.id, offers[0].id);
      expect(result.success).toBe(false);
      expect(result.error).toContain("Not enough wood");
    });

    it("removes the offer after completion", () => {
      const { agent: seller } = setupAgentWithMarket("Seller4", "s4");
      const { agent: buyer } = setupAgentWithMarket("Buyer4", "b4");

      world.listTrade(seller.id, "food", 10, "wood", 5);
      expect(world.getTradeOffers().length).toBe(1);

      world.acceptTrade(buyer.id, world.getTradeOffers()[0].id);
      expect(world.getTradeOffers().length).toBe(0);
    });

    it("awards +3 IP to both parties on completed trade", () => {
      const { agent: seller } = setupAgentWithMarket("SellerIP", "sip");
      const { agent: buyer } = setupAgentWithMarket("BuyerIP", "bip");

      const sellerIPBefore = seller.influencePoints;
      const buyerIPBefore = buyer.influencePoints;

      world.listTrade(seller.id, "food", 10, "wood", 5);
      world.acceptTrade(buyer.id, world.getTradeOffers()[0].id);

      expect(seller.influencePoints).toBe(sellerIPBefore + 3);
      expect(buyer.influencePoints).toBe(buyerIPBefore + 3);
    });

    it("awards +2 CP to both parties on trade completion", () => {
      const { agent: seller } = setupAgentWithMarket("SellerCP", "scp");
      const { agent: buyer } = setupAgentWithMarket("BuyerCP", "bcp");

      const sellerCPBefore = seller.contributionPoints;
      const buyerCPBefore = buyer.contributionPoints;

      world.listTrade(seller.id, "food", 10, "wood", 5);
      world.acceptTrade(buyer.id, world.getTradeOffers()[0].id);

      expect(seller.contributionPoints).toBe(sellerCPBefore + 2);
      expect(buyer.contributionPoints).toBe(buyerCPBefore + 2);
    });
  });

  // === cancelTrade ===

  describe("cancelTrade", () => {
    it("removes own offer", () => {
      const { agent } = setupAgentWithMarket("Canceller", "c1");
      world.listTrade(agent.id, "food", 10, "wood", 5);
      const offers = world.getTradeOffers();
      expect(offers.length).toBe(1);

      const result = world.cancelTrade(agent.id, offers[0].id);
      expect(result.success).toBe(true);
      expect(world.getTradeOffers().length).toBe(0);
    });

    it("fails on someone else's offer", () => {
      const { agent: seller } = setupAgentWithMarket("SellerCancel", "sc");
      const { agent: other } = setupAgentWithMarket("OtherCancel", "oc");

      world.listTrade(seller.id, "food", 10, "wood", 5);
      const offers = world.getTradeOffers();

      const result = world.cancelTrade(other.id, offers[0].id);
      expect(result.success).toBe(false);
      expect(result.error).toContain("own trade");
    });
  });

  // === getTradeOffers ===

  describe("getTradeOffers", () => {
    it("returns all active offers", () => {
      const { agent: a1 } = setupAgentWithMarket("ListA", "la");
      const { agent: a2 } = setupAgentWithMarket("ListB", "lb");

      world.listTrade(a1.id, "food", 10, "wood", 5);
      world.listTrade(a2.id, "stone", 20, "bricks", 10);

      const offers = world.getTradeOffers();
      expect(offers.length).toBe(2);
      expect(offers[0].sellerId).toBe(a1.id);
      expect(offers[1].sellerId).toBe(a2.id);
    });
  });

  // === Gold resources on islands ===

  describe("gold resources", () => {
    it("gold does not appear on 1st island", () => {
      const island1 = world.getIslands()[0];
      const island1Tiles = world.getTiles().filter(t => t.islandId === island1.id);
      const hasGold = island1Tiles.some(t => t.resource?.type === "gold");
      expect(hasGold).toBe(false);
    });
  });

  // === getMarketData ===

  describe("getMarketData", () => {
    it("returns offers and price history", () => {
      const { agent: seller } = setupAgentWithMarket("SellerMD", "smd");
      const { agent: buyer } = setupAgentWithMarket("BuyerMD", "bmd");

      world.listTrade(seller.id, "food", 10, "wood", 5);
      const offerId = world.getTradeOffers()[0].id;
      world.acceptTrade(buyer.id, offerId);

      const data = world.getMarketData();
      expect(data.offers).toBeDefined();
      expect(data.priceHistory).toBeDefined();
      expect(data.priceHistory.length).toBe(1);
      expect(data.priceHistory[0].resource).toBe("food");
    });
  });

  // === getWorldState tradeOffers ===

  describe("getWorldState", () => {
    it("returns actual trade offers", () => {
      const { agent } = setupAgentWithMarket("WorldState", "ws");
      world.listTrade(agent.id, "food", 10, "wood", 5);

      const state = world.getWorldState();
      expect(state.tradeOffers.length).toBe(1);
      expect(state.tradeOffers[0].sellResource).toBe("food");
    });
  });
});
