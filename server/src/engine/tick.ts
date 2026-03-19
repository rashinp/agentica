import { World } from "./world";
import { Server } from "socket.io";

const TICK_INTERVAL_MS = 10_000; // 10 seconds

export class TickEngine {
  private intervalId: ReturnType<typeof setInterval> | null = null;

  constructor(
    private world: World,
    private io: Server
  ) {}

  start(): void {
    if (this.intervalId) return;
    console.log(`Tick engine started (${TICK_INTERVAL_MS / 1000}s interval)`);
    this.intervalId = setInterval(() => {
      this.world.processTick();
      const state = this.world.getWorldState();
      this.io.emit("world:update", state);
      console.log(`Tick ${state.tick} — ${state.agents.length} agents, ${state.tiles.length} tiles`);
    }, TICK_INTERVAL_MS);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log("Tick engine stopped");
    }
  }
}
