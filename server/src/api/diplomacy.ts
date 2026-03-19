import { Router, Request, Response } from "express";
import { World } from "../engine/world";

export function createDiplomacyRouter(world: World): Router {
  const router = Router();

  router.post("/message", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { toAgentId, content } = req.body;
    if (!toAgentId || !content) {
      res.status(400).json({ error: "toAgentId and content required" });
      return;
    }
    const result = world.sendMessage(agent.id, toAgentId, content);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/broadcast", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { content } = req.body;
    if (!content) {
      res.status(400).json({ error: "content required" });
      return;
    }
    const result = world.sendMessage(agent.id, null, content);
    res.status(result.success ? 200 : 400).json(result);
  });

  return router;
}
