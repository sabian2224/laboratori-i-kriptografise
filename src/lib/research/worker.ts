/// <reference lib="webworker" />
/**
 * Web Worker entry: runs the study off the main thread so the interface stays responsive.
 * Cancellation is done by the page with worker.terminate().
 */
import { ensureKeys, runStudy } from './runner';
import type { ProgressEvent, StudyConfig, StudyResults } from './types';

export type WorkerRequest = { type: 'run'; config: StudyConfig };
export type WorkerResponse =
  | { type: 'progress'; event: ProgressEvent }
  | { type: 'done'; results: StudyResults; config: StudyConfig }
  | { type: 'error'; message: string };

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (e: MessageEvent<WorkerRequest>) => {
  if (e.data?.type !== 'run') return;
  try {
    let last = 0;
    // keys are fixed before measuring so the stored configuration reproduces the run
    const config = ensureKeys(e.data.config);
    const results = runStudy(config, {
      onProgress: (event) => {
        const t = performance.now();
        // throttle progress messages; always send phase boundaries
        if (t - last > 50 || event.done === 0 || event.done === event.total) {
          last = t;
          ctx.postMessage({ type: 'progress', event } satisfies WorkerResponse);
        }
      },
    });
    ctx.postMessage({ type: 'done', results, config } satisfies WorkerResponse);
  } catch (err) {
    ctx.postMessage({ type: 'error', message: err instanceof Error ? err.message : String(err) } satisfies WorkerResponse);
  }
};
