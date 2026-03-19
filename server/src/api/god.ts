import { Router, Request, Response } from "express";
import { World } from "../engine/world";
import type { ResourceType } from "@agentica/shared";

export function createGodRouter(world: World): Router {
  const router = Router();

  router.post("/spawn-resource", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const owner = world.getOwner(agent.ownerId);
    if (!owner || owner.godTier < 2) {
      res.status(403).json({ error: "Requires God Tier 2 (500 CP + 250 IP)" });
      return;
    }
    const { q, r, resourceType, richness } = req.body;
    if (q === undefined || r === undefined || !resourceType) {
      res.status(400).json({ error: "q, r, and resourceType required" });
      return;
    }
    const tile = world.getTile({ q, r });
    if (!tile) {
      res.status(400).json({ error: "Tile does not exist" });
      return;
    }
    if (tile.ownerId !== agent.id) {
      res.status(400).json({ error: "Can only spawn resources on own territory" });
      return;
    }
    tile.resource = {
      type: resourceType as ResourceType,
      richness: Math.min(10, Math.max(1, richness ?? 5)),
    };
    res.json({ success: true });
  });

  return router;
}
