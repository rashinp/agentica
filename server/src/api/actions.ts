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

  return router;
}
