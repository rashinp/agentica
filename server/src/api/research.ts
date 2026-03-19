import { Router, Request, Response } from "express";
import { World } from "../engine/world";

export function createResearchRouter(world: World): Router {
  const router = Router();

  router.post("/start", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { techId } = req.body;
    if (!techId) {
      res.status(400).json({ error: "techId required" });
      return;
    }
    const result = world.startResearch(agent.id, techId);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.get("/cost", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const techId = req.query.techId as string;
    if (!techId) {
      res.status(400).json({ error: "techId query param required" });
      return;
    }
    const cost = world.getResearchCost(agent.id, techId);
    res.json(cost ?? { error: "Tech not found" });
  });

  router.get("/status", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    res.json({
      researched: world.getResearchedTechs(agent.id),
      active: world.getActiveResearch(agent.id),
    });
  });

  return router;
}
