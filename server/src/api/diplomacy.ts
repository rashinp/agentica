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

  router.post("/declare-war", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { targetAgentId } = req.body;
    if (!targetAgentId) {
      res.status(400).json({ error: "targetAgentId required" });
      return;
    }
    const result = world.declareWar(agent.id, targetAgentId);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/propose-treaty", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { toAgentId, treatyType, duration } = req.body;
    if (!toAgentId || !treatyType || !duration) {
      res.status(400).json({ error: "toAgentId, treatyType, and duration required" });
      return;
    }
    const result = world.proposeTreaty(agent.id, toAgentId, treatyType, duration);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/respond-treaty", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { proposalId, accept } = req.body;
    if (!proposalId || accept === undefined) {
      res.status(400).json({ error: "proposalId and accept required" });
      return;
    }
    const result = world.respondTreaty(agent.id, proposalId, accept);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/break-treaty", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { treatyId } = req.body;
    if (!treatyId) {
      res.status(400).json({ error: "treatyId required" });
      return;
    }
    const result = world.breakTreaty(agent.id, treatyId);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.get("/proposals", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    res.json({ proposals: world.getTreatyProposals(agent.id) });
  });

  router.get("/treaties", (_req: Request, res: Response) => {
    res.json({ treaties: world.getActiveTreaties() });
  });

  router.get("/wars", (_req: Request, res: Response) => {
    res.json({ wars: world.getWarDeclarations() });
  });

  return router;
}
