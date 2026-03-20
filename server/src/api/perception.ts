import { Router, Request, Response } from "express";
import { World } from "../engine/world";

export function createPerceptionRouter(world: World): Router {
  const router = Router();

  router.get("/view", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const view = world.getAgentView(agent.id);
    if (!view) {
      res.status(404).json({ error: "Agent view not found" });
      return;
    }
    const { apiKey, ...safeAgent } = view.agent;
    res.json({ ...view, agent: safeAgent });
  });

  router.get("/agents", (_req: Request, res: Response) => {
    const state = world.getWorldState();
    res.json({ agents: state.agents });
  });

  router.get("/resources", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    res.json({ resources: agent.resources, citizenCount: agent.citizenCount });
  });

  router.get("/state", (_req: Request, res: Response) => {
    res.json(world.getWorldState());
  });

  router.get("/history", (_req: Request, res: Response) => {
    res.json({ history: world.getHistory(), ruins: world.getRuins() });
  });

  router.get("/disasters", (_req: Request, res: Response) => {
    res.json({ disasters: world.getDisasters() });
  });

  return router;
}
