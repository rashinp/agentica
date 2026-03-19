import { Router, Request, Response } from "express";
import { World } from "../engine/world";

export function createBankingRouter(world: World): Router {
  const router = Router();

  router.post("/offer-loan", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { borrowerId, resource, amount, interestRate, deadline } = req.body;
    if (!borrowerId || !resource || amount === undefined || interestRate === undefined || deadline === undefined) {
      res.status(400).json({ error: "borrowerId, resource, amount, interestRate, and deadline required" });
      return;
    }
    const result = world.offerLoan(agent.id, borrowerId, resource, amount, interestRate, deadline);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/accept-loan", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { loanId } = req.body;
    if (!loanId) {
      res.status(400).json({ error: "loanId required" });
      return;
    }
    const result = world.acceptLoan(agent.id, loanId);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.post("/repay-loan", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    const { loanId, amount } = req.body;
    if (!loanId) {
      res.status(400).json({ error: "loanId required" });
      return;
    }
    const result = world.repayLoan(agent.id, loanId, amount);
    res.status(result.success ? 200 : 400).json(result);
  });

  router.get("/loans", (req: Request, res: Response) => {
    const agent = (req as any).agent;
    res.json({ loans: world.getLoans(agent.id) });
  });

  return router;
}
