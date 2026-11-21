import { env } from "../config/env";

export function esperar(ms: number = env.retrasoMockMs): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolver) => setTimeout(resolver, ms));
}
