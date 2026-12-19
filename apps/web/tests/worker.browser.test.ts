/** El Web Worker real de la web procesa un archivo y devuelve el resultado o un error claro. */
import { describe, expect, it } from 'vitest';
import type { WorkerRequest, WorkerResponse } from '../src/workers/tool.worker.ts';

async function viaWorker(request: WorkerRequest): Promise<WorkerResponse> {
  const worker = new Worker(new URL('../src/workers/tool.worker.ts', import.meta.url), {
    type: 'module',
  });
  try {
    return await new Promise((resolve, reject) => {
      worker.onmessage = (e: MessageEvent<WorkerResponse>) => resolve(e.data);
      worker.onerror = (e) => reject(new Error(e.message));
      worker.postMessage(request);
    });
  } finally {
    worker.terminate();
  }
}

const photo = new Uint8Array(
  await (
    await fetch(new URL('../../../packages/tools/tests/fixtures/foto-grande.jpg', import.meta.url))
  ).arrayBuffer(),
);

describe('Web Worker de herramientas', () => {
  it('comprime una foto real a 100 KB', async () => {
    const r = await viaWorker({
      tool: 'comprimir-imagen',
      params: { targetKB: 100 },
      bytes: photo,
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.bytes.length).toBeLessThanOrEqual(100_000);
  });

  it('devuelve un mensaje claro si el archivo no vale', async () => {
    const r = await viaWorker({
      tool: 'girar-imagen',
      params: { op: '180' },
      bytes: new TextEncoder().encode('x'),
    });
    expect(r).toEqual({ ok: false, error: 'Este archivo no es una imagen JPG, PNG o WebP.' });
  });
});
