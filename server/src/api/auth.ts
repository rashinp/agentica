import { Router, Request, Response, NextFunction } from "express";
import { World } from "../engine/world";

export function createAuthRouter(world: World): Router {
  const router = Router();

  router.post("/register", (req: Request, res: Response) => {
    const { name, ownerId, ownerEmail } = req.body;
    if (!name || !ownerId || !ownerEmail) {
      res.status(400).json({ error: "name, ownerId, and ownerEmail are required" });
      return;
    }
    try {
      const agent = world.registerAgent(name, ownerId, ownerEmail);
      res.json({
        agentId: agent.id,
        apiKey: agent.apiKey,
        name: agent.name,
        message: "Agent registered. Use apiKey in X-API-Key header for all requests.",
      });
    } catch (err: any) {
      res.status(409).json({ error: err.message });
    }
  });

  // Login: retrieve API key for an existing agent by name + ownerId
  router.post("/login", (req: Request, res: Response) => {
    const { name, ownerId } = req.body;
    if (!name || !ownerId) {
      res.status(400).json({ error: "name and ownerId are required" });
      return;
    }
    const agent = world.getAgentByName(name);
    if (!agent) {
      res.status(404).json({ error: `Agent "${name}" not found` });
      return;
    }
    if (agent.ownerId !== ownerId) {
      res.status(403).json({ error: "ownerId does not match" });
      return;
    }
    res.json({
      agentId: agent.id,
      apiKey: agent.apiKey,
      name: agent.name,
      message: "Logged in. Use apiKey in X-API-Key header.",
    });
  });

  return router;
}

export function authMiddleware(world: World) {
  return (req: Request, res: Response, next: NextFunction) => {
    const apiKey = req.headers["x-api-key"] as string;
    if (!apiKey) {
      res.status(401).json({ error: "X-API-Key header required" });
      return;
    }
    const agent = world.getAgentByApiKey(apiKey);
    if (!agent) {
      res.status(401).json({ error: "Invalid API key" });
      return;
    }
    (req as any).agent = agent;
    next();
  };
}
