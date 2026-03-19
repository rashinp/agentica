import { Router, Request, Response } from "express";
import { World } from "../engine/world";

export function createEspionageRouter(world: World): Router {
  const router = Router();

  router.post("/send-spy", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { targetAgentId, operation, q, r } = req.body;
    if (!targetAgentId || !operation || q === undefined || r === undefined) {
      res.status(400).json({ error: "targetAgentId, operation, q, and r required" });
      return;
    }
    const result = world.sendSpy(agent.id, targetAgentId, operation, { q, r });
    res.status(result.success ? 200 : 400).json(result);
  });

  router.get("/intel", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    res.json({ intel: world.getIntel(agent.id) });
  });

  return router;
}
