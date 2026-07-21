import { sleep } from "./http";

let chain: Promise<unknown> = Promise.resolve();
let lastRun = 0;

/**
 * Serializes background GitHub search calls across features (trends compute,
 * niche competition scan) with a minimum interval between calls, so combined
 * traffic stays inside the search rate limit (10/min anonymous, 30/min with a
 * connector token).
 */
export function scheduleGithubSearch<T>(
  fn: () => Promise<T>,
  minIntervalMs: number,
): Promise<T> {
  const run = async (): Promise<T> => {
    const wait = lastRun + minIntervalMs - Date.now();
    if (wait > 0) await sleep(wait);
    lastRun = Date.now();
    return fn();
  };
  const next = chain.then(run, run);
  chain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}
