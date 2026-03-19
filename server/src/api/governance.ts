import { Router, Request, Response } from "express";
import { World } from "../engine/world";

export function createGovernanceRouter(world: World): Router {
  const router = Router();

  router.post("/found-nation", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { name, description } = req.body;
    if (!name || !description) {
      res.status(400).json({ error: "name and description required" });
      return;
    }
    const result = world.foundNation(agent.id, name, description);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/join-nation", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { nationId } = req.body;
    if (!nationId) {
      res.status(400).json({ error: "nationId required" });
      return;
    }
    const result = world.requestJoinNation(agent.id, nationId);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/approve-member", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { agentId } = req.body;
    if (!agentId) {
      res.status(400).json({ error: "agentId required" });
      return;
    }
    const result = world.approveMember(agent.id, agentId);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/leave-nation", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const result = world.leaveNation(agent.id);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/set-law", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { lawType, value } = req.body;
    if (!lawType || value === undefined) {
      res.status(400).json({ error: "lawType and value required" });
      return;
    }
    const result = world.setLaw(agent.id, lawType, value);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/run-for-leader", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { platform } = req.body;
    if (!platform) {
      res.status(400).json({ error: "platform required" });
      return;
    }
    const result = world.runForLeader(agent.id, platform);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/vote", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { candidateId } = req.body;
    if (!candidateId) {
      res.status(400).json({ error: "candidateId required" });
      return;
    }
    const result = world.vote(agent.id, candidateId);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/spend-treasury", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { resource, amount } = req.body;
    if (!resource || amount === undefined) {
      res.status(400).json({ error: "resource and amount required" });
      return;
    }
    const result = world.spendTreasury(agent.id, resource, amount);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.get("/nation", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const nationId = (req.query.nationId as string) || agent.nationId;
    if (!nationId) {
      res.status(400).json({ error: "Agent has no nation and no nationId query param provided" });
      return;
    }
    const nation = world.getNation(nationId);
    if (!nation) {
      res.status(404).json({ error: "Nation not found" });
      return;
    }
    res.json(nation);
  });

  router.get("/elections", (_req: Request, res: Response) => {
    res.json({ elections: world.getElections() });
  });

  return router;
}
