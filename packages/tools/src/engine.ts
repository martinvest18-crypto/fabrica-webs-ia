/**
 * Motor común: cada herramienta base se programa una vez como función
 * (bytes + parámetros del preset → resultado). En la web se ejecuta en un Web Worker.
 */
export interface ToolResult {
  bytes: Uint8Array;
  mime: string;
  /** Sufijo para el nombre del archivo descargado, p. ej. "-sin-gps". */
  suffix: string;
  extension: string;
  /** Resumen en español de lo que se ha hecho. */
  summary: string;
}

export type Params = Record<string, unknown>;

export interface ToolDefinition {
  /** Valor del atributo accept del selector de archivos. */
  accept(params: Params): string;
  inputLabel(params: Params): string;
  /** Tamaño máximo de entrada en bytes. */
  maxBytes: number;
  run(input: Uint8Array, params: Params): ToolResult | Promise<ToolResult>;
}

/** Error pensado para mostrarse tal cual al usuario. */
export class ToolError extends Error {}

/** El preset ya se validó en factory/, pero el motor no se fía: comprueba otra vez. */
export function numberParam(params: Params, key: string, min: number, max: number): number {
  const v = params[key];
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max)
    throw new ToolError('Configuración de la herramienta no válida.');
  return v;
}

export function enumParam<T extends string>(params: Params, key: string, values: readonly T[]): T {
  const v = params[key];
  if (typeof v !== 'string' || !values.includes(v as T))
    throw new ToolError('Configuración de la herramienta no válida.');
  return v as T;
}

/** Tamaño legible en español. 1 KB = 1000 bytes (así también se cumplen límites que cuentan 1024). */
export function formatBytes(n: number): string {
  const fmt = (x: number, d: number) => x.toLocaleString('es-ES', { maximumFractionDigits: d });
  if (n < 1000) return `${n} bytes`;
  if (n < 1_000_000) return `${fmt(Math.floor(n / 1000), 0)} KB`;
  return `${fmt(n / 1_000_000, 1)} MB`;
}
