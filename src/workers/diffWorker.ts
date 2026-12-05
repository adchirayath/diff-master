import { computeTextDiff } from '@/engine/textDiff';
import type { DiffOptions, TextDiffResult } from '@/types/diff';

export interface DiffWorkerRequest {
  id: number;
  originalText: string;
  modifiedText: string;
  options: DiffOptions;
  originalFilename?: string;
  modifiedFilename?: string;
}

export interface DiffWorkerResponse {
  id: number;
  result?: TextDiffResult;
  error?: string;
}

self.onmessage = (event: MessageEvent<DiffWorkerRequest>) => {
  const { id, originalText, modifiedText, options, originalFilename, modifiedFilename } = event.data;
  try {
    const result = computeTextDiff(
      originalText,
      modifiedText,
      options,
      originalFilename,
      modifiedFilename
    );
    const response: DiffWorkerResponse = { id, result };
    self.postMessage(response);
  } catch (err) {
    const response: DiffWorkerResponse = {
      id,
      error: err instanceof Error ? err.message : 'Diff computation failed',
    };
    self.postMessage(response);
  }
};
