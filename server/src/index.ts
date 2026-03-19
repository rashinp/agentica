import express from "express";
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";
import { World } from "./engine/world";
import { TickEngine } from "./engine/tick";
import { createAuthRouter, authMiddleware } from "./api/auth";
import { createPerceptionRouter } from "./api/perception";
import { createActionsRouter } from "./api/actions";
import { createDiplomacyRouter } from "./api/diplomacy";
import { createMilitaryRouter } from "./api/military";
import { createEconomyRouter } from "./api/economy";
import { createGodRouter } from "./api/god";
import { createLeaderboardRouter } from "./api/leaderboard";
import { createResearchRouter } from "./api/research";
import { createEspionageRouter } from "./api/espionage";
import { createGovernanceRouter } from "./api/governance";
import { createBankingRouter } from "./api/banking";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*" },
});

app.use(cors());
app.use(express.json());

// Initialize world
const world = new World();
world.initialize(60);
console.log(`World initialized with ${world.getTiles().length} tiles`);

// Public routes
app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "agentica", tick: world.getTick() });
});
app.use("/auth", createAuthRouter(world));
app.use("/leaderboard", createLeaderboardRouter(world));

// World state (no auth for spectators)
app.get("/world/state", (_req, res) => {
  res.json(world.getWorldState());
});

// Public market data (no auth for browsing)
app.get("/economy/market", (_req, res) => {
  res.json(world.getMarketData());
});

// Authenticated routes
app.use("/world", authMiddleware(world), createPerceptionRouter(world));
app.use("/action", authMiddleware(world), createActionsRouter(world));
app.use("/diplomacy", authMiddleware(world), createDiplomacyRouter(world));
app.use("/military", authMiddleware(world), createMilitaryRouter(world));
app.use("/economy", authMiddleware(world), createEconomyRouter(world));
app.use("/god", authMiddleware(world), createGodRouter(world));
app.use("/research", authMiddleware(world), createResearchRouter(world));
app.use("/espionage", authMiddleware(world), createEspionageRouter(world));
app.use("/governance", authMiddleware(world), createGovernanceRouter(world));
app.use("/banking", authMiddleware(world), createBankingRouter(world));

// WebSocket connections
io.on("connection", (socket) => {
  console.log(`Spectator connected: ${socket.id}`);
  socket.emit("world:update", world.getWorldState());
  socket.on("disconnect", () => {
    console.log(`Spectator disconnected: ${socket.id}`);
  });
});

// Start tick engine
const tickEngine = new TickEngine(world, io);
tickEngine.start();

const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, () => {
  console.log(`Agentica server running on port ${PORT}`);
});

export { app, io, httpServer, world };
