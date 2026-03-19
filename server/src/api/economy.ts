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

  router.get("/market", (_req: Request, res: Response) => {
    res.json(world.getMarketData());
  });

  return router;
}
