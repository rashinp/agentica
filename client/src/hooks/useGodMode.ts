import { useState, useCallback } from "react";
import type { ResourceType } from "@agentica/shared";

const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3001";

export function useGodMode(apiKey: string | null) {
  const [error, setError] = useState<string | null>(null);

  const spawnResource = useCallback(
    async (q: number, r: number, resourceType: ResourceType, richness: number) => {
      if (!apiKey) {
        setError("No API key set");
        return;
      }
      const res = await fetch(`${SERVER_URL}/god/spawn-resource`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-Key": apiKey },
        body: JSON.stringify({ q, r, resourceType, richness }),
      });
      const data = await res.json();
      if (!data.success) setError(data.error);
      else setError(null);
      return data;
    },
    [apiKey]
  );

  return { spawnResource, error };
}
