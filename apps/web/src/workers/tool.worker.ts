/** Web Worker genérico: ejecuta cualquier herramienta registrada sin bloquear la página. */
import { runTool, ToolError } from '@fabrica/tools';

export interface WorkerRequest {
  tool: string;
  params: Record<string, unknown>;
  bytes: Uint8Array;
}

export type WorkerResponse =
  | {
      ok: true;
      bytes: Uint8Array;
      mime: string;
      suffix: string;
      extension: string;
      summary: string;
    }
  | { ok: false; error: string };

const scope = self as unknown as {
  onmessage: ((e: MessageEvent<WorkerRequest>) => void | Promise<void>) | null;
  postMessage(message: WorkerResponse, transfer?: Transferable[]): void;
};

scope.onmessage = async (event) => {
  const { tool, params, bytes } = event.data;
  try {
    const r = await runTool(tool, bytes, params);
    scope.postMessage({ ok: true, ...r }, [r.bytes.buffer as ArrayBuffer]);
  } catch (e) {
    const error =
      e instanceof ToolError
        ? e.message
        : 'No se ha podido procesar el archivo. Prueba con otro archivo.';
    scope.postMessage({ ok: false, error });
  }
};
