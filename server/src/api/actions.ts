import { Router, Request, Response } from "express";
import { World } from "../engine/world";
import type { StructureType } from "@agentica/shared";

export function createActionsRouter(world: World): Router {
  const router = Router();

  router.post("/claim", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { q, r } = req.body;
    if (q === undefined || r === undefined) {
      res.status(400).json({ error: "q and r coordinates required" });
      return;
    }
    const result = world.claimTile(agent.id, { q, r });
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/gather", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { q, r } = req.body;
    if (q === undefined || r === undefined) {
      res.status(400).json({ error: "q and r coordinates required" });
      return;
    }
    const result = world.gather(agent.id, { q, r });
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/build", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { q, r, structureType, description } = req.body;
    if (q === undefined || r === undefined || !structureType) {
      res.status(400).json({ error: "q, r, and structureType required" });
      return;
    }
    const result = world.build(agent.id, { q, r }, structureType as StructureType, description);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/demolish", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { q, r } = req.body;
    if (q === undefined || r === undefined) {
      res.status(400).json({ error: "q and r coordinates required" });
      return;
    }
    const result = world.demolish(agent.id, { q, r });
    res.status(result.success ? 200 : 400).json(result);
  });

  // Check land price before claiming
  router.get("/claim-cost", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const q = Number(req.query.q);
    const r = Number(req.query.r);
    if (isNaN(q) || isNaN(r)) {
      res.status(400).json({ error: "q and r query params required" });
      return;
    }
    const cost = world.getClaimCost(agent.id, { q, r });
    if (!cost) {
      res.status(404).json({ error: "Agent or tile not found" });
      return;
    }
    res.json(cost);
  });

  router.post("/explore", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { q, r } = req.body;
    if (q === undefined || r === undefined) {
      res.status(400).json({ error: "q and r required" });
      return;
    }
    const result = world.explore(agent.id, { q, r });
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/build-road", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { fromQ, fromR, toQ, toR } = req.body;
    if (fromQ === undefined || fromR === undefined || toQ === undefined || toR === undefined) {
      res.status(400).json({ error: "fromQ, fromR, toQ, toR required" });
      return;
    }
    const result = world.buildRoad(agent.id, { q: fromQ, r: fromR }, { q: toQ, r: toR });
    res.status(result.success ? 200 : 400).json(result);
  });

  return router;
}
