import { computeTextDiff } from '@/engine/textDiff';
import type { DiffOptions, TextDiffResult } from '@/types/diff';
import type { DiffWorkerRequest, DiffWorkerResponse } from '@/workers/diffWorker';

const WORKER_THRESHOLD_CHARS = 40_000;

let workerInstance: Worker | null = null;
let requestCounter = 0;

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  if (!workerInstance) {
    workerInstance = new Worker(new URL('../workers/diffWorker.ts', import.meta.url), {
      type: 'module',
    });
  }
  return workerInstance;
}

export function computeTextDiffAsync(
  originalText: string,
  modifiedText: string,
  options: DiffOptions,
  originalFilename = 'Original',
  modifiedFilename = 'Modified'
): Promise<TextDiffResult> {
  const totalLen = originalText.length + modifiedText.length;

  if (totalLen < WORKER_THRESHOLD_CHARS) {
    return Promise.resolve(
      computeTextDiff(originalText, modifiedText, options, originalFilename, modifiedFilename)
    );
  }

  const worker = getWorker();
  if (!worker) {
    return Promise.resolve(
      computeTextDiff(originalText, modifiedText, options, originalFilename, modifiedFilename)
    );
  }

  return new Promise((resolve, reject) => {
    const id = ++requestCounter;
    const handleMessage = (event: MessageEvent<DiffWorkerResponse>) => {
      if (event.data.id !== id) return;
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      if (event.data.error) {
        reject(new Error(event.data.error));
      } else if (event.data.result) {
        resolve(event.data.result);
      }
    };
    const handleError = (err: ErrorEvent) => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      reject(new Error(err.message || 'Worker error'));
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);

    const payload: DiffWorkerRequest = {
      id,
      originalText,
      modifiedText,
      options,
      originalFilename,
      modifiedFilename,
    };
    worker.postMessage(payload);
  });
}
