/** Interfaz común de todas las herramientas: lee el archivo, lo procesa en un Web Worker y ofrece la descarga. */
import type { WorkerRequest, WorkerResponse } from '../workers/tool.worker.ts';

export function mountRunners(): void {
  for (const root of document.querySelectorAll<HTMLElement>('[data-tool-runner]')) mount(root);
}

function mount(root: HTMLElement): void {
  const tool = root.dataset.tool ?? '';
  const params = JSON.parse(root.dataset.params ?? '{}') as Record<string, unknown>;
  const input = root.querySelector<HTMLInputElement>('[data-input]');
  const status = root.querySelector<HTMLElement>('[data-status]');
  const download = root.querySelector<HTMLAnchorElement>('[data-download]');
  if (!input || !status || !download) return;
  let url = '';

  const show = (text: string, error = false) => {
    status.textContent = text;
    status.classList.toggle('error', error);
  };

  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    download.hidden = true;
    if (url) URL.revokeObjectURL(url);
    show('Procesando en tu navegador…');
    const worker = new Worker(new URL('../workers/tool.worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onerror = () => {
      show('Ha ocurrido un error inesperado. Prueba de nuevo o con otro archivo.', true);
      worker.terminate();
    };
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      worker.terminate();
      const r = event.data;
      if (!r.ok) return show(r.error, true);
      url = URL.createObjectURL(new Blob([r.bytes as BlobPart], { type: r.mime }));
      download.href = url;
      download.download = `${file.name.replace(/\.[^.]+$/, '')}${r.suffix}.${r.extension}`;
      download.hidden = false;
      show(r.summary);
    };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const request: WorkerRequest = { tool, params, bytes };
    worker.postMessage(request, [bytes.buffer]);
  });
}
