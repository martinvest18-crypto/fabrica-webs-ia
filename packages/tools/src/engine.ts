/**
 * Motor común: cada herramienta base se programa una vez como función pura
 * (bytes + parámetros del preset → resultado). Se ejecuta en un Web Worker en el navegador
 * y directamente en Node en los tests.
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

export interface ToolDefinition {
  /** Valor del atributo accept del selector de archivos. */
  accept: string;
  inputLabel: string;
  /** Tamaño máximo de entrada en bytes. */
  maxBytes: number;
  run(input: Uint8Array, params: Record<string, unknown>): ToolResult;
}

/** Error pensado para mostrarse tal cual al usuario. */
export class ToolError extends Error {}
