import { type ToolDefinition, ToolError, type ToolResult } from './engine.ts';
import { metadatosFoto } from './metadatos-foto/index.ts';

export { type ToolDefinition, ToolError, type ToolResult };

/** Registro: id de factory/tools/<id>.json → implementación. */
export const TOOLS: Record<string, ToolDefinition> = {
  'metadatos-foto': metadatosFoto,
};

export function runTool(
  id: string,
  input: Uint8Array,
  params: Record<string, unknown>,
): ToolResult {
  const tool = TOOLS[id];
  if (!tool) throw new ToolError(`Herramienta desconocida: ${id}.`);
  if (input.length === 0) throw new ToolError('El archivo está vacío.');
  if (input.length > tool.maxBytes)
    throw new ToolError(
      `El archivo es demasiado grande (máximo ${Math.round(tool.maxBytes / 1048576)} MB).`,
    );
  return tool.run(input, params);
}
