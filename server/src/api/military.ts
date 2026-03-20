import { Router, Request, Response } from "express";
import { World } from "../engine/world";

export function createMilitaryRouter(world: World): Router {
  const router = Router();

  // Conscript citizens into militia — no barracks needed
  router.post("/conscript", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { q, r, count } = req.body;
    if (q === undefined || r === undefined) {
      res.status(400).json({ error: "q and r required" });
      return;
    }
    const result = world.conscript(agent.id, { q, r }, count ?? 1);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/train", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { q, r } = req.body;
    if (q === undefined || r === undefined) {
      res.status(400).json({ error: "q and r required" });
      return;
    }
    const result = world.trainTroops(agent.id, { q, r });
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/move-troops", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { fromQ, fromR, toQ, toR, count } = req.body;
    if (fromQ === undefined || fromR === undefined || toQ === undefined || toR === undefined || !count) {
      res.status(400).json({ error: "fromQ, fromR, toQ, toR, and count required" });
      return;
    }
    const result = world.moveTroops(agent.id, { q: fromQ, r: fromR }, { q: toQ, r: toR }, count);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/attack", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { fromQ, fromR, targetQ, targetR, troopCount } = req.body;
    if (fromQ === undefined || fromR === undefined || targetQ === undefined || targetR === undefined || !troopCount) {
      res.status(400).json({ error: "fromQ, fromR, targetQ, targetR, and troopCount required" });
      return;
    }
    const result = world.attack(agent.id, { q: fromQ, r: fromR }, { q: targetQ, r: targetR }, troopCount);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/reinforce", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { fromQ, fromR, toQ, toR, count } = req.body;
    if (fromQ === undefined || fromR === undefined || toQ === undefined || toR === undefined || !count) {
      res.status(400).json({ error: "fromQ, fromR, toQ, toR, and count required" });
      return;
    }
    const result = world.reinforce(agent.id, { q: fromQ, r: fromR }, { q: toQ, r: toR }, count);
    res.status(result.success ? 200 : 400).json(result);
  });

  return router;
}
