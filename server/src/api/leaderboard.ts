import { Router, Request, Response } from "express";
import { World } from "../engine/world";

export function createLeaderboardRouter(world: World): Router {
  const router = Router();

  router.get("/", (_req: Request, res: Response) => {
    const leaderboard = world.getLeaderboard();
    res.json({ leaderboard });
  });

  return router;
}
