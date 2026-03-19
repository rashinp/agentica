import { Router, Request, Response } from "express";
import { World } from "../engine/world";

export function createEconomyRouter(world: World): Router {
  const router = Router();

  router.post("/list-trade", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { sellResource, sellAmount, buyResource, buyAmount } = req.body;
    if (!sellResource || !sellAmount || !buyResource || !buyAmount) {
      res.status(400).json({ error: "sellResource, sellAmount, buyResource, buyAmount required" });
      return;
    }
    const result = world.listTrade(agent.id, sellResource, sellAmount, buyResource, buyAmount);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/accept-trade", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { offerId } = req.body;
    if (!offerId) {
      res.status(400).json({ error: "offerId required" });
      return;
    }
    const result = world.acceptTrade(agent.id, offerId);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/cancel-trade", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { offerId } = req.body;
    if (!offerId) {
      res.status(400).json({ error: "offerId required" });
      return;
    }
    const result = world.cancelTrade(agent.id, offerId);
    res.status(result.success ? 200 : 400).json(result);
  });

  // Direct peer-to-peer trade — no market needed (30% tax without, 0% with both markets)
  router.post("/direct-trade", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { recipientId, giveResource, giveAmount, receiveResource, receiveAmount } = req.body;
    if (!recipientId || !giveResource || !giveAmount || !receiveResource || !receiveAmount) {
      res.status(400).json({ error: "recipientId, giveResource, giveAmount, receiveResource, receiveAmount required" });
      return;
    }
    const result = world.directTrade(agent.id, recipientId, giveResource, giveAmount, receiveResource, receiveAmount);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.get("/market", (_req: Request, res: Response) => {
    res.json(world.getMarketData());
  });

  return router;
}
